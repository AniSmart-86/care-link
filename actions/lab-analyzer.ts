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
A patient has snapped a photo of or uploaded/entered their laboratory test report.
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

const GEMINI_LAB_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
];

const OPENROUTER_VISION_FREE_MODELS = [
  "nvidia/nemotron-3.5-super-vl:free",
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
  "openrouter/free",
];

const OPENROUTER_TEXT_FREE_MODELS = [
  "openrouter/free",
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3.5-super-vl:free",
];

function extractJsonObject(raw: string): string {
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return cleaned.slice(firstBrace, lastBrace + 1);
  }
  return cleaned;
}

function normalizeLabAnalysis(
  parsed: Partial<LabAnalysisResult>,
  fallbackTitle: string
): LabAnalysisResult {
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

function parseDataUrl(dataUrl: string): { mimeType: string; base64Data: string } | null {
  if (!dataUrl.startsWith("data:")) return null;
  const marker = ";base64,";
  const markerIndex = dataUrl.indexOf(marker);
  if (markerIndex <= 5) return null;
  const mimeType = dataUrl.slice(5, markerIndex).trim();
  const base64Data = dataUrl.slice(markerIndex + marker.length).trim();
  if (!mimeType || !base64Data) return null;
  return { mimeType, base64Data };
}

function uniqueModels(override: string | undefined, defaults: string[]): string[] {
  const trimmed = override?.trim();
  if (!trimmed) return defaults;
  return [trimmed, ...defaults.filter((m) => m !== trimmed)];
}

async function analyzeWithGemini(
  apiKey: string,
  userMessageText: string,
  imageBase64: string,
  reportTitle: string
): Promise<LabAnalysisResult> {
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
    { text: `${SYSTEM_LAB_PROMPT}\n\n${userMessageText}` },
  ];

  if (imageBase64) {
    const parsedFile = parseDataUrl(imageBase64);
    if (!parsedFile) {
      throw new Error("Uploaded file is not a valid base64 data URL.");
    }
    parts.push({
      inlineData: {
        mimeType: parsedFile.mimeType || "image/jpeg",
        data: parsedFile.base64Data,
      },
    });
  }

  const models = uniqueModels(process.env.GEMINI_LAB_MODEL, GEMINI_LAB_MODELS);
  let lastError = "Gemini request failed.";

  for (const model of models) {
    try {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 2048,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      const geminiJson = (await geminiRes.json().catch(() => null)) as {
        error?: { message?: string; status?: string };
        candidates?: Array<{
          finishReason?: string;
          content?: { parts?: Array<{ text?: string; thought?: boolean }> };
        }>;
      } | null;

      if (!geminiRes.ok) {
        const message = geminiJson?.error?.message || `Gemini HTTP ${geminiRes.status}`;
        lastError = `${model}: ${message}`;
        console.warn(`[Gemini lab analysis] ${lastError}`);
        // Invalid API key / permission error won't succeed on other models
        if (geminiRes.status === 401 || geminiRes.status === 403) {
          throw new Error(lastError);
        }
        continue;
      }

      const candidate = geminiJson?.candidates?.[0];
      if (!candidate) {
        lastError = `${model}: Gemini returned no candidates.`;
        continue;
      }

      if (candidate.finishReason === "SAFETY" || candidate.finishReason === "RECITATION") {
        lastError = `${model}: Response blocked (${candidate.finishReason}).`;
        continue;
      }

      const responseParts = candidate.content?.parts ?? [];
      const textOut = responseParts
        .filter((part) => !part.thought && typeof part.text === "string")
        .map((part) => part.text as string)
        .join("")
        .trim();

      if (!textOut) {
        lastError = `${model}: Gemini returned an empty response.`;
        continue;
      }

      const parsed = JSON.parse(extractJsonObject(textOut)) as Partial<LabAnalysisResult>;
      return normalizeLabAnalysis(parsed, reportTitle);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gemini request failed";
      lastError = msg;
      if (msg.includes("HTTP 401") || msg.includes("HTTP 403") || msg.includes("API key")) {
        break;
      }
    }
  }

  throw new Error(lastError);
}

type OpenRouterContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } }
  | { type: "file"; file: { filename: string; file_data: string } };

async function analyzeWithOpenRouter(
  apiKey: string,
  userMessageText: string,
  imageBase64: string,
  reportTitle: string
): Promise<LabAnalysisResult> {
  const isPdf = imageBase64.startsWith("data:application/pdf");
  const isImage = imageBase64.startsWith("data:image/");

  const contentParts: OpenRouterContentPart[] = [{ type: "text", text: userMessageText }];
  if (isImage) {
    contentParts.push({ type: "image_url", image_url: { url: imageBase64 } });
  } else if (isPdf) {
    contentParts.push({
      type: "file",
      file: { filename: "lab-report.pdf", file_data: imageBase64 },
    });
  }

  const defaultModels = isImage
    ? OPENROUTER_VISION_FREE_MODELS
    : OPENROUTER_TEXT_FREE_MODELS;
  const models = uniqueModels(process.env.OPENROUTER_LAB_MODEL, defaultModels);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://www.ndulinka.com";

  let lastError = "OpenRouter request failed.";

  for (const model of models) {
    try {
      const payload: Record<string, unknown> = {
        model,
        messages: [
          { role: "system", content: SYSTEM_LAB_PROMPT },
          {
            role: "user",
            content: isImage || isPdf ? contentParts : userMessageText,
          },
        ],
        temperature: 0.2,
        max_tokens: 2048,
      };

      if (isPdf) {
        payload.plugins = [{ id: "file-parser", pdf: { engine: "pdf-text" } }];
      }

      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "HTTP-Referer": appUrl,
          "X-Title": "NduLinka Lab Test Analyzer",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const json = (await response.json().catch(() => null)) as {
        error?: { message?: string; code?: number };
        choices?: Array<{
          message?: {
            content?: string | Array<{ type?: string; text?: string }>;
          };
        }>;
      } | null;

      if (!response.ok) {
        const message = json?.error?.message || `OpenRouter HTTP ${response.status}`;
        lastError = `${model}: ${message}`;
        console.warn(`[OpenRouter lab analysis] ${lastError}`);
        if (response.status === 401 || response.status === 402 || response.status === 403) {
          throw new Error(lastError);
        }
        continue;
      }

      const rawContent = json?.choices?.[0]?.message?.content;
      const textOut =
        typeof rawContent === "string"
          ? rawContent.trim()
          : Array.isArray(rawContent)
          ? rawContent
              .map((part) => (typeof part?.text === "string" ? part.text : ""))
              .join("")
              .trim()
          : "";

      if (!textOut) {
        lastError = `${model}: OpenRouter returned an empty response.`;
        continue;
      }

      const parsed = JSON.parse(extractJsonObject(textOut)) as Partial<LabAnalysisResult>;
      return normalizeLabAnalysis(parsed, reportTitle);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "OpenRouter request failed";
      lastError = msg;
      if (msg.includes("HTTP 401") || msg.includes("HTTP 402") || msg.includes("HTTP 403")) {
        break;
      }
    }
  }

  throw new Error(lastError);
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

  const geminiKey = process.env.GEMINI_API_KEY;
  const openRouterKey = process.env.OPEN_ROUTER_KEY || process.env.OPENROUTER_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;

  if (!geminiKey && !openRouterKey && !groqKey) {
    throw new Error(
      "No AI provider key is configured. Set GEMINI_API_KEY, OPEN_ROUTER_KEY, or GROQ_API_KEY."
    );
  }

  let analysis: LabAnalysisResult | null = null;
  const providerErrors: string[] = [];
  const userMessageText = `Report Title: ${reportTitle || "Patient Lab Result"}\nPatient-provided notes/values: ${
    rawText || "See attached lab report file."
  }`;

  // 1. Primary: Google Gemini API (supports images, PDFs, and text)
  if (geminiKey) {
    try {
      analysis = await analyzeWithGemini(geminiKey, userMessageText, imageBase64, reportTitle);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gemini request failed";
      console.warn("Gemini lab analysis failed:", msg);
      providerErrors.push(`Gemini: ${msg}`);
    }
  }

  // 2. Fallback #1: OpenRouter (free vision & text models)
  if (!analysis && openRouterKey) {
    try {
      analysis = await analyzeWithOpenRouter(
        openRouterKey,
        userMessageText,
        imageBase64,
        reportTitle
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "OpenRouter request failed";
      console.warn("OpenRouter lab analysis failed:", msg);
      providerErrors.push(`OpenRouter: ${msg}`);
    }
  }

  // 3. Fallback #2: Groq (text or legacy vision fallback when PDF is not used)
  if (!analysis && groqKey) {
    const isPdf = imageBase64.startsWith("data:application/pdf");
    if (isPdf && !rawText.trim()) {
      providerErrors.push("Groq: PDF attachments are not supported directly by Groq.");
    } else {
      try {
        const groq = new Groq({ apiKey: groqKey });
        const useImage = Boolean(imageBase64 && !isPdf);
        const contentParts: Array<
          { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }
        > = [{ type: "text", text: userMessageText }];

        if (useImage) {
          contentParts.push({ type: "image_url", image_url: { url: imageBase64 } });
        }

        const model = useImage
          ? "meta-llama/llama-4-scout-17b-16e-instruct"
          : "openai/gpt-oss-120b";

        const completion = await groq.chat.completions.create({
          model,
          messages: [
            { role: "system", content: SYSTEM_LAB_PROMPT },
            {
              role: "user",
              content: useImage ? contentParts : userMessageText,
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
  }

  if (!analysis) {
    throw new Error(
      `Failed to analyze lab report across configured AI providers. ${providerErrors.join(" | ")}`
    );
  }

  // Persist Lab Report in Database for Patient Health History
  let savedId: string | undefined;
  try {
    const isSafeImagePreview =
      imageBase64.startsWith("data:image/") && imageBase64.length <= 500000;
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
        imagePreview: isSafeImagePreview ? imageBase64 : null,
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
