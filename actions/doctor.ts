"use server";

import db from "@/lib/prisma";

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

export async function getDoctorsBySpecialty(specialty: string) {
  try {
    const normalized = specialty.split("%20").join(" ");
    const doctors = await db.user.findMany({
      where: {
        role: "DOCTOR",
        specialty: normalized,
        verificationStatus: "VERIFIED",
      },
      orderBy: { name: "asc" },
    });
    return { doctors };
  } catch (err) {
    console.error("Error fetching doctors by specialty:", err);
    return { error: "Failed to fetch doctors" };
  }
}
