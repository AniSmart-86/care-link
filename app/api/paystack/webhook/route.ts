import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { confirmAppointmentPayment } from "@/lib/payment";
import { revalidatePath } from "next/cache";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-paystack-signature");
    const secret = process.env.PAYSTACK_SECRET_KEY;

    if (!secret || !signature || !/^[a-f\d]{128}$/i.test(signature)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const hash = crypto
      .createHmac("sha512", secret)
      .update(rawBody)
      .digest("hex");
    if (!crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(signature, "hex"))) {
      console.warn("[Paystack Webhook] Invalid signature detected.");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const event = JSON.parse(rawBody);

    if (event.event === "charge.success" && event.data?.status === "success") {
      const data = event.data;
      const reference = data?.reference;
      const amountKobo = data?.amount;

      if (reference && data?.currency === "NGN") {
        const result = await confirmAppointmentPayment(reference, amountKobo);
        if (!result.success) {
          return NextResponse.json({ error: result.message }, { status: 400 });
        }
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
