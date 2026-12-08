"use server";

import db from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  confirmAppointmentPayment,
  type PaymentConfirmationResult,
} from "@/lib/payment";
import { revalidatePath } from "next/cache";

export async function verifyPaystackPaymentAction(
  reference: string,
  isSimulated = false
): Promise<PaymentConfirmationResult> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  if (!reference) {
    return { success: false, message: "Missing payment reference." };
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  // Verify transaction via Paystack API if secret key is available and not a simulated checkout
  if (secretKey && !isSimulated) {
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

      const result = await confirmAppointmentPayment(reference, json.data.amount);
      revalidatePath("/patient");
      revalidatePath("/doctor");
      revalidatePath("/admin");
      return result;
    } catch (err: any) {
      console.error("Paystack verification error:", err);
      return { success: false, message: "Unable to verify transaction with Paystack." };
    }
  }

  // Fallback for dev/test when PAYSTACK_SECRET_KEY is not set
  const result = await confirmAppointmentPayment(reference);
  revalidatePath("/patient");
  revalidatePath("/doctor");
  revalidatePath("/admin");
  return result;
}
