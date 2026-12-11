"use server";

import db from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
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

function extractJsonObject(raw: string): string {
  const cleaned = raw
    .replace(/^```json/i, "")
    .replace(/^```/, "")
    .replace(/```$/, "")
    .trim();
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return cleaned.slice(firstBrace, lastBrace + 1);
  }
  return cleaned;
}

function normalizeLabAnalysis(parsed: Partial<LabAnalysisResult>, fallbackTitle: string): LabAnalysisResult {
  if (!parsed || !parsed.simpleSummary || !Array.isArray(parsed.markers)) {
    throw new Error("AI endpoint returned an incomplete lab analysis structure.");
  }

  return {
    title: parsed.title?.trim() || fallbackTitle.trim() || "Laboratory Health Report Analysis",
    testType: parsed.testType?.trim() || "Clinical Laboratory Screening",
    urgency:
      parsed.urgency === "URGENT" || parsed.urgency === "ATTENTION" ? parsed.urgency : "NORMAL",
    simpleSummary: parsed.simpleSummary,
    recommendedSpecialty: parsed.recommendedSpecialty?.trim() || "General Practice",
    markers: parsed.markers.map((m) => ({
      name: m.name || "Lab Marker",
      value: m.value || "N/A",
      referenceRange: m.referenceRange || "Standard Reference",
      status:
        m.status === "HIGH" || m.status === "LOW" || m.status === "BORDERLINE"
          ? m.status
          : "NORMAL",
      simpleExplanation: m.simpleExplanation || "",
    })),
    healthTips: Array.isArray(parsed.healthTips) ? parsed.healthTips : [],
    disclaimer:
      parsed.disclaimer ||
      "This AI lab interpretation is for educational support only and does not substitute for diagnosis by a licensed physician.",
  };
}

export async function analyzeLabTestAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Please sign in to analyze your lab results.");
  }

  const imageBase64 = (formData.get("imageBase64") as string) || "";
  const rawText = (formData.get("rawText") as string) || "";
  const reportTitle = (formData.get("title") as string) || "";

  if (!imageBase64 && !rawText.trim()) {
    throw new Error("Please snap/upload a lab report photo or enter your lab test values.");
  }

  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasGroq = Boolean(process.env.GROQ_API_KEY);

  if (!hasGemini && !hasGroq) {
    throw new Error(
      "Neither GEMINI_API_KEY nor GROQ_API_KEY is configured. Lab test analyzer requires a Gemini or Groq endpoint."
    );
  }

  let analysis: LabAnalysisResult | null = null;
  const providerErrors: string[] = [];
  const userMessageText = `Report Title: ${reportTitle || "Patient Lab Result"}\nPatient-provided notes/values: ${
    rawText || "See attached lab report image."
  }`;

  // 1. Try Google Gemini endpoint (supports both image + text)
  if (hasGemini) {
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
      if (!geminiRes.ok) {
        throw new Error(geminiJson?.error?.message || `Gemini HTTP ${geminiRes.status}`);
      }

      const textOut = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!textOut) {
        throw new Error("Gemini returned an empty response.");
      }

      const parsed = JSON.parse(extractJsonObject(textOut)) as Partial<LabAnalysisResult>;
      analysis = normalizeLabAnalysis(parsed, reportTitle);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gemini request failed";
      console.warn("Gemini lab analysis failed:", msg);
      providerErrors.push(`Gemini: ${msg}`);
    }
  }

  // 2. Try Groq endpoint if Gemini did not succeed
  if (!analysis && hasGroq) {
    try {
      const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
      const contentParts: Array<
        { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }
      > = [{ type: "text", text: userMessageText }];

      if (imageBase64) {
        contentParts.push({ type: "image_url", image_url: { url: imageBase64 } });
      }

      const model = imageBase64
        ? "meta-llama/llama-4-scout-17b-16e-instruct"
        : "openai/gpt-oss-120b";

      const completion = await groq.chat.completions.create({
        model,
        messages: [
          { role: "system", content: SYSTEM_LAB_PROMPT },
          {
            role: "user",
            content: imageBase64 ? contentParts : userMessageText,
          },
        ],
        temperature: 0.2,
        max_tokens: 1200,
      });

      const raw = completion.choices?.[0]?.message?.content?.trim();
      if (!raw) {
        throw new Error("Groq returned an empty response.");
      }

      const parsed = JSON.parse(extractJsonObject(raw)) as Partial<LabAnalysisResult>;
      analysis = normalizeLabAnalysis(parsed, reportTitle);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Groq request failed";
      console.warn("Groq lab analysis failed:", msg);
      providerErrors.push(`Groq: ${msg}`);
    }
  }

  if (!analysis) {
    throw new Error(
      `Failed to analyze lab report from Gemini or Groq endpoint. ${providerErrors.join(" | ")}`
    );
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
