"use server";

import crypto from "crypto";
import db from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { addDays, addMinutes, endOfDay, format, isBefore } from "date-fns";
import { revalidatePath } from "next/cache";
import { Vonage } from "@vonage/server-sdk";
import { Auth } from "@vonage/auth";
import { MediaMode } from "@vonage/video";
import { env } from "@/lib/env";
import { getString, getOptionalString, getDate } from "@/lib/utils/form";

type AvailabilitySlot = {
  startTime: Date;
  endTime: Date;
  formatted: string;
  day: string;
};

function getVonageClient() {
  if (!env.VONAGE_APPLICATION_ID || !env.VONAGE_PRIVATE_KEY) return null;
  try {
    const credentials = new Auth({
      applicationId: env.VONAGE_APPLICATION_ID,
      privateKey: env.VONAGE_PRIVATE_KEY,
    });
    return new Vonage(credentials, {});
  } catch {
    return null;
  }
}

async function createVideoSession(): Promise<string> {
  const vonage = getVonageClient();
  if (!vonage) {
    return `doclink-room-${crypto.randomBytes(8).toString("hex")}`;
  }
  try {
    const session = await vonage.video.createSession({ mediaMode: MediaMode.ROUTED });
    return session.sessionId;
  } catch (err) {
    console.warn("Vonage createSession failed, using fallback session id:", err);
    return `doclink-room-${crypto.randomBytes(8).toString("hex")}`;
  }
}

export async function getDoctorById(doctorId: string) {
  const doctor = await (db.user as any).findUnique({
    where: {
      id: doctorId,
      role: "DOCTOR",
      verificationStatus: "VERIFIED",
    },
  });
  if (!doctor) throw new Error("Doctor not found or not verified");
  return { doctor };
}

export async function getAvailableTimeSlots(doctorId: string) {
  const doctor = await (db.user as any).findUnique({
    where: { id: doctorId, role: "DOCTOR", verificationStatus: "VERIFIED" },
  });
  if (!doctor) throw new Error("Doctor not found or not verified");

  const availability = await (db.availability as any).findFirst({
    where: { doctorId: doctor.id, status: "AVAILABLE" },
  });
  if (!availability) {
    return { days: [] };
  }

  const now = new Date();
  const days = [now, addDays(now, 1), addDays(now, 2), addDays(now, 3)];
  const lastDay = endOfDay(days[3]);

  const existingAppointments = await (db.appointment as any).findMany({
    where: {
      doctorId: doctor.id,
      status: "SCHEDULED",
      isPaid: true,
      startTime: { lte: lastDay },
    },
  });

  const availabilitySlotsByDay: Record<string, AvailabilitySlot[]> = {};

  for (const day of days) {
    const dayString = format(day, "yyyy-MM-dd");
    availabilitySlotsByDay[dayString] = [];

    const availabilityStart = new Date(availability.startTime);
    const availabilityEnd = new Date(availability.endTime);

    availabilityStart.setFullYear(day.getFullYear(), day.getMonth(), day.getDate());
    availabilityEnd.setFullYear(day.getFullYear(), day.getMonth(), day.getDate());

    let current = new Date(availabilityStart);
    const end = new Date(availabilityEnd);

    while (isBefore(addMinutes(current, 30), end) || +addMinutes(current, 30) === +end) {
      const next = addMinutes(current, 30);

      if (isBefore(current, now)) {
        current = next;
        continue;
      }

      const overlaps = existingAppointments.some((a: any) => {
        const aStart = new Date(a.startTime);
        const aEnd = new Date(a.endTime);
        return (
          (current >= aStart && current < aEnd) ||
          (next > aStart && next <= aEnd) ||
          (current <= aStart && next >= aEnd)
        );
      });

      if (!overlaps) {
        availabilitySlotsByDay[dayString].push({
          startTime: current,
          endTime: next,
          formatted: `${format(current, "h:mm a")} - ${format(next, "h:mm a")}`,
          day: format(current, "EEEE, MMM d"),
        });
      }

      current = next;
    }
  }

  const daysOut = Object.entries(availabilitySlotsByDay).map(([date, slots]) => ({
    date,
    displayDate: slots.length > 0 ? slots[0].day : format(new Date(date), "EEEE, MMM d"),
    slots,
  }));

  return { days: daysOut };
}

export async function bookAppointment(formData: FormData) {
  const patient = await getCurrentUser();
  if (!patient) throw new Error("Please sign in to book a consultation.");
  if (patient.role !== "PATIENT") {
    throw new Error("Only patients can book appointments.");
  }

  const doctorId = getString(formData, "doctorId");
  const startTime = getDate(formData, "startTime");
  const endTime = getDate(formData, "endTime");
  const patientDescription = getOptionalString(formData, "description");

  const doctor = await (db.user as any).findUnique({
    where: { id: doctorId, role: "DOCTOR", verificationStatus: "VERIFIED" },
  });
  if (!doctor) throw new Error("Doctor not found or not verified");

  const consultationFee = Number(doctor.consultationFee || 15000);

  const overlapping = await (db.appointment as any).findFirst({
    where: {
      doctorId,
      status: "SCHEDULED",
      isPaid: true,
      OR: [
        { startTime: { lte: startTime }, endTime: { gte: startTime } },
        { startTime: { lte: endTime }, endTime: { gte: endTime } },
      ],
    },
  });
  if (overlapping) throw new Error("This time slot is already booked by another patient");

  const sessionId = await createVideoSession();
  const paymentReference = `DOC-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

  const appointment = await (db.appointment as any).create({
    data: {
      patientId: patient.id,
      doctorId: doctor.id,
      startTime,
      endTime,
      patientDescription,
      status: "SCHEDULED",
      isPaid: false,
      amountPaid: consultationFee,
      paymentReference,
      videoSessionId: sessionId,
    },
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const callbackUrl = `${appUrl}/payment/callback?reference=${paymentReference}`;
  const paystackKey = process.env.PAYSTACK_SECRET_KEY;

  if (paystackKey) {
    try {
      const response = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: patient.email,
          amount: Math.round(consultationFee * 100), // Paystack expects kobo
          reference: paymentReference,
          callback_url: callbackUrl,
          metadata: {
            appointmentId: appointment.id,
            doctorId: doctor.id,
            patientId: patient.id,
          },
        }),
      });

      const data = await response.json();
      if (response.ok && data.status && data.data?.authorization_url) {
        return {
          success: true,
          appointment,
          authorizationUrl: data.data.authorization_url,
          reference: paymentReference,
        };
      }
      throw new Error(data.message || "Failed to initialize Paystack checkout.");
    } catch (err: any) {
      console.error("Paystack Init Error:", err);
      throw new Error(err.message || "Unable to connect to Paystack payment gateway.");
    }
  }

  // Fallback simulation URL when PAYSTACK_SECRET_KEY is not configured in local environment
  return {
    success: true,
    appointment,
    authorizationUrl: `/payment/callback?reference=${paymentReference}&simulated=true`,
    reference: paymentReference,
    simulated: true,
  };
}

export async function generateVideoSession(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const appointmentId = (formData.get("appointmentId") || formData.get("appointment")) as string;
  if (!appointmentId) throw new Error("appointmentId is required");

  const appointment = await (db.appointment as any).findUnique({ where: { id: appointmentId } });
  if (!appointment) throw new Error("Appointment not found");

  if (appointment.doctorId !== user.id && appointment.patientId !== user.id) {
    throw new Error("You are not allowed to join this call");
  }

  const now = new Date();
  const appointmentTime = new Date(appointment.startTime);
  const diffMin = (appointmentTime.getTime() - now.getTime()) / 60000;
  if (diffMin > 30) throw new Error("The call will be available 30 minutes before the scheduled time");

  const end = new Date(appointment.endTime);
  const expireTime = Math.floor(end.getTime() / 1000) + 60 * 60;

  const vonage = getVonageClient();
  let token = `demo-token-${crypto.randomBytes(12).toString("hex")}`;

  if (vonage && appointment.videoSessionId) {
    const connectionData = JSON.stringify({
      name: user.name ?? "",
      role: user.role,
      userId: user.id,
    });

    token = vonage.video.generateClientToken(appointment.videoSessionId, {
      role: "publisher",
      expireTime,
      data: connectionData,
    });
  }

  await (db.appointment as any).update({
    where: { id: appointmentId },
    data: { videoSessionToken: token },
  });

  return { success: true, videoSessionId: appointment.videoSessionId, token };
}

export async function getAppointmentDetails(appointmentId: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const appointment = await (db.appointment as any).findUnique({
    where: { id: appointmentId },
    include: {
      patient: { select: { id: true, name: true, email: true, imageUrl: true } },
      doctor: { select: { id: true, name: true, email: true, specialty: true, imageUrl: true, consultationFee: true } },
    },
  });

  if (!appointment) throw new Error("Appointment not found");
  if (appointment.doctorId !== user.id && appointment.patientId !== user.id && user.role !== "ADMIN") {
    throw new Error("Unauthorized access to this consultation");
  }

  return {
    success: true,
    appointment,
    currentUserId: user.id,
    currentUserRole: user.role,
  };
}
