"use server";

import Groq from "groq-sdk";
import {
  findBestDoctorOrGeneralPhysician,
  getDbSpecialties,
  type DirectoryDoctor,
} from "@/actions/doctor";

export interface SymptomAnalysisResult {
  specialty: string;
  specialtySlug: string;
  urgency: "LOW" | "MODERATE" | "URGENT";
  summary: string;
  possibleConditions: string[];
  recommendedActions: string[];
  disclaimer: string;
  specialistAvailableInDb?: boolean;
  fallbackNote?: string;
  recommendedDoctor?: (DirectoryDoctor & { detailUrl: string }) | null;
}

const groq = process.env.GROQ_API_KEY
  ? new Groq({ apiKey: process.env.GROQ_API_KEY })
  : null;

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

export async function recommendSpecialtyAI(symptoms: string) {
  const trimmed = symptoms.trim();
  if (!trimmed) {
    throw new Error("Please provide a description of how you are feeling.");
  }

  if (!groq || !process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not configured. AI chat requires a Groq endpoint.");
  }

  const dbSpecialties = await getDbSpecialties();
  const dbSpecialtyHint =
    dbSpecialties.length > 0
      ? `- Active clinic specialties registered in our database right now: ${dbSpecialties.join(", ")}. Match the best fitting specialty from our database when relevant.`
      : `- Recommend the clearest medical specialty (e.g. Cardiology, Neurology, Dermatology, Gastroenterology, Orthopedics, Pediatrics, or General Physician).`;

  const prompt = `
You are an empathetic AI clinical triage assistant for Ndulinka Telehealth.
The patient describes how they feel: ${JSON.stringify(trimmed)}

Analyze the patient's symptoms and follow these response requirements:
- Start the summary with a brief, sincere expression of empathy before mentioning a specialty or giving any recommendations.
- Keep the summary to 5-10 sentences: acknowledge how the patient may feel, summarize their symptoms, and explain why the specialty may be appropriate.
- Provide cautious triage guidance, not a diagnosis. Do not claim certainty about possible conditions.
${dbSpecialtyHint}
- End the disclaimer with: "Thank you for using Ndulinka."
- Return only valid JSON matching this exact structure. Do not include markdown or text outside the JSON:
{
  "specialty": "Name of best medical specialty",
  "specialtySlug": "slug-name-in-lowercase-hyphenated",
  "urgency": "LOW" or "MODERATE" or "URGENT",
  "summary": "5-10 sentences, beginning with empathy and preceding any recommendations",
  "possibleConditions": ["Condition 1", "Condition 2", "Condition 3"],
  "recommendedActions": ["Action 1", "Action 2", "Action 3"],
  "disclaimer": "Standard clinical safety disclaimer, followed by a brief thank-you for using Ndulinka as its final sentence"
}
`;

  let triageData: SymptomAnalysisResult;
  try {
    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-120b",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
      max_tokens: 1000,
    });

    const raw = completion.choices?.[0]?.message?.content?.trim();
    if (!raw) {
      throw new Error("Groq endpoint returned an empty response.");
    }

    const parsed = JSON.parse(extractJsonObject(raw)) as Partial<SymptomAnalysisResult>;
    if (!parsed.specialty || !parsed.summary || !parsed.urgency) {
      throw new Error("Groq endpoint returned an incomplete triage payload.");
    }

    triageData = {
      specialty: parsed.specialty,
      specialtySlug:
        parsed.specialtySlug ||
        parsed.specialty.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      urgency:
        parsed.urgency === "URGENT" || parsed.urgency === "MODERATE" ? parsed.urgency : "LOW",
      summary: parsed.summary,
      possibleConditions: Array.isArray(parsed.possibleConditions) ? parsed.possibleConditions : [],
      recommendedActions: Array.isArray(parsed.recommendedActions) ? parsed.recommendedActions : [],
      disclaimer:
        parsed.disclaimer ||
        "This AI symptom assessment is for triage guidance only and does not replace professional medical care. Thank you for using Ndulinka.",
    };
  } catch (err: unknown) {
    console.error("Groq AI Symptom Checker Error:", err);
    throw new Error(
      err instanceof Error
        ? `Groq AI error: ${err.message}`
        : "Failed to get a response from the Groq AI endpoint."
    );
  }

  const resolution = await findBestDoctorOrGeneralPhysician(triageData.specialty);
  const enrichedData: SymptomAnalysisResult = {
    ...triageData,
    specialistAvailableInDb: resolution.matched,
    recommendedDoctor: resolution.primaryDoctor,
    fallbackNote:
      !resolution.matched && resolution.primaryDoctor
        ? `No verified ${triageData.specialty} specialist is currently available. We recommend booking ${
            resolution.primaryDoctor.name ? `Dr. ${resolution.primaryDoctor.name}` : "a General Physician"
          } (${resolution.primaryDoctor.specialty || "General Physician"}) for your consultation.`
        : !resolution.matched && !resolution.primaryDoctor
        ? `No verified ${triageData.specialty} specialist is currently available. Browse our doctors directory to book a General Physician.`
        : undefined,
  };

  return {
    success: true,
    message: `${triageData.summary}\n\nBased on your symptoms, we recommend consulting a ${triageData.specialty}.`,
    data: enrichedData,
  };
}
