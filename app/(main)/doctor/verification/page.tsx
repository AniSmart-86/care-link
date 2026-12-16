import { getCurrentUser, getDoctorRejectionReason } from "@/actions/user";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock3,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import DoctorResubmissionForm from "./_components/doctorResubmissionForm";

const VerificationPage = async () => {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  if (user.role !== "DOCTOR") {
    redirect("/onboarding");
  }

  if (user.verificationStatus === "VERIFIED") {
    redirect("/doctor");
  }

  const isRejected = user.verificationStatus === "REJECTED";
  const rejectionReason = isRejected ? await getDoctorRejectionReason(user.id) : null;
  const firstName = user.name?.trim().split(/\s+/)[0] || "Doctor";

  const steps = isRejected
    ? [
        { title: "Application received", detail: "Your initial documents were submitted.", state: "complete" },
        { title: "Review completed", detail: "Our team requested updates to your credentials.", state: "complete" },
        { title: "Update & resubmit", detail: "Edit your profile or upload a new certificate below.", state: "current" },
      ]
    : [
        { title: "Application received", detail: "Your documents were submitted.", state: "complete" },
        { title: "Credential review", detail: "Usually completed within 1–2 working days.", state: "current" },
        { title: "Doctor access", detail: "We’ll notify you by email when your account is verified.", state: "upcoming" },
      ];

  return (
    <main className="relative isolate min-h-[70vh] overflow-hidden py-8 sm:py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-32 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -bottom-36 right-0 h-80 w-80 rounded-full bg-teal-500/10 blur-3xl" />
      </div>

      <div className="container mx-auto px-4 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <Button asChild variant="ghost" className="-ml-3 text-muted-foreground hover:text-white">
              <Link href="/">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to home
              </Link>
            </Button>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-800/40 bg-emerald-950/30 px-3 py-1.5 text-xs font-medium text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              Clinician verification
            </div>
          </div>

          <Card className="overflow-hidden border-emerald-900/30 bg-card/95 shadow-2xl shadow-black/20">
            <div className="grid lg:grid-cols-[0.85fr_1.15fr]">
              <section
                className={`relative overflow-hidden p-6 text-white sm:p-9 lg:p-10 ${
                  isRejected
                    ? "bg-linear-to-br from-red-950/90 via-background to-background"
                    : "bg-linear-to-br from-emerald-950/90 via-background to-background"
                }`}
              >
                <div
                  aria-hidden="true"
                  className={`absolute -right-16 -top-16 h-56 w-56 rounded-full blur-3xl ${
                    isRejected ? "bg-red-500/10" : "bg-emerald-400/10"
                  }`}
                />
                <div className="relative">
                  <div
                    className={`mb-7 flex h-14 w-14 items-center justify-center rounded-2xl border ${
                      isRejected
                        ? "border-red-500/20 bg-red-500/10 text-red-300"
                        : "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                    }`}
                  >
                    {isRejected ? <XCircle className="h-7 w-7" /> : <Clock3 className="h-7 w-7" />}
                  </div>

                  <p
                    className={`mb-3 text-xs font-semibold uppercase tracking-[0.18em] ${
                      isRejected ? "text-red-300" : "text-emerald-300"
                    }`}
                  >
                    {isRejected ? "Action required" : "Application status"}
                  </p>
                  <h1 className="max-w-md text-3xl font-semibold tracking-tight sm:text-4xl">
                    {isRejected ? "Your application needs updates" : "We’re reviewing your credentials"}
                  </h1>
                  <p className="mt-4 max-w-lg text-sm leading-6 text-muted-foreground sm:text-base">
                    {isRejected
                      ? `Hi Dr. ${firstName}, our team reviewed your submission and left feedback below. Update your details and resubmit directly to continue.`
                      : `Thanks, Dr. ${firstName}. Your documents are with our verification team. We’ll email you as soon as the review is complete.`}
                  </p>

                  <div className="mt-9 rounded-2xl border border-white/10 bg-black/10 p-4 sm:p-5">
                    <ol className="space-y-5">
                      {steps.map((step, index) => (
                        <li key={step.title} className="flex gap-3.5">
                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                              step.state === "complete"
                                ? "border-emerald-400/30 bg-emerald-400/15 text-emerald-300"
                                : step.state === "current"
                                ? isRejected
                                  ? "border-red-400/30 bg-red-400/15 text-red-300"
                                  : "border-amber-400/30 bg-amber-400/15 text-amber-300"
                                : "border-white/10 bg-white/5 text-muted-foreground"
                            }`}
                          >
                            {step.state === "complete" ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : step.state === "current" ? (
                              isRejected ? (
                                <AlertCircle className="h-3.5 w-3.5" />
                              ) : (
                                <Clock3 className="h-3.5 w-3.5" />
                              )
                            ) : (
                              <span className="text-[11px]">{index + 1}</span>
                            )}
                          </span>
                          <div>
                            <p className="text-sm font-medium text-white">{step.title}</p>
                            <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{step.detail}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </section>

              <section className="p-6 sm:p-9 lg:p-10">
                <div className="mb-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-400">
                    Your account
                  </p>
                  <h2 className="mt-2 text-xl font-semibold text-white sm:text-2xl">
                    Verification overview
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {isRejected
                      ? "Review the reason below, make the requested updates, and resubmit for approval."
                      : "Your professional profile remains under review while we check the submitted information."}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
                    <p className="text-xs text-muted-foreground">Account holder</p>
                    <p className="mt-1 wrap-break-word text-sm font-medium text-white">
                      {user.name || "Doctor account"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
                    <p className="text-xs text-muted-foreground">Verification status</p>
                    <span
                      className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                        isRejected
                          ? "bg-red-500/10 text-red-300 ring-1 ring-red-500/20"
                          : "bg-amber-500/10 text-amber-300 ring-1 ring-amber-500/20"
                      }`}
                    >
                      {isRejected ? (
                        <XCircle className="h-3.5 w-3.5" />
                      ) : (
                        <Clock3 className="h-3.5 w-3.5" />
                      )}
                      {isRejected ? "Rejected — Resubmit required" : "Under review"}
                    </span>
                  </div>
                </div>

                <div
                  className={`mt-5 rounded-xl border p-4 sm:p-5 ${
                    isRejected
                      ? "border-red-900/50 bg-red-950/25"
                      : "border-emerald-900/40 bg-emerald-950/20"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {isRejected ? (
                      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-300" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white">
                        {isRejected ? "Reason for rejection" : "No action needed right now"}
                      </p>
                      <p className="mt-1 whitespace-pre-line wrap-break-word text-sm leading-6 text-gray-200">
                        {isRejected
                          ? rejectionReason ||
                            "Your submission could not be verified. Please check your medical license/certificate and profile details and resubmit."
                          : "Keep an eye on your inbox. Verification usually takes 1–2 working days."}
                      </p>
                    </div>
                  </div>
                </div>

                {isRejected ? (
                  <DoctorResubmissionForm
                    doctor={{
                      name: user.name,
                      phone: user.phone,
                      imageUrl: user.imageUrl,
                      specialty: user.specialty,
                      experience: user.experience,
                      consultationFee: user.consultationFee,
                      credentialUrl: user.credentialUrl,
                      description: user.description,
                    }}
                  />
                ) : (
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                    <Button
                      asChild
                      variant="outline"
                      className="min-h-11 flex-1 border-border/80"
                    >
                      <Link href="/">Explore NduLinka</Link>
                    </Button>
                  </div>
                )}

                <p className="mt-5 text-center text-xs text-muted-foreground sm:text-left">
                  Questions?{" "}
                  <a
                    href="mailto:support@ndulinka.com"
                    className="font-medium text-emerald-400 underline-offset-4 hover:underline"
                  >
                    support@ndulinka.com
                  </a>
                </p>
              </section>
            </div>
          </Card>
        </div>
      </div>
    </main>
  );
};

export default VerificationPage;
