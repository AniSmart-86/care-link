"use server";

import db from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { getDate } from "@/lib/utils/form";
import { endOfDay, startOfDay } from "date-fns";

interface SlotInput {
  startTime: string;
  endTime: string;
}

export async function setAvailabilitySlots(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "DOCTOR") throw new Error("Unauthorized");

  const slotsJson = formData.get("slotsJson") as string | null;
  const parsedSlots: { startTime: Date; endTime: Date }[] = [];

  if (slotsJson) {
    const rawList = JSON.parse(slotsJson) as SlotInput[];
    if (!Array.isArray(rawList) || rawList.length === 0) {
      throw new Error("Please select at least one date and time range.");
    }
    for (const item of rawList) {
      const s = new Date(item.startTime);
      const e = new Date(item.endTime);
      if (isNaN(s.getTime()) || isNaN(e.getTime())) {
        throw new Error("Invalid date or time provided.");
      }
      if (s >= e) {
        throw new Error("Start time must be before end time.");
      }
      parsedSlots.push({ startTime: s, endTime: e });
    }
  } else {
    const startTime = getDate(formData, "startTime");
    const endTime = getDate(formData, "endTime");
    if (startTime >= endTime) throw new Error("Start time must be before end time");
    parsedSlots.push({ startTime, endTime });
  }

  // Remove unbooked slots on the same selected dates (and expired past unbooked slots)
  const existing = await db.availability.findMany({
    where: { doctorId: user.id },
    include: { appointment: true },
  });

  const now = new Date();
  const deletableIds = existing
    .filter((s) => {
      if (s.appointment && s.appointment.length > 0) return false;
      if (s.endTime < now) return true;
      return parsedSlots.some((target) => {
        const dayStart = startOfDay(target.startTime);
        const dayEnd = endOfDay(target.startTime);
        return s.startTime >= dayStart && s.startTime <= dayEnd;
      });
    })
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

  const todayStart = startOfDay(new Date());
  const slots = await db.availability.findMany({
    where: {
      doctorId: user.id,
      endTime: { gte: todayStart },
    },
    orderBy: { startTime: "asc" },
  });

  return { slots };
}
