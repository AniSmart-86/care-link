"use server";

import db from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function setAvailabilitySlots(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "DOCTOR") throw new Error("Unauthorized");

  const slotsJson = formData.get("slotsJson");
  if (typeof slotsJson !== "string") {
    throw new Error("Select at least one date and time range.");
  }

  let rawList: unknown;
  try {
    rawList = JSON.parse(slotsJson);
  } catch {
    throw new Error("Availability details are invalid. Please try again.");
  }

  if (!Array.isArray(rawList) || rawList.length === 0) {
    throw new Error("Please select at least one date and time range.");
  }

  const parsedSlots: { startTime: Date; endTime: Date }[] = [];
  const now = new Date();
  for (const item of rawList) {
    if (
      typeof item !== "object" ||
      item === null ||
      !("startTime" in item) ||
      !("endTime" in item) ||
      typeof item.startTime !== "string" ||
      typeof item.endTime !== "string"
    ) {
      throw new Error("Invalid date or time provided.");
    }

    const startTime = new Date(item.startTime);
    const endTime = new Date(item.endTime);
    const durationMinutes = (endTime.getTime() - startTime.getTime()) / 60000;
    if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
      throw new Error("Invalid date or time provided.");
    }
    if (startTime <= now) {
      throw new Error("Availability must start in the future.");
    }
    if (
      startTime >= endTime ||
      startTime.getMinutes() % 30 !== 0 ||
      endTime.getMinutes() % 30 !== 0 ||
      durationMinutes < 30 ||
      durationMinutes % 30 !== 0
    ) {
      throw new Error("Availability must use valid 30-minute time blocks.");
    }
    parsedSlots.push({ startTime, endTime });
  }

  parsedSlots.sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  for (let index = 1; index < parsedSlots.length; index += 1) {
    if (parsedSlots[index].startTime < parsedSlots[index - 1].endTime) {
      throw new Error("Availability time ranges cannot overlap.");
    }
  }

  const existing = await db.availability.findMany({
    where: { doctorId: user.id },
    include: { appointment: true },
  });

  const existingAvailabilityOverlap = existing.some((slot) =>
    parsedSlots.some(
      (target) => target.startTime < slot.endTime && target.endTime > slot.startTime
    )
  );
  if (existingAvailabilityOverlap) {
    throw new Error("This time overlaps existing availability. Remove it or choose a different time.");
  }

  const maxEndTime = parsedSlots[parsedSlots.length - 1].endTime;
  const bookedAppointments = await db.appointment.findMany({
    where: {
      doctorId: user.id,
      status: "SCHEDULED",
      isPaid: true,
      startTime: { lt: maxEndTime },
      endTime: { gt: now },
    },
    select: { startTime: true, endTime: true },
  });
  if (
    bookedAppointments.some((appointment) =>
      parsedSlots.some(
        (target) => target.startTime < appointment.endTime && target.endTime > appointment.startTime
      )
    )
  ) {
    throw new Error("Availability cannot overlap an existing appointment.");
  }

  const deletableIds = existing
    .filter((slot) => slot.appointment.length === 0 && slot.endTime < now)
    .map((s) => s.id);

  if (deletableIds.length > 0) {
    await db.availability.deleteMany({
      where: { id: { in: deletableIds } },
    });
  }

  const createdSlots = await Promise.all(
    parsedSlots.map((slot) =>
      db.availability.create({
        data: {
          doctorId: user.id,
          startTime: slot.startTime,
          endTime: slot.endTime,
          status: "AVAILABLE",
        },
      })
    )
  );

  revalidatePath("/doctor");
  revalidatePath("/doctors");
  return { success: true, slots: createdSlots };
}

export async function deleteAvailabilitySlot(slotId: string) {
  const user = await getCurrentUser();
  if (!user || user.role !== "DOCTOR") throw new Error("Unauthorized");

  const slot = await db.availability.findUnique({
    where: { id: slotId },
    include: { appointment: true },
  });

  if (!slot || slot.doctorId !== user.id) {
    throw new Error("Availability slot not found.");
  }

  if (slot.appointment && slot.appointment.length > 0) {
    throw new Error("Cannot delete a slot that already has a booked appointment.");
  }

  const overlappingAppointment = await db.appointment.findFirst({
    where: {
      doctorId: user.id,
      status: "SCHEDULED",
      isPaid: true,
      startTime: { lt: slot.endTime },
      endTime: { gt: slot.startTime },
    },
    select: { id: true },
  });
  if (overlappingAppointment) {
    throw new Error("Cannot remove availability that overlaps a paid appointment.");
  }

  await db.availability.delete({
    where: { id: slotId },
  });

  revalidatePath("/doctor");
  revalidatePath("/doctors");
  return { success: true };
}

export async function getDoctorsAvailability() {
  const user = await getCurrentUser();
  if (!user || user.role !== "DOCTOR") throw new Error("Unauthorized");

  const slots = await db.availability.findMany({
    where: {
      doctorId: user.id,
      endTime: { gt: new Date() },
    },
    orderBy: { startTime: "asc" },
  });

  return { slots };
}
