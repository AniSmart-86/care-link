import type { Metadata } from "next";
import PublicPageShell from "@/components/publicPageShell";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: "How NdụLinka handles cancelled consultations and refund requests.",
};

export default function RefundPolicyPage() {
  return (
    <PublicPageShell
      eyebrow="Payments · Effective December 14, 2026"
      title="Refund Policy"
      description="This policy explains how paid consultation cancellations and refund requests are shown and processed on NdụLinka."
    >
      <section>
        <h2>1. Verified payment and booking</h2>
        <p>
          A consultation booking is confirmed only after the required payment has been successfully verified.
          Keep your payment confirmation and reference until the appointment and any refund request are resolved.
        </p>
      </section>

      <section>
        <h2>2. Cancelled paid consultations</h2>
        <p>
          If a paid appointment is cancelled by the patient or the doctor, the appointment details will show
          the cancellation reason and refund status where available. In the current service workflow, an
          eligible paid cancellation is marked <strong className="text-amber-300">Pending</strong> for
          administrative review and processing. Pending is not a completed refund, and this policy does not
          promise an automatic or instant reversal.
        </p>
        <p>
          The administration team reviews the payment and cancellation record and updates the status when the
          refund has been processed. The final amount and payment method depend on the verified payment,
          applicable payment-provider rules, and any legal requirements.
        </p>
      </section>

      <section>
        <h2>3. Completed consultations and other requests</h2>
        <p>
          A consultation that has been completed is not automatically refundable because a patient is
          dissatisfied with the clinical outcome. If a consultation did not take place, a duplicate charge
          occurred, or a technical problem prevented access, contact support with the appointment ID and
          payment reference so the case can be reviewed. Do not send full card details or sensitive medical
          information by email.
        </p>
      </section>

      <section>
        <h2>4. How to contact us</h2>
        <p>
          Send refund questions to{" "}
          <a className="text-emerald-400 underline underline-offset-2" href="mailto:support@ndulinka.com">
            support@ndulinka.com
          </a>{" "}
          and include the account email, appointment date, and payment reference. We may request additional
          information needed to identify the transaction. We will not ask for your password or full payment
          card number.
        </p>
      </section>

      <p className="rounded-xl border border-emerald-900/40 bg-emerald-950/20 p-4 text-xs text-muted-foreground">
        This policy is a service summary, not legal or financial advice. Applicable consumer-protection law
        and payment-provider rules take precedence where they provide greater rights.
      </p>
    </PublicPageShell>
  );
}
