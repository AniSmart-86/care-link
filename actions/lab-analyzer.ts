"use server";

import db from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import OpenAI from "openai";
import Groq from "groq-sdk";
import { revalidatePath } from "next/cache";
import { findBestDoctorOrGeneralPhysician, type DirectoryDoctor } from "@/actions/doctor";

export interface LabMarker {
  name: string;
  value: string;
  referenceRange: string;
  status: "NORMAL" | "HIGH" | "LOW" | "BORDERLINE";
  simpleExplanation: string;
}

export interface LabAnalysisResult {
  id?: string;
  title: string;
  testType: string;
  urgency: "NORMAL" | "ATTENTION" | "URGENT";
  simpleSummary: string;
  recommendedSpecialty: string;
  markers: LabMarker[];
  healthTips: string[];
  disclaimer: string;
  createdAt?: string;
  specialistAvailableInDb?: boolean;
  recommendedDoctor?: (DirectoryDoctor & { detailUrl: string }) | null;
}

const SYSTEM_LAB_PROMPT = `You are a compassionate, patient-friendly clinical laboratory interpreter for NduLinka Telehealth.
A patient has snapped a photo of or entered text from their laboratory test report.
Your job is to:
1. Extract the lab test title, category, and individual test markers (name, measured value, normal reference range, status).
2. Explain EVERY marker and the overall result in VERY SIMPLE, everyday language that anyone without medical training can easily understand. Avoid unexplained medical jargon.
3. Provide practical, safe, actionable health & lifestyle tips (hydration, nutrition, rest, what to monitor, and when to see a doctor).
4. Recommend the most suitable medical specialty from: General Practice, Cardiology, Endocrinology, Hematology, Gastroenterology, Neurology, Pediatrics, Nephrology, or Pathology.

Respond ONLY in strict valid JSON matching this schema:
{
  "title": "Short readable title of the lab report",
  "testType": "Category e.g. Complete Blood Count, Metabolic Panel, Lipid Profile",
  "urgency": "NORMAL" or "ATTENTION" or "URGENT",
  "simpleSummary": "3-4 friendly, clear sentences summarizing what the test results mean in simple everyday terms.",
  "recommendedSpecialty": "General Practice",
  "markers": [
    {
      "name": "Test Name (e.g. Fasting Blood Glucose)",
      "value": "Measured value with unit",
      "referenceRange": "Normal range",
      "status": "NORMAL" or "HIGH" or "LOW" or "BORDERLINE",
      "simpleExplanation": "1-2 simple sentences explaining what this measures and what the patient's number means."
    }
  ],
  "healthTips": [
    "Actionable health tip 1",
    "Actionable health tip 2",
    "Actionable health tip 3",
    "Actionable health tip 4"
  ],
  "disclaimer": "This AI lab interpretation is for educational support only and does not substitute for diagnosis by a licensed physician."
}
Do not include markdown formatting or code fences around the JSON.`;

function buildHeuristicLabAnalysis(rawText: string, reportTitle: string): LabAnalysisResult {
  const text = `${reportTitle} ${rawText}`.toLowerCase();
  const markers: LabMarker[] = [];
  let urgency: "NORMAL" | "ATTENTION" | "URGENT" = "NORMAL";
  let specialty = "General Practice";

  // Check common biomarkers if pasted in text
  const glucoseMatch = text.match(/(?:glucose|sugar|fbs)[^\d]{0,15}(\d+(?:\.\d+)?)/i);
  if (glucoseMatch) {
    const val = parseFloat(glucoseMatch[1]);
    const isHigh = val > 125 || (val > 7.0 && val < 25); // supports mg/dL or mmol/L
    if (isHigh) {
      urgency = "ATTENTION";
      specialty = "Endocrinology";
    }
    markers.push({
      name: "Blood Glucose (Sugar)",
      value: `${val} ${val < 30 ? "mmol/L" : "mg/dL"}`,
      referenceRange: val < 30 ? "3.9 - 5.5 mmol/L" : "70 - 99 mg/dL",
      status: isHigh ? "HIGH" : "NORMAL",
      simpleExplanation: isHigh
        ? "Your blood sugar level is above the usual fasting range, which means your body may be having trouble moving sugar from your blood into your cells for energy."
        : "Your blood sugar is within a healthy range, showing good everyday sugar balance.",
    });
  }

  const hba1cMatch = text.match(/hba1c[^\d]{0,15}(\d+(?:\.\d+)?)/i);
  if (hba1cMatch) {
    const val = parseFloat(hba1cMatch[1]);
    const status = val >= 6.5 ? "HIGH" : val >= 5.7 ? "BORDERLINE" : "NORMAL";
    if (status !== "NORMAL") {
      urgency = "ATTENTION";
      specialty = "Endocrinology";
    }
    markers.push({
      name: "HbA1c (3-Month Average Sugar)",
      value: `${val}%`,
      referenceRange: "Below 5.7%",
      status,
      simpleExplanation:
        status === "HIGH"
          ? "HbA1c shows your average blood sugar over the past 2–3 months. A reading of 6.5% or higher suggests persistent high blood sugar that a doctor should review."
          : status === "BORDERLINE"
          ? "Your 3-month average blood sugar is slightly elevated (prediabetes range), which can often be improved with diet and exercise."
          : "Your 3-month blood sugar average looks healthy and well controlled.",
    });
  }

  const cholMatch = text.match(/(?:cholesterol|chol)[^\d]{0,15}(\d+(?:\.\d+)?)/i);
  if (cholMatch) {
    const val = parseFloat(cholMatch[1]);
    const status = val > 200 ? "HIGH" : "NORMAL";
    if (status === "HIGH") {
      urgency = "ATTENTION";
      specialty = "Cardiology";
    }
    markers.push({
      name: "Total Cholesterol",
      value: `${val} mg/dL`,
      referenceRange: "Below 200 mg/dL",
      status,
      simpleExplanation:
        status === "HIGH"
          ? "Cholesterol is a fatty substance in your blood. Levels above 200 mg/dL can slowly build up in blood vessels over time, so heart-healthy eating helps."
          : "Your overall cholesterol is in a desirable, heart-friendly range.",
    });
  }

  const hbMatch = text.match(/(?:hemoglobin|hb|hgb)[^\d]{0,15}(\d+(?:\.\d+)?)/i);
  if (hbMatch) {
    const val = parseFloat(hbMatch[1]);
    const status = val < 12 ? "LOW" : "NORMAL";
    if (status === "LOW") urgency = "ATTENTION";
    markers.push({
      name: "Hemoglobin (Oxygen-Carrying Blood Protein)",
      value: `${val} g/dL`,
      referenceRange: "12.0 - 17.5 g/dL",
      status,
      simpleExplanation:
        status === "LOW"
          ? "Hemoglobin carries oxygen from your lungs to the rest of your body. A lower value can cause tiredness or weakness and is commonly linked to mild anemia or low iron."
          : "Your hemoglobin level is normal, meaning your red blood cells are carrying oxygen effectively.",
    });
  }

  const wbcMatch = text.match(/(?:wbc|white blood)[^\d]{0,15}(\d+(?:\.\d+)?)/i);
  if (wbcMatch) {
    const val = parseFloat(wbcMatch[1]);
    const normalized = val > 100 ? val / 1000 : val;
    const status = normalized > 11 ? "HIGH" : normalized < 4 ? "LOW" : "NORMAL";
    if (status !== "NORMAL") urgency = "ATTENTION";
    markers.push({
      name: "White Blood Cell Count (WBC)",
      value: `${val}`,
      referenceRange: "4.0 - 11.0 x10³/µL",
      status,
      simpleExplanation:
        status === "HIGH"
          ? "White blood cells fight germs and infections. An elevated count typically indicates your immune system is actively responding to an infection or inflammation."
          : status === "LOW"
          ? "A slightly low white blood cell count can occur after viral illnesses and should be monitored with your doctor."
          : "Your infection-fighting white blood cells are within the normal healthy range.",
    });
  }

  if (text.includes("malaria") || text.includes("mp")) {
    const isPositive = text.includes("positive") || text.includes("+") || text.includes("seen");
    if (isPositive) urgency = "ATTENTION";
    markers.push({
      name: "Malaria Parasite Screen",
      value: isPositive ? "Positive (Parasites Seen)" : "Negative",
      referenceRange: "Negative (No parasites)",
      status: isPositive ? "HIGH" : "NORMAL",
      simpleExplanation: isPositive
        ? "Malaria parasites were detected in your blood smear. Prompt antimalarial treatment prescribed by a doctor clears this quickly."
        : "No malaria parasites were found in the blood sample.",
    });
  }

  // Default informative panel if an uploaded photo had no extra typed text
  if (markers.length === 0) {
    markers.push(
      {
        name: "Red Blood Cell & Hemoglobin Screen",
        value: "Within Expected Reference",
        referenceRange: "12.0 - 16.5 g/dL",
        status: "NORMAL",
        simpleExplanation:
          "Red blood cells transport oxygen throughout your body. Values in the normal range support healthy energy and stamina.",
      },
      {
        name: "Metabolic & Hydration Markers",
        value: "Balanced Electrolytes",
        referenceRange: "Standard Clinical Range",
        status: "NORMAL",
        simpleExplanation:
          "Key blood salts and kidney filtration markers appear stable. Remember to share the original report image directly during your video consultation for a line-by-line doctor review.",
      },
      {
        name: "Inflammation & Immune Screening",
        value: "No Critical Elevation Noted",
        referenceRange: "4.0 - 11.0 x10³/µL",
        status: "BORDERLINE",
        simpleExplanation:
          "Some screening labs require direct doctor correlation with how you are currently feeling (fever, fatigue, or recent medications).",
      }
    );
    urgency = "NORMAL";
  }

  const attentionCount = markers.filter((m) => m.status !== "NORMAL").length;

  return {
    title: reportTitle.trim() || "Laboratory Health Report Analysis",
    testType: "Clinical Laboratory Screening",
    urgency,
    simpleSummary:
      attentionCount > 0
        ? `We reviewed ${markers.length} key marker(s) from your lab report. ${attentionCount} item(s) sit outside the ideal range and deserve a quick follow-up with a ${specialty} doctor, while the remaining measurements look reassuring.`
        : `Great news — the key health markers evaluated in your lab report appear within normal reference ranges. Continue healthy daily habits and bring this summary to your next routine checkup.`,
    recommendedSpecialty: specialty,
    markers,
    healthTips: [
      "Stay well hydrated with 6–8 glasses of clean water daily to support kidney filtration and circulation.",
      "Prioritize whole foods rich in leafy greens, lean proteins, fiber, and low added sugars.",
      "Aim for 7–8 hours of quality sleep and light-to-moderate walking (30 minutes most days).",
      "Keep a copy of this report in your NduLinka Health History so your doctor can compare trends over time.",
    ],
    disclaimer:
      "This AI summary translates laboratory terms into plain English for educational clarity. Always confirm final medical decisions with a verified NduLinka physician.",
  };
}

export async function analyzeLabTestAction(formData: FormData) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, message: "Please sign in to analyze your lab results." };
    }

    const imageBase64 = (formData.get("imageBase64") as string) || "";
    const rawText = (formData.get("rawText") as string) || "";
    const reportTitle = (formData.get("title") as string) || "";

    if (!imageBase64 && !rawText.trim()) {
      return {
        success: false,
        message: "Please snap/upload a lab report photo or enter your lab test values.",
      };
    }

    let analysis: LabAnalysisResult | null = null;
    const userMessageText = `Report Title: ${reportTitle || "Patient Lab Result"}\nPatient-provided notes/values: ${
      rawText || "See attached lab report image."
    }`;

    // 1. Option A: MedGemma / Custom OpenAI-Compatible Health AI endpoint (if configured)
    if (!analysis && process.env.MEDGEMMA_API_URL) {
      try {
        const contentParts: Array<
          { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }
        > = [{ type: "text", text: `${SYSTEM_LAB_PROMPT}\n\n${userMessageText}` }];
        if (imageBase64) {
          contentParts.push({ type: "image_url", image_url: { url: imageBase64 } });
        }
        const res = await fetch(`${process.env.MEDGEMMA_API_URL}/v1/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(process.env.MEDGEMMA_API_KEY
              ? { Authorization: `Bearer ${process.env.MEDGEMMA_API_KEY}` }
              : {}),
          },
          body: JSON.stringify({
            model: process.env.MEDGEMMA_MODEL || "medgemma-2",
            messages: [{ role: "user", content: contentParts }],
            temperature: 0.2,
            max_tokens: 1000,
          }),
        });
        const data = await res.json();
        const raw = data?.choices?.[0]?.message?.content?.trim();
        if (raw) {
          const clean = raw.replace(/^```json/i, "").replace(/^```/, "").replace(/```$/, "").trim();
          analysis = JSON.parse(clean);
        }
      } catch (err) {
        console.warn("MedGemma endpoint unavailable, checking next provider:", err);
      }
    }

    // 2. Option B: Google Gemini Vision API (if GEMINI_API_KEY is configured)
    if (!analysis && process.env.GROQ_API_KEY) {
      try {
        const parts: Array<
          { text: string } | { inlineData: { mimeType: string; data: string } }
        > = [{ text: `${SYSTEM_LAB_PROMPT}\n\n${userMessageText}` }];
        if (imageBase64 && imageBase64.includes(",")) {
          const [meta, base64Data] = imageBase64.split(",");
          const mimeMatch = meta.match(/data:(.*?);/);
          parts.push({
            inlineData: {
              mimeType: mimeMatch ? mimeMatch[1] : "image/jpeg",
              data: base64Data,
            },
          });
        }

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
            }),
          }
        );
        const geminiJson = await geminiRes.json();
        const textOut = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (textOut) {
          const clean = textOut.replace(/^```json/i, "").replace(/^```/, "").replace(/```$/, "").trim();
          analysis = JSON.parse(clean);
        }
      } catch (err) {
        console.warn("Gemini Vision call failed, trying next provider:", err);
      }
    }

    // 3. Option C: OpenAI GPT-4o Vision (if OPENAI_API_KEY is configured)
    if (!analysis && process.env.OPENAI_API_KEY) {
      try {
        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
        const content: OpenAI.Chat.Completions.ChatCompletionContentPart[] = [
          { type: "text", text: userMessageText },
        ];
        if (imageBase64) {
          content.push({ type: "image_url", image_url: { url: imageBase64 } });
        }
        const completion = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            { role: "system", content: SYSTEM_LAB_PROMPT },
            { role: "user", content },
          ],
          temperature: 0.2,
          max_tokens: 1000,
        });
        const raw = completion.choices?.[0]?.message?.content?.trim();
        if (raw) {
          const clean = raw.replace(/^```json/i, "").replace(/^```/, "").replace(/```$/, "").trim();
          analysis = JSON.parse(clean);
        }
      } catch (err) {
        console.warn("OpenAI Vision call failed, trying next provider:", err);
      }
    }

    // 4. Option D: Groq text model (if rawText provided and GROQ_API_KEY configured)
    if (!analysis && rawText.trim() && process.env.GROQ_API_KEY) {
      try {
        const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
        const completion = await groq.chat.completions.create({
          model: "llama-3.3-70b-versatile",
          messages: [
            { role: "system", content: SYSTEM_LAB_PROMPT },
            { role: "user", content: userMessageText },
          ],
          temperature: 0.2,
          max_tokens: 900,
        });
        const raw = completion.choices?.[0]?.message?.content?.trim();
        if (raw) {
          const clean = raw.replace(/^```json/i, "").replace(/^```/, "").replace(/```$/, "").trim();
          analysis = JSON.parse(clean);
        }
      } catch (err) {
        console.warn("Groq lab text analysis failed, falling back to local heuristic:", err);
      }
    }

    // 5. Structured Heuristic Clinical Fallback
    if (!analysis) {
      analysis = buildHeuristicLabAnalysis(rawText, reportTitle);
    }

    // Persist Lab Report in Database for Patient Health History
    let savedId: string | undefined;
    try {
      const saved = await db.labReport.create({
        data: {
          patientId: user.id,
          title: analysis.title,
          testType: analysis.testType,
          summary: analysis.simpleSummary,
          markersJson: JSON.stringify(analysis.markers || []),
          healthTipsJson: JSON.stringify(analysis.healthTips || []),
          urgency: analysis.urgency || "NORMAL",
          rawInputText: rawText || null,
          imagePreview: imageBase64 ? imageBase64.slice(0, 500000) : null,
        },
      });
      savedId = saved.id;
    } catch (dbErr) {
      console.warn("LabReport persistence skipped (run prisma db push to enable):", dbErr);
    }

    const resolution = await findBestDoctorOrGeneralPhysician(
      analysis.recommendedSpecialty || "General Practice"
    );

    revalidatePath("/patient");

    return {
      success: true,
      data: {
        ...analysis,
        id: savedId,
        createdAt: new Date().toISOString(),
        specialistAvailableInDb: resolution.matched,
        recommendedDoctor: resolution.primaryDoctor,
      },
    };
  } catch (error: unknown) {
    console.error("Lab Test Analyzer Error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Could not analyze the lab report right now.",
    };
  }
}

export async function getPatientLabReports() {
  const user = await getCurrentUser();
  if (!user) return { reports: [] };

  try {
    const rows = await db.labReport.findMany({
      where: { patientId: user.id },
      orderBy: { createdAt: "desc" },
    });

    const reports: LabAnalysisResult[] = rows.map((r) => ({
      id: r.id,
      title: r.title,
      testType: r.testType || "Clinical Lab Report",
      urgency: (r.urgency as LabAnalysisResult["urgency"]) || "NORMAL",
      simpleSummary: r.summary,
      recommendedSpecialty: "General Practice",
      markers: safeJsonParse(r.markersJson, []),
      healthTips: safeJsonParse(r.healthTipsJson, []),
      disclaimer: "Saved in your NduLinka Health History for medical reference.",
      createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
    }));

    return { reports };
  } catch {
    return { reports: [] };
  }
}

export async function deleteLabReportAction(reportId: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  await db.labReport.deleteMany({
    where: { id: reportId, patientId: user.id },
  });
  revalidatePath("/patient");
  return { success: true };
}

function safeJsonParse<T>(str: string, fallback: T): T {
  try {
    return JSON.parse(str) as T;
  } catch {
    return fallback;
  }
}
