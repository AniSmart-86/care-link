import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { confirmAppointmentPayment } from "@/lib/payment";
import { revalidatePath } from "next/cache";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-paystack-signature");
    const secret = process.env.PAYSTACK_SECRET_KEY;

    // Verify Paystack webhook signature if PAYSTACK_SECRET_KEY is configured
    if (secret && signature) {
      const hash = crypto
        .createHmac("sha512", secret)
        .update(rawBody)
        .digest("hex");

      if (hash !== signature) {
        console.warn("[Paystack Webhook] Invalid signature detected.");
        return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
      }
    }

    const event = JSON.parse(rawBody);

    if (event.event === "charge.success") {
      const data = event.data;
      const reference = data?.reference;
      const amountKobo = data?.amount;

      if (reference) {
        await confirmAppointmentPayment(reference, amountKobo);
        revalidatePath("/patient");
        revalidatePath("/doctor");
        revalidatePath("/admin");
      }
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error: unknown) {
    console.error("[Paystack Webhook Error]:", error);
    const message = error instanceof Error ? error.message : "Webhook error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
