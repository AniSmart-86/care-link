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

  await db.$transaction(async (tx) => {
    await tx.user.update({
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
    try {
      await tx.$executeRaw`
        UPDATE "User"
        SET "verificationRejectionReason" = NULL
        WHERE "id" = ${user.id}
      `;
    } catch {
      // Column may not yet exist before migration is applied
    }
  });

  revalidatePath("/doctors");
  revalidatePath("/doctor");
  revalidatePath("/doctor/verification");
  revalidatePath("/admin");
  return { success: true, redirect: "/doctor/verification" as const };
}

export async function resubmitDoctorApplication(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "DOCTOR") {
    throw new Error("Unauthorized");
  }

  if (user.verificationStatus === "VERIFIED") {
    throw new Error("Your doctor account is already verified.");
  }

  const name = getOptionalString(formData, "name") || user.name || "";
  const phone = getOptionalString(formData, "phone");
  const specialty = getString(formData, "specialty");
  const experienceStr = getString(formData, "experience");
  const credentialUrl = getString(formData, "credentialUrl");
  const description = getOptionalString(formData, "description") || "";
  const imageUrl = getOptionalString(formData, "imageUrl");
  const consultationFeeStr = getOptionalString(formData, "consultationFee") || "15000";

  if (!name.trim() || name.trim().length > 80) {
    throw new Error("Please enter a valid full name (1–80 characters).");
  }

  if (phone && phone.length > 20) {
    throw new Error("Phone number is too long.");
  }

  try {
    const parsedCredential = new URL(credentialUrl);
    if (parsedCredential.protocol !== "https:" && parsedCredential.protocol !== "http:") {
      throw new Error();
    }
  } catch {
    throw new Error("Certificate URL must be a valid HTTP/HTTPS link.");
  }

  if (imageUrl) {
    try {
      if (new URL(imageUrl).protocol !== "https:") throw new Error();
    } catch {
      throw new Error("Profile image URL must be a valid HTTPS URL.");
    }
  }

  const experience = Number.parseInt(experienceStr, 10);
  if (!Number.isFinite(experience) || experience < 1 || experience > 100) {
    throw new Error("Experience must be between 1 and 100 years.");
  }

  const consultationFee = Number.parseFloat(consultationFeeStr);
  if (!Number.isFinite(consultationFee) || consultationFee < 1000) {
    throw new Error("Consultation fee must be at least ₦1,000.");
  }

  if (description.length > 2000) {
    throw new Error("Professional bio cannot exceed 2,000 characters.");
  }

  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        name: name.trim(),
        phone,
        specialty,
        experience,
        consultationFee,
        credentialUrl,
        description,
        ...(formData.has("imageUrl") ? { imageUrl } : {}),
        verificationStatus: "PENDING",
      },
    });
    try {
      await tx.$executeRaw`
        UPDATE "User"
        SET "verificationRejectionReason" = NULL
        WHERE "id" = ${user.id}
      `;
    } catch {
      // Column may not yet exist before migration is applied
    }
  });

  revalidatePath("/doctor/verification");
  revalidatePath("/doctor");
  revalidatePath("/doctors");
  revalidatePath("/admin");

  return {
    success: true,
    message: "Your updated credentials have been resubmitted and are now pending review.",
  };
}

export async function getDoctorRejectionReason(userId: string): Promise<string | null> {
  try {
    const rows = await db.$queryRaw<Array<{ verificationRejectionReason: string | null }>>`
      SELECT "verificationRejectionReason"
      FROM "User"
      WHERE "id" = ${userId}
      LIMIT 1
    `;
    return rows[0]?.verificationRejectionReason || null;
  } catch {
    return null;
  }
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
