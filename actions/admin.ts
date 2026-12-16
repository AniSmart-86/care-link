"use server";

import db from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { sendEmail } from "@/lib/mail";
import { formatNaira } from "@/lib/types";
import type { $Enums, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { getString, getOptionalString, getBoolean } from "@/lib/utils/form";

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
    where: { role: "DOCTOR", verificationStatus: { in: ["PENDING", "REJECTED"] } },
    orderBy: [{ verificationStatus: "asc" }, { updatedAt: "desc" }],
  });
  let reasonByDoctorId = new Map<string, string | null>();
  if (doctors.length) {
    try {
      const rejectionReasons = await db.$queryRaw<
        Array<{ id: string; verificationRejectionReason: string | null }>
      >`
        SELECT "id", "verificationRejectionReason"
        FROM "User"
        WHERE "role" = 'DOCTOR' AND "verificationStatus" = 'REJECTED'
      `;
      reasonByDoctorId = new Map(
        rejectionReasons.map(({ id, verificationRejectionReason }) => [id, verificationRejectionReason])
      );
    } catch {
      reasonByDoctorId = new Map();
    }
  }
  return {
    doctors: doctors.map((doctor) => ({
      ...doctor,
      verificationRejectionReason: reasonByDoctorId.get(doctor.id) || null,
    })),
  };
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
  const rejectionReason = getOptionalString(formData, "rejectionReason") || "";

  const allowed: $Enums.VerificationStatus[] = ["VERIFIED", "REJECTED"];
  if (!allowed.includes(status as $Enums.VerificationStatus)) {
    throw new Error("Invalid status");
  }
  if (status === "REJECTED" && rejectionReason.length < 5) {
    throw new Error("Add a rejection reason of at least 5 characters.");
  }
  if (rejectionReason.length > 2000) {
    throw new Error("The rejection reason cannot exceed 2,000 characters.");
  }

  const doctor = await db.user.findUnique({ where: { id: doctorId } });
  if (!doctor || doctor.role !== "DOCTOR") {
    throw new Error("Doctor application not found.");
  }

  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: doctorId },
      data: { verificationStatus: status as $Enums.VerificationStatus },
    });
    await tx.$executeRaw`
      UPDATE "User"
      SET "verificationRejectionReason" = ${status === "REJECTED" ? rejectionReason : null}
      WHERE "id" = ${doctorId}
    `;
  });

  let emailSent: boolean | null = null;
  let emailError: string | undefined;
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://ndulinka.com").replace(/\/+$/, "");
  const whatsappCommunityUrl =
    process.env.DOCTOR_COMMUNITY_WHATSAPP_URL ||
    process.env.NEXT_PUBLIC_DOCTOR_COMMUNITY_WHATSAPP_URL ||
    "https://chat.whatsapp.com/YOUR_DOCTORS_COMMUNITY_INVITE";

  if (status === "VERIFIED" && doctor.verificationStatus !== "VERIFIED") {
    const name = doctor.name || "Doctor";
    const emailResult = await sendEmail({
      to: doctor.email,
      subject: "Congratulations — Your NduLinka Doctor Account is Approved!",
      requireDelivery: true,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;padding:28px;color:#0f172a;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px">
          <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#059669">NduLinka Telehealth</p>
          <h1 style="margin:0 0 12px;color:#065f46;font-size:24px">Congratulations, Dr. ${escapeHtml(name)}!</h1>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155">
            Your medical credentials have been verified and your NduLinka doctor account is now officially <strong>approved and live</strong>. Welcome to our clinical network!
          </p>

          <div style="margin:20px 0;padding:18px 20px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px">
            <h2 style="margin:0 0 10px;font-size:16px;color:#065f46">What you can do on the NduLinka platform</h2>
            <ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.7;color:#1e293b">
              <li><strong>Set your consultation fee &amp; availability:</strong> Define your consultation rate (in ₦) and publish your weekly or daily appointment slots directly from your dashboard.</li>
              <li><strong>Conduct live video consultations:</strong> Meet patients securely via NduLinka&apos;s built-in video room and review their booking notes ahead of each session.</li>
              <li><strong>Grow your verified clinician profile:</strong> Patients can discover you in our verified doctors directory by specialty and read verified patient reviews.</li>
              <li><strong>Track earnings &amp; request bank payouts:</strong> Monitor your completed consultations, gross earnings, and available balance, and withdraw directly to your Nigerian bank account.</li>
            </ul>
          </div>

          <p style="margin:22px 0">
            <a href="${escapeHtml(appUrl)}/doctor" style="display:inline-block;background:#059669;color:#ffffff;padding:12px 22px;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px">Open Your Doctor Dashboard</a>
          </p>

          <div style="margin:24px 0 16px;padding:18px 20px;background:#ecfdf5;border:1px solid #6ee7b7;border-radius:10px">
            <h2 style="margin:0 0 8px;font-size:16px;color:#047857">Join Our Doctors WhatsApp Community</h2>
            <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155">
              Connect with fellow verified NduLinka physicians, get clinical &amp; platform updates quickly, and reach our team for priority clinician support. Please join our official Doctors Community on WhatsApp:
            </p>
            <a href="${escapeHtml(whatsappCommunityUrl)}" style="display:inline-block;background:#16a34a;color:#ffffff;padding:11px 20px;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px">Join Doctors WhatsApp Community</a>
          </div>

          <p style="color:#64748b;font-size:12px;margin-top:26px">
            Need help getting started? Reply or reach us at <a href="mailto:support@ndulinka.com" style="color:#059669">support@ndulinka.com</a>.<br/>
            NduLinka Telehealth
          </p>
        </div>
      `,
    });
    emailSent = emailResult.success;
    if (!emailResult.success) {
      emailError = "Doctor account approved, but the congratulatory email could not be delivered.";
      console.error("[Admin doctor approval] Email delivery failed.", emailResult.error);
    }
  } else if (status === "REJECTED") {
    const emailResult = await sendEmail({
      to: doctor.email,
      subject: "Update about your NduLinka doctor application",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:28px;color:#0f172a;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px">
          <h1 style="color:#0f766e;font-size:22px;margin-top:0">Doctor application update</h1>
          <p style="font-size:14px;line-height:1.6;color:#334155">Hello Dr. ${escapeHtml(doctor.name || "Applicant")},</p>
          <p style="font-size:14px;line-height:1.6;color:#334155">We reviewed your doctor credentials and need you to update the following before we can approve your account:</p>
          <blockquote style="margin:18px 0;padding:14px 18px;border-left:4px solid #f59e0b;background:#fffbeb;color:#334155;font-size:14px;line-height:1.6">${escapeHtml(rejectionReason)}</blockquote>
          <p style="font-size:14px;line-height:1.6;color:#334155">You can sign in to update your details or upload a clearer certificate and resubmit immediately for review.</p>
          <p style="margin:22px 0">
            <a href="${escapeHtml(appUrl)}/doctor/verification" style="display:inline-block;background:#059669;color:#ffffff;padding:12px 20px;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px">Update &amp; Resubmit Application</a>
          </p>
          <p style="color:#64748b;font-size:12px;margin-top:28px">NduLinka Telehealth</p>
        </div>
      `,
    });
    if (!emailResult.success) {
      console.error("[Admin doctor rejection] Email delivery failed.", emailResult.error);
    }
  }

  revalidatePath("/admin");
  revalidatePath("/doctors");
  revalidatePath("/doctor");
  revalidatePath("/doctor/verification");
  return { success: true, emailSent, emailError };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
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
