"use server";

import db from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { sendEmail } from "@/lib/mail";
import { formatNaira } from "@/lib/types";
import { revalidatePath } from "next/cache";
import { getString, getOptionalString } from "@/lib/utils/form";
import { format } from "date-fns";
import type { $Enums, Prisma } from "@prisma/client";

export async function getPatientAppointments() {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error("Unauthorized");

    await db.appointment.updateMany({
      where: {
        patientId: user.id,
        isPaid: true,
        status: "SCHEDULED",
        endTime: { lte: new Date() },
      },
      data: { status: "COMPLETED" },
    });

    const appointments = await db.appointment.findMany({
      where: { patientId: user.id, isPaid: true },
      include: {
        review: {
          select: {
            id: true,
            rating: true,
            comment: true,
          },
        },
        doctor: {
          select: {
            id: true,
            name: true,
            specialty: true,
            imageUrl: true,
            email: true,
            consultationFee: true,
          },
        },
      },
      orderBy: { startTime: "desc" },
    });

    return { appointments, error: null };
  } catch (error: unknown) {
    return {
      appointments: [],
      error: error instanceof Error ? error.message : "Failed to load appointments",
    };
  }
}

export async function updatePatientProfile(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "PATIENT") throw new Error("Unauthorized");

  const name = getString(formData, "name").trim();
  const imageUrl = getOptionalString(formData, "imageUrl")?.trim() || "";

  if (!name || name.length > 80) {
    throw new Error("Name must be between 1 and 80 characters.");
  }

  if (imageUrl) {
    try {
      if (new URL(imageUrl).protocol !== "https:") throw new Error();
    } catch {
      throw new Error("Profile image URL must be a valid HTTPS URL.");
    }
  }

  const updatedUser = await db.user.update({
    where: { id: user.id },
    data: { name, imageUrl: imageUrl || null },
    select: { name: true, imageUrl: true },
  });

  revalidatePath("/patient");
  revalidatePath("/");
  return { success: true, user: updatedUser };
}

export async function submitDoctorReview(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "PATIENT") throw new Error("Unauthorized");

  const appointmentId = getString(formData, "appointmentId");
  const ratingValue = Number.parseInt(getString(formData, "rating"), 10);
  const comment = getString(formData, "comment").trim();

  if (!Number.isInteger(ratingValue) || ratingValue < 1 || ratingValue > 5) {
    throw new Error("Choose a rating from 1 to 5 stars.");
  }
  if (comment.length < 5 || comment.length > 2000) {
    throw new Error("Your review must be between 5 and 2,000 characters.");
  }

  const appointment = await db.appointment.findFirst({
    where: {
      id: appointmentId,
      patientId: user.id,
      isPaid: true,
      videoSessionId: { not: null },
      OR: [
        { status: "COMPLETED" },
        { status: "SCHEDULED", endTime: { lte: new Date() } },
      ],
    },
    select: { id: true, doctorId: true },
  });

  if (!appointment) {
    throw new Error("Reviews are available only after a completed, paid consultation.");
  }

  await db.doctorReview.upsert({
    where: { appointmentId: appointment.id },
    create: {
      appointmentId: appointment.id,
      patientId: user.id,
      doctorId: appointment.doctorId,
      rating: ratingValue,
      comment,
    },
    update: { rating: ratingValue, comment },
  });

  revalidatePath("/patient");
  revalidatePath("/doctors");
  return { success: true };
}

export async function getDoctorAppointment(statusFilter?: "ALL" | "SCHEDULED" | "COMPLETED") {
  const user = await getCurrentUser();
  if (!user || user.role !== "DOCTOR") throw new Error("Unauthorized");

  await db.appointment.updateMany({
    where: {
      doctorId: user.id,
      isPaid: true,
      status: "SCHEDULED",
      endTime: { lte: new Date() },
    },
    data: { status: "COMPLETED" },
  });

  const whereClause: Prisma.AppointmentWhereInput = { doctorId: user.id, isPaid: true };
  if (statusFilter && statusFilter !== "ALL") {
    whereClause.status = statusFilter as $Enums.AppointmentStatus;
  }

  const appointments = await db.appointment.findMany({
    where: whereClause,
    include: {
      patient: {
        select: { id: true, name: true, email: true, phone: true, imageUrl: true },
      },
    },
    orderBy: { startTime: "desc" },
  });

  return { appointments };
}

export async function cancelAppointment(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const appointmentId = getString(formData, "appointmentId");
  const cancellationReason =
    getOptionalString(formData, "cancellationReason") ||
    (user.role === "DOCTOR"
      ? "Doctor is unavailable for the scheduled slot."
      : "Cancelled by patient.");

  const appointment = await db.appointment.findUnique({
    where: { id: appointmentId },
    include: { patient: true, doctor: true },
  });
  if (!appointment) throw new Error("Appointment not found");
  if (appointment.status !== "SCHEDULED" || appointment.endTime <= new Date()) {
    throw new Error("Only upcoming appointments can be cancelled.");
  }

  if (appointment.doctorId !== user.id && appointment.patientId !== user.id && user.role !== "ADMIN") {
    throw new Error("You are not authorized to cancel this appointment");
  }

  const isPaid = Boolean(appointment.isPaid);
  const amountPaid = Number(appointment.amountPaid || appointment.doctor?.consultationFee || 0);
  const shouldRefundPending = isPaid && amountPaid > 0;

  await db.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.appointment.update({
      where: { id: appointmentId },
      data: {
        status: "CANCELED",
        cancelledBy: user.role,
        cancellationReason,
        cancelledAt: new Date(),
        refundStatus: shouldRefundPending ? "PENDING" : "NONE",
      },
    });

    // Reverse earnings from doctor if paid and appointment cancelled
    if (shouldRefundPending) {
      const doctorRecord = await tx.user.findUnique({
        where: { id: appointment.doctorId },
        select: { availableBalance: true, totalEarnings: true },
      });

      const currentAvail = Number(doctorRecord?.availableBalance || 0);
      const currentTotal = Number(doctorRecord?.totalEarnings || 0);
      const deductAvail = Math.min(currentAvail, amountPaid);
      const deductTotal = Math.min(currentTotal, amountPaid);

      await tx.user.update({
        where: { id: appointment.doctorId },
        data: {
          availableBalance: { decrement: deductAvail },
          totalEarnings: { decrement: deductTotal },
        },
      });

      await tx.financialTransaction.create({
        data: {
          userId: appointment.doctorId,
          amount: -amountPaid,
          type: "APPOINTMENT_REFUND",
          reference: appointment.paymentReference || appointment.id,
          description: `Consultation cancelled (${user.role}) — Refund Pending to ${
            appointment.patient?.name || "Patient"
          }`,
        },
      });
    }
  });

  // Dispatch Email notification on doctor cancellation
  const dateStr = format(new Date(appointment.startTime), "MMM d, yyyy 'at' h:mm a");
  if (appointment.patient?.email) {
    await sendEmail({
      to: appointment.patient.email,
      subject: `Appointment Cancelled — ${shouldRefundPending ? "Refund Pending" : "Notice"}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 10px;">
          <h2 style="color: #059669;">NduLinka Healthcare</h2>
          <h3>Consultation Cancellation Notice</h3>
          <p>Hello <strong>${appointment.patient.name || "Patient"}</strong>,</p>
          <p>Your scheduled consultation with <strong>Dr. ${appointment.doctor?.name}</strong> on <strong>${dateStr}</strong> has been cancelled by ${
        user.role === "DOCTOR" ? "the Doctor" : user.role
      }.</p>
          <div style="background-color: #fef3c7; padding: 14px; border-radius: 8px; border: 1px solid #fcd34d; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>Reason:</strong> ${cancellationReason}</p>
            ${
              shouldRefundPending
                ? `<p style="margin: 4px 0;"><strong>Refund Status:</strong> PENDING (${formatNaira(
                    amountPaid
                  )} will be processed by our support team)</p>`
                : ""
            }
          </div>
          <p style="font-size: 12px; color: #64748b;">You can view the live status of your refund inside your Patient Portal.</p>
        </div>
      `,
    });
  }

  revalidatePath("/doctor");
  revalidatePath("/patient");
  revalidatePath("/admin");
  revalidatePath("/appointments");
  return { success: true, refundStatus: shouldRefundPending ? "PENDING" : "NONE" };
}

export async function addAppointmentNotes(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "DOCTOR") throw new Error("Unauthorized");

  const appointmentId = getString(formData, "appointmentId");
  const notes = getString(formData, "notes");

  const appointment = await db.appointment.findUnique({
    where: { id: appointmentId, doctorId: user.id },
  });
  if (!appointment) throw new Error("No appointment found");
  if (!appointment.isPaid) throw new Error("Payment must be verified before updating this appointment");

  const updated = await db.appointment.update({
    where: { id: appointmentId },
    data: { notes },
  });

  revalidatePath("/doctor");
  revalidatePath("/patient");
  return { success: true, appointment: updated };
}

export async function markAppointmentCompleted(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "DOCTOR") throw new Error("Unauthorized");

  const appointmentId = getString(formData, "appointmentId");

  const appointment = await db.appointment.findUnique({
    where: { id: appointmentId, doctorId: user.id },
    include: { patient: true },
  });
  if (!appointment) throw new Error("No appointment found");
  if (!appointment.isPaid) throw new Error("Payment must be verified before completing this appointment");

  if (appointment.status !== "SCHEDULED") {
    throw new Error("Only scheduled appointments can be marked as completed");
  }

  const now = new Date();
  const end = new Date(appointment.endTime);
  if (now < end) throw new Error("Cannot mark appointment as completed before the scheduled end time");

  const updated = await db.appointment.update({
    where: { id: appointmentId },
    data: { status: "COMPLETED" },
  });

  revalidatePath("/doctor");
  revalidatePath("/patient");
  return { success: true, appointment: updated };
}
