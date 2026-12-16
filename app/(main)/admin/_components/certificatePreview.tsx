"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatNaira, type DoctorSummary } from "@/lib/types";
import {
  Banknote,
  CalendarDays,
  ExternalLink,
  FileCheck2,
  FileText,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import { format } from "date-fns";

export function getCredentialDocument(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;

    const pathname = decodeURIComponent(url.pathname).toLowerCase();
    const previewType = pathname.endsWith(".pdf")
      ? "pdf"
      : /\.(png|jpe?g|webp|gif)$/.test(pathname)
      ? "image"
      : pathname.includes("/raw/upload/")
      ? "pdf"
      : null;

    return { url: url.href, previewType };
  } catch {
    return null;
  }
}

interface CertificatePreviewProps {
  credentialUrl: string | null | undefined;
  doctorName: string | null | undefined;
  title?: string;
  subtitle?: string;
}

export function CertificatePreview({
  credentialUrl,
  doctorName,
  title = "Uploaded certificate",
  subtitle = "Preview the doctor's submitted medical license or qualification.",
}: CertificatePreviewProps) {
  const credentialDocument = credentialUrl ? getCredentialDocument(credentialUrl) : null;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-white">
            <FileCheck2 className="h-4 w-4 text-emerald-400" />
            {title}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
        </div>
        {credentialDocument && (
          <Button
            asChild
            size="sm"
            variant="outline"
            className="shrink-0 border-emerald-700/40 text-emerald-300 hover:bg-emerald-950/40"
          >
            <a href={credentialDocument.url} target="_blank" rel="noopener noreferrer">
              Open in new tab
              <ExternalLink className="ml-2 h-3.5 w-3.5" />
            </a>
          </Button>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-border/70 bg-[#111817]">
        {credentialDocument?.previewType === "pdf" ? (
          <iframe
            src={credentialDocument.url}
            title={`${doctorName || "Doctor"} certificate`}
            referrerPolicy="no-referrer"
            className="h-[42vh] min-h-72 w-full bg-white lg:h-[54vh]"
          />
        ) : credentialDocument?.previewType === "image" ? (
          <div className="flex min-h-72 items-center justify-center p-3 sm:p-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={credentialDocument.url}
              alt={`${doctorName || "Doctor"} certificate`}
              loading="lazy"
              className="max-h-[54vh] w-auto max-w-full rounded-lg object-contain"
            />
          </div>
        ) : (
          <div className="flex min-h-72 flex-col items-center justify-center px-6 py-10 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-950/60 text-emerald-300">
              <FileText className="h-7 w-7" />
            </span>
            <p className="mt-4 text-sm font-medium text-white">
              {credentialDocument
                ? "Inline preview unavailable for this file type"
                : "No certificate available"}
            </p>
            <p className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
              {credentialDocument
                ? "Open the document in a new tab to inspect it directly."
                : "This clinician does not have a valid certificate link on file."}
            </p>
            {credentialDocument && (
              <Button
                asChild
                variant="outline"
                className="mt-4 border-emerald-700/40 text-emerald-300"
              >
                <a href={credentialDocument.url} target="_blank" rel="noopener noreferrer">
                  Open certificate
                  <ExternalLink className="ml-2 h-4 w-4" />
                </a>
              </Button>
            )}
          </div>
        )}
      </div>

      {credentialDocument && (
        <p className="mt-2 break-all text-[11px] text-muted-foreground">
          Document link: {credentialDocument.url}
        </p>
      )}
    </div>
  );
}

interface DoctorCertificateModalProps {
  doctor: DoctorSummary | null;
  onClose: () => void;
}

export function DoctorCertificateModal({ doctor, onClose }: DoctorCertificateModalProps) {
  if (!doctor) return null;

  return (
    <Dialog open={!!doctor} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[92dvh] w-[calc(100%-1rem)] max-w-5xl flex-col gap-0 overflow-hidden border-emerald-900/40 bg-background p-0 text-white sm:w-[calc(100%-2rem)]">
        <DialogHeader className="shrink-0 border-b border-border/70 px-5 py-5 pr-14 text-left sm:px-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-emerald-600/20 text-emerald-300 border-emerald-700/40">
              <ShieldCheck className="mr-1 h-3.5 w-3.5" />
              Verified Clinician
            </Badge>
          </div>
          <DialogTitle className="mt-2 text-xl font-bold sm:text-2xl">
            Dr. {doctor.name || "Specialist"} — Credentials &amp; Profile
          </DialogTitle>
          <DialogDescription className="text-sm">
            Inspect the verified practitioner&apos;s uploaded medical certificate and profile details.
          </DialogDescription>
        </DialogHeader>

        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:overflow-hidden">
          <section className="min-w-0 space-y-4 p-4 sm:p-6 lg:overflow-y-auto">
            <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/20 p-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-emerald-700/40 bg-emerald-950/70 text-lg font-semibold text-emerald-300">
                {doctor.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={doctor.imageUrl}
                    alt={doctor.name || "Doctor"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  doctor.name?.trim().charAt(0).toUpperCase() || <User className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-white">
                  Dr. {doctor.name || "Specialist"}
                </p>
                <a
                  href={`mailto:${doctor.email}`}
                  className="mt-0.5 inline-flex max-w-full items-center gap-1.5 truncate text-xs text-emerald-300 hover:underline"
                >
                  <Mail className="h-3 w-3 shrink-0" />
                  {doctor.email}
                </a>
                {doctor.phone && (
                  <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Phone className="h-3 w-3 shrink-0" />
                    {doctor.phone}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5">
                <p className="text-xs text-muted-foreground">Specialty</p>
                <p className="mt-1 text-sm font-semibold text-emerald-300">
                  {doctor.specialty || "Not provided"}
                </p>
              </div>
              <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5">
                <p className="text-xs text-muted-foreground">Experience</p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {doctor.experience ?? "—"} {doctor.experience !== null ? "years" : ""}
                </p>
              </div>
              <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5">
                <p className="text-xs text-muted-foreground">Consultation Fee</p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-white">
                  <Banknote className="h-4 w-4 text-emerald-400" />
                  {formatNaira(doctor.consultationFee ?? 10000)}
                </p>
              </div>
              <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5">
                <p className="text-xs text-muted-foreground">Joined</p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-white">
                  <CalendarDays className="h-4 w-4 text-emerald-400" />
                  {format(new Date(doctor.createdAt), "MMM d, yyyy")}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
                <FileText className="h-4 w-4 text-emerald-400" />
                Professional bio
              </p>
              <p className="max-h-48 overflow-y-auto whitespace-pre-line wrap-break-word text-sm leading-6 text-muted-foreground">
                {doctor.description || "No professional bio was provided."}
              </p>
            </div>
          </section>

          <section className="min-w-0 border-t border-border/70 bg-black/15 p-4 sm:p-6 lg:overflow-y-auto lg:border-l lg:border-t-0">
            <CertificatePreview
              credentialUrl={doctor.credentialUrl}
              doctorName={doctor.name}
              title="Verified Certificate / License"
              subtitle="Stored credential document for ongoing compliance review."
            />
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
