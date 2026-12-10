"use server";

import db from "@/lib/prisma";

export interface DirectoryDoctor {
  id: string;
  name: string | null;
  imageUrl: string | null;
  specialty: string | null;
  experience: number | null;
  description: string | null;
  consultationFee: number | null;
}

export interface ResolvedDoctorRecommendation {
  matched: boolean;
  requestedSpecialty: string;
  doctors: DirectoryDoctor[];
  primaryDoctor: (DirectoryDoctor & { detailUrl: string }) | null;
  fallbackLabel: string | null;
}

function normalizeSpecialtyText(value: string | null | undefined): string {
  return decodeURIComponent(value || "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function isGeneralPhysicianSpecialty(specialty: string | null | undefined): boolean {
  const s = normalizeSpecialtyText(specialty);
  return (
    s.includes("general") ||
    s.includes("family") ||
    s.includes("primary") ||
    s === "gp"
  );
}

export function buildDoctorDetailUrl(
  specialty: string | null | undefined,
  doctorId: string
): string {
  const safeSpecialty = encodeURIComponent((specialty || "General Practice").trim());
  return `/doctors/${safeSpecialty}/${doctorId}`;
}

export async function getDoctorAvailability() {
  try {
    const doctor = await db.user.findFirst({
      where: {
        role: "DOCTOR",
        verificationStatus: "VERIFIED",
      },
      select: { id: true },
    });

    return { available: Boolean(doctor) };
  } catch (error) {
    console.error("Error checking doctor availability:", error);
    return { error: "Unable to check doctor availability right now." };
  }
}

export async function getAllVerifiedDoctors() {
  try {
    const doctors = await db.user.findMany({
      where: {
        role: "DOCTOR",
        verificationStatus: "VERIFIED",
      },
      select: {
        id: true,
        name: true,
        imageUrl: true,
        specialty: true,
        experience: true,
        description: true,
        consultationFee: true,
      },
      orderBy: [{ experience: "desc" }, { name: "asc" }],
    });

    const specialties = Array.from(
      new Set(
        doctors
          .map((doc) => doc.specialty?.trim())
          .filter((spec): spec is string => Boolean(spec))
      )
    ).sort((a, b) => a.localeCompare(b));

    return { doctors, specialties, error: null };
  } catch (err) {
    console.error("Error fetching verified doctors:", err);
    return { doctors: [], specialties: [], error: "Failed to load verified doctors." };
  }
}

export async function getDbSpecialties(): Promise<string[]> {
  try {
    const rows = await db.user.findMany({
      where: {
        role: "DOCTOR",
        verificationStatus: "VERIFIED",
        specialty: { not: null },
      },
      select: { specialty: true },
      distinct: ["specialty"],
    });

    return rows
      .map((r) => r.specialty?.trim())
      .filter((s): s is string => Boolean(s))
      .sort((a, b) => a.localeCompare(b));
  } catch (err) {
    console.error("Error fetching specialties from DB:", err);
    return [];
  }
}

export async function getDoctorsBySpecialty(specialty: string) {
  try {
    const normalizedQuery = normalizeSpecialtyText(specialty);

    const allVerified = await db.user.findMany({
      where: {
        role: "DOCTOR",
        verificationStatus: "VERIFIED",
      },
      select: {
        id: true,
        name: true,
        imageUrl: true,
        specialty: true,
        experience: true,
        description: true,
        consultationFee: true,
      },
      orderBy: [{ experience: "desc" }, { name: "asc" }],
    });

    const matching = allVerified.filter((doc) => {
      const docSpec = normalizeSpecialtyText(doc.specialty);
      return (
        docSpec === normalizedQuery ||
        docSpec.includes(normalizedQuery) ||
        normalizedQuery.includes(docSpec)
      );
    });

    const fallbackGeneralPhysicians =
      matching.length === 0
        ? allVerified.filter((doc) => isGeneralPhysicianSpecialty(doc.specialty))
        : [];

    return {
      doctors: matching,
      fallbackDoctors:
        fallbackGeneralPhysicians.length > 0
          ? fallbackGeneralPhysicians
          : matching.length === 0
          ? allVerified.slice(0, 4)
          : [],
      error: null,
    };
  } catch (err) {
    console.error("Error fetching doctors by specialty:", err);
    return { doctors: [], fallbackDoctors: [], error: "Failed to fetch doctors" };
  }
}

export async function findBestDoctorOrGeneralPhysician(
  requestedSpecialty: string
): Promise<ResolvedDoctorRecommendation> {
  try {
    const { doctors: allVerified } = await getAllVerifiedDoctors();
    const target = normalizeSpecialtyText(requestedSpecialty);

    const exactOrPartial = allVerified.filter((doc) => {
      const docSpec = normalizeSpecialtyText(doc.specialty);
      if (!docSpec) return false;
      return docSpec === target || docSpec.includes(target) || target.includes(docSpec);
    });

    if (exactOrPartial.length > 0) {
      const primary = exactOrPartial[0];
      return {
        matched: true,
        requestedSpecialty,
        doctors: exactOrPartial,
        primaryDoctor: {
          ...primary,
          detailUrl: buildDoctorDetailUrl(primary.specialty, primary.id),
        },
        fallbackLabel: null,
      };
    }

    // No doctor found in the requested specialty: look for a General Physician in DB
    const generalPhysicians = allVerified.filter((doc) =>
      isGeneralPhysicianSpecialty(doc.specialty)
    );
    const fallbackPool = generalPhysicians.length > 0 ? generalPhysicians : allVerified;
    const primaryFallback = fallbackPool[0] || null;

    return {
      matched: false,
      requestedSpecialty,
      doctors: fallbackPool,
      primaryDoctor: primaryFallback
        ? {
            ...primaryFallback,
            detailUrl: buildDoctorDetailUrl(primaryFallback.specialty, primaryFallback.id),
          }
        : null,
      fallbackLabel:
        generalPhysicians.length > 0 ? "General Physician" : fallbackPool.length > 0 ? "Available Physician" : null,
    };
  } catch (err) {
    console.error("Error resolving recommended doctor:", err);
    return {
      matched: false,
      requestedSpecialty,
      doctors: [],
      primaryDoctor: null,
      fallbackLabel: null,
    };
  }
}
