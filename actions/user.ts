"use server";

import db from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { getString, getOptionalString } from "@/lib/utils/form";

export async function setUserRole(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const role = getString(formData, "role");
  if (!["PATIENT", "DOCTOR"].includes(role)) throw new Error("Invalid role");

  if (role === "PATIENT") {
    await db.user.update({
      where: { id: user.id },
      data: { role: "PATIENT" },
    });

    revalidatePath("/");
    revalidatePath("/patient");
    return { success: true, redirect: "/patient" as const };
  }

  // DOCTOR path
  const specialty = getString(formData, "specialty");
  const experienceStr = getString(formData, "experience");
  const credentialUrl = getString(formData, "credentialUrl");
  const description = getString(formData, "description");
  const imageUrl = getOptionalString(formData, "imageUrl");
  const consultationFeeStr = getOptionalString(formData, "consultationFee") || "15000";

  if (imageUrl) {
    try {
      if (new URL(imageUrl).protocol !== "https:") throw new Error();
    } catch {
      throw new Error("Profile image URL must be a valid HTTPS URL.");
    }
  }

  const experience = Number.parseInt(experienceStr, 10);
  if (!Number.isFinite(experience) || experience < 0) {
    throw new Error("Experience must be a valid non-negative integer");
  }

  const consultationFee = Number.parseFloat(consultationFeeStr) || 15000;

  await db.user.update({
    where: { id: user.id },
    data: {
      role: "DOCTOR",
      ...(imageUrl ? { imageUrl } : {}),
      specialty,
      experience,
      credentialUrl,
      description,
      consultationFee,
      verificationStatus: "PENDING",
    },
  });

  revalidatePath("/doctors");
  revalidatePath("/doctor");
  return { success: true, redirect: "/doctor/verification" as const };
}

export async function updateDoctorFee(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "DOCTOR") throw new Error("Unauthorized");

  const feeStr = getString(formData, "consultationFee");
  const fee = Number.parseFloat(feeStr);

  if (!Number.isFinite(fee) || fee < 1000) {
    throw new Error("Consultation fee must be at least ₦1,000");
  }

  await db.user.update({
    where: { id: user.id },
    data: { consultationFee: fee },
  });

  revalidatePath("/doctor");
  revalidatePath("/doctors");
  return { success: true, consultationFee: fee };
}

export { getCurrentUser };
