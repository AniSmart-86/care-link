import type { Metadata } from "next";
import { Mail, MessageSquareText } from "lucide-react";
import PublicPageShell from "@/components/publicPageShell";

export const metadata: Metadata = {
  title: "Contact NdụLinka",
  description: "Contact NdụLinka support for account, booking, and payment questions.",
};

export default function ContactPage() {
  return (
    <PublicPageShell
      eyebrow="Contact"
      title="How can we help?"
      description="Contact our support team about your account, appointment, payment, or using the platform."
    >
      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-2xl border border-emerald-900/40 bg-muted/20 p-6">
          <Mail className="mb-4 h-6 w-6 text-emerald-400" />
          <h2>Email support</h2>
          <p>For booking, account, technical, or refund questions, email us. Please do not include passwords, full card details, or unnecessary medical information.</p>
          <a
            href="mailto:support@ndulinka.com"
            className="mt-4 inline-block font-semibold text-emerald-400 underline underline-offset-4"
          >
            support@ndulinka.com
          </a>
        </section>
        <section className="rounded-2xl border border-emerald-900/40 bg-muted/20 p-6">
          <MessageSquareText className="mb-4 h-6 w-6 text-emerald-400" />
          <h2>Help us resolve it quickly</h2>
          <p>Include the email on your account and, if relevant, the appointment date or payment reference.</p>
          <p className="mt-4 text-sm text-muted-foreground">For medical emergencies, contact local emergency services or go to the nearest emergency facility.</p>
        </section>
      </div>
    </PublicPageShell>
  );
}
