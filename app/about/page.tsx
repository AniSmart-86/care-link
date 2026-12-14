import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FlaskConical, Stethoscope } from "lucide-react";
import PublicPageShell from "@/components/publicPageShell";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About NdụLinka",
  description: "Learn about NdụLinka's digital health information and telehealth services.",
};

export default function AboutPage() {
  return (
    <PublicPageShell
      eyebrow="About us"
      title="Health support, made more accessible"
      description="NdụLinka brings health information tools and online consultations together in one place."
    >
      <section>
        <h2>What we offer</h2>
        <p>
          NdụLinka is a digital health platform designed to help people understand health information,
          organise selected health records, and connect with listed healthcare professionals for online
          consultations. Patients can use lab-result explanations as an educational aid and choose from
          available doctors for a consultation.
        </p>
      </section>
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-900/40 bg-muted/20 p-5">
          <FlaskConical className="mb-3 h-6 w-6 text-emerald-400" />
          <h3>Understand health information</h3>
          <p>Tools can help explain uploaded lab information in plain language; they do not diagnose or replace a clinician.</p>
        </div>
        <div className="rounded-2xl border border-emerald-900/40 bg-muted/20 p-5">
          <Stethoscope className="mb-3 h-6 w-6 text-emerald-400" />
          <h3>Connect for a consultation</h3>
          <p>Browse listed professionals, review availability, and book an online video consultation when appropriate.</p>
        </div>
      </section>
      <section>
        <h2>Our approach</h2>
        <p>
          We aim to make the digital steps around health information and remote consultations clearer and
          easier to navigate. Healthcare professionals remain independent and responsible for their own
          clinical decisions. NdụLinka is not an emergency service; seek urgent care locally when needed.
        </p>
      </section>
      <Button asChild className="bg-emerald-600 text-white hover:bg-emerald-700">
        <Link href="/doctors">Explore doctors <ArrowRight className="ml-2 h-4 w-4" /></Link>
      </Button>
    </PublicPageShell>
  );
}
