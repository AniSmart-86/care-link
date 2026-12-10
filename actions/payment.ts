"use server";

import { getCurrentUser } from "@/lib/auth";
import db from "@/lib/prisma";
import {
  confirmAppointmentPayment,
  type PaymentConfirmationResult,
} from "@/lib/payment";
import { revalidatePath } from "next/cache";

export async function verifyPaystackPaymentAction(
  reference: string
): Promise<PaymentConfirmationResult> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  if (!reference) {
    return { success: false, message: "Missing payment reference." };
  }

  const appointment = await db.appointment.findUnique({
    where: { paymentReference: reference },
  });
  if (!appointment || appointment.patientId !== user.id) {
    return { success: false, message: "Appointment not found for this payment reference." };
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return { success: false, message: "Payment verification is unavailable. Please contact support." };
  }

  try {
    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${secretKey}`,
        },
        cache: "no-store",
      }
    );

    const json = await response.json();

    if (!response.ok || !json.status || json.data?.status !== "success") {
      return {
        success: false,
        message: json.data?.gateway_response || json.message || "Paystack payment was not successful.",
      };
    }

    if (json.data.currency !== "NGN") {
      return { success: false, message: "Payment currency does not match the booking currency." };
    }

    const result = await confirmAppointmentPayment(reference, json.data.amount);
    if (result.success) {
      revalidatePath("/patient");
      revalidatePath("/doctor");
      revalidatePath("/admin");
    }
    return result;
  } catch (err: unknown) {
    console.error("Paystack verification error:", err);
    return { success: false, message: "Unable to verify transaction with Paystack." };
  }
}
