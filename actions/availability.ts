"use server";

import db from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { getDate } from "@/lib/utils/form";

export async function setAvailabilitySlots(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "DOCTOR") throw new Error("Unauthorized");

  const startTime = getDate(formData, "startTime");
  const endTime = getDate(formData, "endTime");

  if (startTime >= endTime) throw new Error("Start time must be before end time");

  // Remove previous unbooked slots
  const existing = await (db.availability as any).findMany({
    where: { doctorId: user.id },
    include: { appointment: true },
  });
  const deletable = existing.filter((s: any) => !s.appointment?.length);
  if (deletable.length) {
    await (db.availability as any).deleteMany({ where: { id: { in: deletable.map((s: any) => s.id) } } });
  }

  const slot = await (db.availability as any).create({
    data: { doctorId: user.id, startTime, endTime, status: "AVAILABLE" },
  });

  revalidatePath("/doctor");
  return { success: true, slot };
}

export async function getDoctorsAvailability() {
  const user = await getCurrentUser();
  if (!user || user.role !== "DOCTOR") throw new Error("Unauthorized");

  const slots = await (db.availability as any).findMany({
    where: { doctorId: user.id },
    orderBy: { startTime: "asc" },
  });

  return { slots };
}
