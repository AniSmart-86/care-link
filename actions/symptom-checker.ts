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

// Heuristic matcher as reliable fallback or validation
function heuristicSymptomMatcher(symptoms: string): SymptomAnalysisResult {
  const lower = symptoms.toLowerCase();

  if (
    lower.includes("chest") ||
    lower.includes("heart") ||
    lower.includes("palpitation") ||
    lower.includes("blood pressure") ||
    lower.includes("shortness of breath")
  ) {
    return {
      specialty: "Cardiology",
      specialtySlug: "cardiology",
      urgency: lower.includes("crushing") || lower.includes("radiating") ? "URGENT" : "MODERATE",
      summary: "Your symptoms indicate potential cardiovascular involvement requiring clinical evaluation.",
      possibleConditions: ["Hypertension", "Angina", "Arrhythmia", "Cardiovascular strain"],
      recommendedActions: [
        "Avoid strenuous physical exertion until evaluated.",
        "Monitor blood pressure and resting pulse if a monitor is available.",
        "If you experience severe crushing chest pain radiating to your left arm or jaw, seek emergency care immediately.",
        "Book a video consultation with a certified Cardiologist.",
      ],
      disclaimer: "This AI symptom assessment is for triage guidance only and does not replace emergency medical care.",
    };
  }

  if (
    lower.includes("headache") ||
    lower.includes("migraine") ||
    lower.includes("dizzy") ||
    lower.includes("dizziness") ||
    lower.includes("numbness") ||
    lower.includes("seizure") ||
    lower.includes("tingling")
  ) {
    return {
      specialty: "Neurology",
      specialtySlug: "neurology",
      urgency: lower.includes("sudden") || lower.includes("speech") ? "URGENT" : "MODERATE",
      summary: "Your description aligns with neurological or vascular cephalalgia patterns.",
      possibleConditions: ["Migraine with aura", "Tension headache", "Cervicogenic headache", "Vestibular disturbance"],
      recommendedActions: [
        "Rest in a quiet, darkened room and stay well-hydrated.",
        "Track duration, triggers, and any visual or sensory changes.",
        "Consult with a Neurologist for comprehensive neuro-vascular evaluation.",
      ],
      disclaimer: "If you experience sudden severe headache ('thunderclap'), facial drooping, or weakness on one side, seek emergency assistance immediately.",
    };
  }

  if (
    lower.includes("skin") ||
    lower.includes("rash") ||
    lower.includes("itching") ||
    lower.includes("itch") ||
    lower.includes("acne") ||
    lower.includes("eczema") ||
    lower.includes("hives")
  ) {
    return {
      specialty: "Dermatology",
      specialtySlug: "dermatology",
      urgency: "LOW",
      summary: "Your symptoms suggest a dermatological or allergic dermatosis condition.",
      possibleConditions: ["Contact dermatitis", "Eczema / Atopic dermatitis", "Urticaria (Hives)", "Fungal / Bacterial skin infection"],
      recommendedActions: [
        "Avoid scratching the affected area to prevent secondary bacterial infection.",
        "Use a gentle, fragrance-free moisturizer and mild soap.",
        "Note any new foods, detergents, or cosmetic products introduced recently.",
        "Consult a Dermatologist for precise visual assessment and prescription treatment.",
      ],
      disclaimer: "Seek urgent attention if skin rash is accompanied by facial swelling, breathing difficulty, or high fever.",
    };
  }

  if (
    lower.includes("stomach") ||
    lower.includes("belly") ||
    lower.includes("abdomen") ||
    lower.includes("abdominal") ||
    lower.includes("vomit") ||
    lower.includes("nausea") ||
    lower.includes("diarrhea") ||
    lower.includes("acid") ||
    lower.includes("heartburn")
  ) {
    return {
      specialty: "Gastroenterology",
      specialtySlug: "gastroenterology",
      urgency: lower.includes("blood") || lower.includes("severe") ? "URGENT" : "MODERATE",
      summary: "Your symptoms are consistent with gastrointestinal tract irritation or digestive dysfunction.",
      possibleConditions: ["GERD / Gastritis", "Gastroenteritis", "Irritable Bowel Syndrome", "Peptic Ulcer Disease"],
      recommendedActions: [
        "Stay hydrated with oral rehydration salts or clear broths.",
        "Eat smaller, bland meals and avoid spicy, greasy, or acidic foods.",
        "Schedule a consultation with a Gastroenterologist.",
      ],
      disclaimer: "Seek emergency evaluation if you notice vomiting blood, black stools, or severe unrelenting abdominal pain.",
    };
  }

  if (
    lower.includes("bone") ||
    lower.includes("joint") ||
    lower.includes("knee") ||
    lower.includes("back pain") ||
    lower.includes("spine") ||
    lower.includes("sprain") ||
    lower.includes("fracture")
  ) {
    return {
      specialty: "Orthopedics",
      specialtySlug: "orthopedics",
      urgency: "MODERATE",
      summary: "Your symptoms point toward musculoskeletal or joint involvement.",
      possibleConditions: ["Osteoarthritis", "Ligament strain / sprain", "Lumbar disc strain", "Tendinopathy"],
      recommendedActions: [
        "Apply the RICE protocol (Rest, Ice, Compression, Elevation) if acute injury.",
        "Avoid heavy lifting or high-impact stress on the affected joint.",
        "Schedule an orthopedic evaluation for targeted physical assessment or imaging referral.",
      ],
      disclaimer: "If you are unable to bear weight or notice visible deformity, seek urgent orthopaedic care.",
    };
  }

  if (
    lower.includes("child") ||
    lower.includes("baby") ||
    lower.includes("infant") ||
    lower.includes("toddler") ||
    lower.includes("pediatric")
  ) {
    return {
      specialty: "Pediatrics",
      specialtySlug: "pediatrics",
      urgency: lower.includes("fever") ? "MODERATE" : "LOW",
      summary: "Pediatric health evaluation recommended for child-specific physiology and dosage care.",
      possibleConditions: ["Pediatric viral illness", "Upper respiratory tract infection", "Childhood allergic response"],
      recommendedActions: [
        "Ensure frequent fluid intake and monitor child's alertness and temperature.",
        "Do not administer adult medications or aspirin to children.",
        "Book a consultation with a certified Pediatrician.",
      ],
      disclaimer: "Any infant under 3 months with a fever (>38°C / 100.4°F) must be seen by a pediatrician promptly.",
    };
  }

  // Default to General Practice
  return {
    specialty: "General Practice",
    specialtySlug: "general-practice",
    urgency: "LOW",
    summary: "Your symptoms would benefit most from a comprehensive primary care examination.",
    possibleConditions: ["General viral malaise", "Systemic fatigue", "Mild seasonal infection", "General wellness check"],
    recommendedActions: [
      "Maintain adequate rest and stay hydrated.",
      "Record temperature readings and note symptom changes over 24-48 hours.",
      "Schedule a consultation with a General Practitioner on NduLinka.",
    ],
    disclaimer: "This triage summary is informative. Always consult a licensed physician for professional medical diagnosis and prescription treatment.",
  };
}

export async function recommendSpecialtyAI(symptoms: string) {
  try {
    const trimmed = symptoms.trim();
    if (!trimmed) {
      return {
        success: false,
        message: "Please provide a description of how you are feeling.",
      };
    }

    const dbSpecialties = await getDbSpecialties();
    let triageData: SymptomAnalysisResult | null = null;

    // Try Groq LLM if configured
    if (groq) {
      try {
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

        const completion = await groq.chat.completions.create({
          model: "llama3-70b-8192",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.2,
          max_tokens: 350,
        });

        const raw = completion.choices?.[0]?.message?.content?.trim();
        if (raw) {
          const jsonText = raw.replace(/^```json/i, "").replace(/^```/, "").replace(/```$/, "").trim();
          triageData = JSON.parse(jsonText) as SymptomAnalysisResult;
        }
      } catch (llmErr) {
        console.warn("Groq LLM call fell back to heuristic matcher:", llmErr);
      }
    }

    if (!triageData) {
      triageData = heuristicSymptomMatcher(trimmed);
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
  } catch (error: unknown) {
    console.error("AI Error:", error);
    return {
      success: false,
      message: "Sorry, I could not process your symptom request at the moment. Please try again or visit Find Doctors.",
    };
  }
}
