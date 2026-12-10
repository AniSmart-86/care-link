"use server";

import db from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { sendEmail } from "@/lib/mail";
import { formatNaira } from "@/lib/types";
import type { $Enums, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { getString, getBoolean } from "@/lib/utils/form";

export async function isAdmin(): Promise<boolean> {
  const user = await getCurrentUser();
  return user?.role === "ADMIN";
}

export async function getAdminPlatformStats() {
  if (!(await isAdmin())) throw new Error("Unauthorized");

  const [
    totalPatients,
    verifiedDoctors,
    pendingDoctors,
    totalAppointments,
    completedAppointments,
    pendingRefundsCount,
    allWithdrawals,
  ] = await Promise.all([
    db.user.count({ where: { role: "PATIENT" } }),
    db.user.count({ where: { role: "DOCTOR", verificationStatus: "VERIFIED" } }),
    db.user.count({ where: { role: "DOCTOR", verificationStatus: "PENDING" } }),
    db.appointment.count({ where: { isPaid: true } }),
    db.appointment.count({ where: { status: "COMPLETED" } }),
    db.appointment.count({ where: { status: "CANCELED", refundStatus: "PENDING" } }),
    db.withdrawalRequest.findMany({
      select: { platformFee: true, status: true, requestedAmount: true, netAmount: true },
    }),
  ]);

  const platformRevenue = allWithdrawals.reduce((sum, w) => sum + (w.platformFee || 0), 0);
  const totalPayouts = allWithdrawals
    .filter((w) => w.status === "PAID" || w.status === "APPROVED")
    .reduce((sum, w) => sum + (w.netAmount || 0), 0);

  return {
    totalPatients,
    verifiedDoctors,
    pendingDoctors,
    totalAppointments,
    completedAppointments,
    pendingRefundsCount,
    platformRevenue,
    totalPayouts,
    totalWithdrawalRequests: allWithdrawals.length,
  };
}

export async function getPendingDoctors() {
  if (!(await isAdmin())) throw new Error("Unauthorized");

  const doctors = await db.user.findMany({
    where: { role: "DOCTOR", verificationStatus: "PENDING" },
    orderBy: { createdAt: "desc" },
  });
  return { doctors };
}

export async function getVerifiedDoctors() {
  if (!(await isAdmin())) throw new Error("Unauthorized");

  const doctors = await db.user.findMany({
    where: { role: "DOCTOR", verificationStatus: "VERIFIED" },
    include: {
      doctorAppointments: { select: { id: true, status: true, amountPaid: true } },
    },
    orderBy: { createdAt: "asc" },
  });
  return { doctors };
}

export async function getAllPatientsAdmin() {
  if (!(await isAdmin())) throw new Error("Unauthorized");

  const patients = await db.user.findMany({
    where: { role: "PATIENT" },
    include: {
      patientAppointments: { select: { id: true, status: true, amountPaid: true, createdAt: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return { patients };
}

export async function getAllAppointmentsAdmin() {
  if (!(await isAdmin())) throw new Error("Unauthorized");

  const appointments = await db.appointment.findMany({
    include: {
      patient: { select: { id: true, name: true, email: true } },
      doctor: { select: { id: true, name: true, email: true, specialty: true, consultationFee: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return { appointments };
}

export async function getAllWithdrawalsAdmin() {
  if (!(await isAdmin())) throw new Error("Unauthorized");

  try {
    const withdrawals = await db.withdrawalRequest.findMany({
      include: {
        doctor: { select: { id: true, name: true, email: true, specialty: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return { withdrawals };
  } catch {
    return { withdrawals: [] };
  }
}

export async function updateAppointmentRefundStatusAction(formData: FormData) {
  if (!(await isAdmin())) throw new Error("Unauthorized");

  const appointmentId = getString(formData, "appointmentId");
  const status = getString(formData, "refundStatus"); // "PAID" | "PENDING"

  if (!["PAID", "PENDING"].includes(status)) {
    throw new Error("Invalid refund status");
  }

  const appointment = await db.appointment.findUnique({
    where: { id: appointmentId },
    include: { patient: true, doctor: true },
  });

  if (!appointment) throw new Error("Appointment not found");

  await db.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.appointment.update({
      where: { id: appointmentId },
      data: {
        refundStatus: status as $Enums.RefundStatus,
        refundUpdatedAt: new Date(),
      },
    });

    if (status === "PAID" && appointment.amountPaid) {
      await tx.financialTransaction.create({
        data: {
          userId: appointment.patientId,
          amount: Number(appointment.amountPaid),
          type: "APPOINTMENT_REFUND",
          reference: appointment.paymentReference || appointment.id,
          description: `Refund paid for cancelled appointment with Dr. ${appointment.doctor?.name || "Doctor"}`,
        },
      });
    }
  });

  if (status === "PAID" && appointment.patient?.email) {
    await sendEmail({
      to: appointment.patient.email,
      subject: `Refund Processed — ${formatNaira(appointment.amountPaid || 0)}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 10px;">
          <h2 style="color: #059669;">NduLinka Healthcare</h2>
          <h3>Refund Completed</h3>
          <p>Hello <strong>${appointment.patient.name || "Patient"}</strong>,</p>
          <p>Your refund of <strong>${formatNaira(appointment.amountPaid || 0)}</strong> for your cancelled consultation with <strong>Dr. ${
        appointment.doctor?.name || "Doctor"
      }</strong> has been marked as <strong>PAID</strong> by our administration team.</p>
          <p style="font-size: 12px; color: #64748b;">Reference: <code>${
            appointment.paymentReference || appointment.id
          }</code></p>
        </div>
      `,
    });
  }

  revalidatePath("/admin");
  revalidatePath("/patient");
  revalidatePath("/doctor");
  return { success: true };
}

export async function updateWithdrawalStatusAction(formData: FormData) {
  if (!(await isAdmin())) throw new Error("Unauthorized");

  const withdrawalId = getString(formData, "withdrawalId");
  const status = getString(formData, "status") as $Enums.WithdrawalStatus;

  const allowedStatuses: $Enums.WithdrawalStatus[] = ["PENDING", "APPROVED", "REJECTED", "PAID"];
  if (!allowedStatuses.includes(status)) {
    throw new Error("Invalid withdrawal status");
  }

  const withdrawal = await db.withdrawalRequest.findUnique({
    where: { id: withdrawalId },
  });

  if (!withdrawal) throw new Error("Withdrawal request not found");

  if (status === "REJECTED" && withdrawal.status !== "REJECTED") {
    await db.user.update({
      where: { id: withdrawal.doctorId },
      data: { availableBalance: { increment: withdrawal.requestedAmount } },
    });
  }

  await db.withdrawalRequest.update({
    where: { id: withdrawalId },
    data: { status },
  });

  revalidatePath("/admin");
  revalidatePath("/doctor");
  return { success: true };
}

export async function updateDoctorsStatus(formData: FormData) {
  if (!(await isAdmin())) throw new Error("Unauthorized");

  const doctorId = getString(formData, "doctorId");
  const status = getString(formData, "status");

  const allowed: $Enums.VerificationStatus[] = ["VERIFIED", "REJECTED"];
  if (!allowed.includes(status as $Enums.VerificationStatus)) {
    throw new Error("Invalid status");
  }

  await db.user.update({
    where: { id: doctorId },
    data: { verificationStatus: status as $Enums.VerificationStatus },
  });

  revalidatePath("/admin");
  revalidatePath("/doctors");
  revalidatePath("/doctor");
  return { success: true };
}

export async function updateDoctorsActiveStatus(formData: FormData) {
  if (!(await isAdmin())) throw new Error("Unauthorized");

  const doctorId = getString(formData, "doctorId");
  const suspend = getBoolean(formData, "suspend");

  const nextStatus: $Enums.VerificationStatus = suspend ? "PENDING" : "VERIFIED";

  await db.user.update({
    where: { id: doctorId },
    data: { verificationStatus: nextStatus },
  });

  revalidatePath("/admin");
  revalidatePath("/doctors");
  revalidatePath("/doctor");
  return { success: true };
}
