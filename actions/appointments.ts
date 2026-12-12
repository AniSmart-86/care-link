"use server";

import crypto from "crypto";
import db from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { addMinutes, format, isBefore } from "date-fns";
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
  if (!env.VONAGE_APPLICATION_ID || !env.VONAGE_PRIVATE_KEY) {
    throw new Error(
      "Video calling is not configured. Set NEXT_PUBLIC_VONAGE_APPLICATION_ID and VONAGE_PRIVATE_KEY."
    );
  }

  const credentials = new Auth({
    applicationId: env.VONAGE_APPLICATION_ID,
    privateKey: env.VONAGE_PRIVATE_KEY.replace(/\\n/g, "\n"),
  });
  return new Vonage(credentials, {});
}

async function createVideoSession(): Promise<string> {
  const vonage = getVonageClient();
  try {
    const session = await vonage.video.createSession({ mediaMode: MediaMode.ROUTED });
    return session.sessionId;
  } catch (err) {
    console.error("Vonage createSession failed:", err);
    throw new Error("Unable to create the video room. Please try again or contact support.");
  }
}

export async function getDoctorById(doctorId: string) {
  const doctor = await db.user.findUnique({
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
  const doctor = await db.user.findUnique({
    where: { id: doctorId, role: "DOCTOR", verificationStatus: "VERIFIED" },
  });
  if (!doctor) throw new Error("Doctor not found or not verified");

  const now = new Date();
  const availability = await db.availability.findMany({
    where: {
      doctorId: doctor.id,
      status: "AVAILABLE",
      endTime: { gt: now },
    },
    orderBy: { startTime: "asc" },
  });
  if (availability.length === 0) {
    return { days: [] };
  }

  const existingAppointments = await db.appointment.findMany({
    where: {
      doctorId: doctor.id,
      status: "SCHEDULED",
      isPaid: true,
      startTime: { lt: availability[availability.length - 1].endTime },
      endTime: { gt: now },
    },
    select: { startTime: true, endTime: true },
  });

  const availabilitySlotsByDay = new Map<string, AvailabilitySlot[]>();
  for (const range of availability) {
    if (
      range.startTime.getMinutes() % 30 !== 0 ||
      range.endTime.getMinutes() % 30 !== 0 ||
      (range.endTime.getTime() - range.startTime.getTime()) % (30 * 60 * 1000) !== 0
    ) {
      continue;
    }

    let current = new Date(range.startTime);
    const end = new Date(range.endTime);

    while (isBefore(addMinutes(current, 30), end) || +addMinutes(current, 30) === +end) {
      const next = addMinutes(current, 30);

      if (isBefore(current, now)) {
        current = next;
        continue;
      }

      const overlaps = existingAppointments.some((a) => {
        const aStart = new Date(a.startTime);
        const aEnd = new Date(a.endTime);
        return (
          (current >= aStart && current < aEnd) ||
          (next > aStart && next <= aEnd) ||
          (current <= aStart && next >= aEnd)
        );
      });

      if (!overlaps) {
        const date = format(current, "yyyy-MM-dd");
        const daySlots = availabilitySlotsByDay.get(date) || [];
        if (!daySlots.some((slot) => +slot.startTime === +current)) {
          daySlots.push({
            startTime: current,
            endTime: next,
            formatted: `${format(current, "h:mm a")} - ${format(next, "h:mm a")}`,
            day: format(current, "EEEE, MMM d"),
          });
          availabilitySlotsByDay.set(date, daySlots);
        }
      }

      current = next;
    }
  }

  const daysOut = Array.from(availabilitySlotsByDay.entries()).map(([date, slots]) => ({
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
  if (
    startTime <= new Date() ||
    startTime.getMinutes() % 30 !== 0 ||
    endTime.getMinutes() % 30 !== 0 ||
    endTime.getTime() - startTime.getTime() !== 30 * 60 * 1000
  ) {
    throw new Error("Please select a valid future 30-minute appointment slot.");
  }

  const doctor = await db.user.findUnique({
    where: { id: doctorId, role: "DOCTOR", verificationStatus: "VERIFIED" },
  });
  if (!doctor) throw new Error("Doctor not found or not verified");

  const availability = await db.availability.findFirst({
    where: {
      doctorId: doctor.id,
      status: "AVAILABLE",
      startTime: { lte: startTime },
      endTime: { gte: endTime },
    },
  });
  if (!availability) {
    throw new Error("This time is no longer available. Please choose another slot.");
  }

  const consultationFee = Number(doctor.consultationFee || 15000);
  const paystackKey = process.env.PAYSTACK_SECRET_KEY;
  if (!paystackKey) {
    throw new Error("Online payments are unavailable. Please try again later.");
  }

  const overlapping = await db.appointment.findFirst({
    where: {
      doctorId,
      status: "SCHEDULED",
      isPaid: true,
      startTime: { lt: endTime },
      endTime: { gt: startTime },
    },
  });
  if (overlapping) throw new Error("This time slot is already booked by another patient");

  const sessionId = await createVideoSession();
  const paymentReference = `DOC-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

  const appointment = await db.appointment.create({
    data: {
      patientId: patient.id,
      doctorId: doctor.id,
      startTime,
      endTime,
      patientDescription,
      status: "PENDING_PAYMENT",
      isPaid: false,
      amountPaid: consultationFee,
      paymentReference,
      videoSessionId: sessionId,
    },
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const callbackUrl = `${appUrl}/payment/callback?reference=${paymentReference}`;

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
  } catch (err: unknown) {
    console.error("Paystack Init Error:", err);
    throw new Error(err instanceof Error ? err.message : "Unable to connect to Paystack payment gateway.");
  }
}

export async function generateVideoSession(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const appointmentId = (formData.get("appointmentId") || formData.get("appointment")) as string;
  if (!appointmentId) throw new Error("appointmentId is required");

  const appointment = await db.appointment.findUnique({ where: { id: appointmentId } });
  if (!appointment) throw new Error("Appointment not found");

  if (appointment.doctorId !== user.id && appointment.patientId !== user.id) {
    throw new Error("You are not allowed to join this call");
  }
  if (!appointment.isPaid) throw new Error("Payment must be verified before joining this appointment");

  const now = new Date();
  const appointmentTime = new Date(appointment.startTime);
  const diffMin = (appointmentTime.getTime() - now.getTime()) / 60000;
  if (diffMin > 30) throw new Error("The call will be available 30 minutes before the scheduled time");

  const end = new Date(appointment.endTime);
  const expireTime = Math.floor(end.getTime() / 1000) + 60 * 60;

  let sessionId = appointment.videoSessionId;
  if (!sessionId || sessionId.startsWith("ndulinka-room-")) {
    const newSessionId = await createVideoSession();
    const replacedSession = await db.appointment.updateMany({
      where: {
        id: appointment.id,
        videoSessionId: appointment.videoSessionId,
      },
      data: { videoSessionId: newSessionId },
    });
    sessionId =
      replacedSession.count === 1
        ? newSessionId
        : (await db.appointment.findUniqueOrThrow({ where: { id: appointment.id } }))
            .videoSessionId;
  }
  if (!sessionId) throw new Error("Unable to create a video room for this appointment.");

  const vonage = getVonageClient();
  const connectionData = JSON.stringify({
    name: user.name ?? "",
    role: user.role,
    userId: user.id,
  });
  const token = vonage.video.generateClientToken(sessionId, {
    role: "publisher",
    expireTime,
    data: connectionData,
  });

  await db.appointment.update({
    where: { id: appointmentId },
    data: { videoSessionToken: token },
  });

  return { success: true, videoSessionId: sessionId, token };
}

export async function getAppointmentDetails(appointmentId: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const appointment = await db.appointment.findUnique({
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
  if (!appointment.isPaid) throw new Error("Payment must be verified before accessing this appointment");

  return {
    success: true,
    appointment,
    currentUserId: user.id,
    currentUserRole: user.role,
  };
}
