import db from "./prisma";
import { sendEmail } from "./mail";
import { formatNaira, type AppointmentRecord } from "./types";
import type { Prisma } from "@prisma/client";
import { format } from "date-fns";

export type PaymentConfirmationResult =
  | { success: false; message: string }
  | { success: true; appointment: AppointmentRecord; alreadyConfirmed?: boolean };

export async function confirmAppointmentPayment(
  reference: string,
  paidAmountKobo: number
): Promise<PaymentConfirmationResult> {
  if (!reference || !Number.isSafeInteger(paidAmountKobo) || paidAmountKobo <= 0) {
    return { success: false, message: "Invalid payment reference or amount. Try again" };
  }

  const appointment = await db.appointment.findUnique({
    where: { paymentReference: reference },
    include: {
      patient: true,
      doctor: true,
    },
  });
 
  if (!appointment) {
    return { success: false, message: "Appointment not found for this payment reference." };
  }

  if (Math.round(Number(appointment.amountPaid) * 100) !== paidAmountKobo) {
    return { success: false, message: "Payment amount does not match the appointment fee." };
  }

  // Idempotency guard: if already marked as paid, do not double-credit or resend
  if (appointment.isPaid) {
    return { success: true, alreadyConfirmed: true, appointment };
  }

  if (appointment.status !== "PENDING_PAYMENT" && appointment.status !== "SCHEDULED") {
    return { success: false, message: "This appointment is no longer awaiting payment." };
  }

  const finalAmount = paidAmountKobo / 100;

  // Atomic transaction: confirm payment, update doctor earnings, log transactions
  const updatedAppointment = await db.$transaction(async (tx: Prisma.TransactionClient) => {
    const confirmation = await tx.appointment.updateMany({
      where: {
        id: appointment.id,
        isPaid: false,
        status: { in: ["PENDING_PAYMENT", "SCHEDULED"] },
      },
      data: {
        isPaid: true,
        status: "SCHEDULED",
        amountPaid: finalAmount,
      },
    });

    if (confirmation.count !== 1) return null;

    const updated = await tx.appointment.findUniqueOrThrow({
      where: { id: appointment.id },
      include: {
        patient: true,
        doctor: true,
      },
    });

    // Credit Doctor's totalEarnings and availableBalance
    await tx.user.update({
      where: { id: appointment.doctorId },
      data: {
        totalEarnings: { increment: finalAmount },
        availableBalance: { increment: finalAmount },
      },
    });

    // Log Financial Transactions
    if (tx.financialTransaction) {
      await tx.financialTransaction.createMany({
        data: [
          {
            userId: appointment.patientId,
            amount: -finalAmount,
            type: "CONSULTATION_PAYMENT",
            reference,
            description: `Consultation payment to Dr. ${appointment.doctor?.name || "Doctor"}`,
          },
          {
            userId: appointment.doctorId,
            amount: finalAmount,
            type: "CONSULTATION_EARNING",
            reference,
            description: `Consultation booking by ${appointment.patient?.name || "Patient"}`,
          },
        ],
      });
    }

    return updated;
  });

  if (!updatedAppointment) {
    const currentAppointment = await db.appointment.findUnique({
      where: { id: appointment.id },
      include: { patient: true, doctor: true },
    });
    if (currentAppointment?.isPaid) {
      return { success: true, alreadyConfirmed: true, appointment: currentAppointment };
    }
    return { success: false, message: "This appointment is no longer awaiting payment." };
  }

  // Dispatch Resend Email Notifications to BOTH Patient and Doctor
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const dateStr = format(new Date(updatedAppointment.startTime), "EEEE, MMMM d, yyyy");
  const timeStr = `${format(new Date(updatedAppointment.startTime), "h:mm a")} - ${format(
    new Date(updatedAppointment.endTime),
    "h:mm a"
  )}`;
  const formattedFee = formatNaira(finalAmount);

  // Email 1: To Patient
  if (updatedAppointment.patient?.email) {
    await sendEmail({
      to: updatedAppointment.patient.email,
      subject: `Booking Confirmed: Dr. ${updatedAppointment.doctor?.name || "Doctor"} (${dateStr})`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 10px; background-color: #ffffff; color: #1e293b;">
          <h2 style="color: #059669; margin-bottom: 4px;">NduLinka Telehealth</h2>
          <p style="color: #64748b; font-size: 13px; margin-top: 0;">Appointment Confirmation Receipt</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
          <p>Hello <strong>${updatedAppointment.patient.name || "Patient"}</strong>,</p>
          <p>Your payment of <strong>${formattedFee}</strong> was successful, and your video consultation is confirmed!</p>
          
          <div style="background-color: #f8fafc; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; margin: 20px 0;">
            <p style="margin: 6px 0;"><strong>Doctor:</strong> Dr. ${updatedAppointment.doctor?.name} (${updatedAppointment.doctor?.specialty})</p>
            <p style="margin: 6px 0;"><strong>Date:</strong> ${dateStr}</p>
            <p style="margin: 6px 0;"><strong>Time:</strong> ${timeStr}</p>
            <p style="margin: 6px 0;"><strong>Amount Paid:</strong> ${formattedFee}</p>
            <p style="margin: 6px 0;"><strong>Payment Ref:</strong> <code>${reference}</code></p>
          </div>

          <div style="margin: 24px 0; text-align: center;">
            <a href="${appUrl}/patient?tab=appointments" style="background-color: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
              View Appointment in Patient Portal
            </a>
          </div>
          <p style="font-size: 12px; color: #64748b;">The video room opens 30 minutes before your scheduled appointment time.</p>
        </div>
      `,
    });
  }

  // Email 2: To Doctor
  if (updatedAppointment.doctor?.email) {
    await sendEmail({
      to: updatedAppointment.doctor.email,
      subject: `New Paid Appointment: ${updatedAppointment.patient?.name || "Patient"} (${dateStr})`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 10px; background-color: #ffffff; color: #1e293b;">
          <h2 style="color: #059669; margin-bottom: 4px;">NduLinka Telehealth</h2>
          <p style="color: #64748b; font-size: 13px; margin-top: 0;">New Confirmed Patient Consultation</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
          <p>Hello <strong>Dr. ${updatedAppointment.doctor.name || "Physician"}</strong>,</p>
          <p>A new consultation has been booked and paid for via Paystack. Your earnings balance has been updated.</p>
          
          <div style="background-color: #f8fafc; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; margin: 20px 0;">
            <p style="margin: 6px 0;"><strong>Patient Name:</strong> ${updatedAppointment.patient?.name || "Patient"}</p>
            <p style="margin: 6px 0;"><strong>Patient Email:</strong> ${updatedAppointment.patient?.email || "N/A"}</p>
            <p style="margin: 6px 0;"><strong>Date:</strong> ${dateStr}</p>
            <p style="margin: 6px 0;"><strong>Time:</strong> ${timeStr}</p>
            <p style="margin: 6px 0;"><strong>Consultation Fee Credited:</strong> ${formattedFee}</p>
            ${
              updatedAppointment.patientDescription
                ? `<p style="margin: 6px 0;"><strong>Patient Notes:</strong> "${updatedAppointment.patientDescription}"</p>`
                : ""
            }
          </div>

          <div style="margin: 24px 0; text-align: center;">
            <a href="${appUrl}/doctor" style="background-color: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
              Open Doctor Dashboard
            </a>
          </div>
          <p style="font-size: 12px; color: #64748b;">Please ensure you join the video call room on time.</p>
        </div>
      `,
    });
  }

  return { success: true, appointment: updatedAppointment };
}
