"use client";

import React, { useState, useEffect } from "react";
import { updateDoctorsStatus } from "@/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import useFetch from "@/hooks/useFetch";
import {
  CalendarDays,
  Check,
  Clock3,
  ExternalLink,
  FileCheck2,
  FileText,
  Loader2,
  Mail,
  Medal,
  ShieldCheck,
  Stethoscope,
  User,
  X,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

interface Doctor {
  id: string;
  name: string | null;
  email: string;
  specialty: string | null;
  experience: number | null;
  credentialUrl: string | null;
  description: string | null;
  createdAt: Date | string;
}

interface Props {
  doctors: Doctor[];
}

function getCredentialDocument(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;

    const pathname = decodeURIComponent(url.pathname).toLowerCase();
    const previewType = pathname.endsWith(".pdf")
      ? "pdf"
      : /\.(png|jpe?g|webp)$/.test(pathname)
      ? "image"
      : null;

    return { url: url.href, previewType };
  } catch {
    return null;
  }
}

export const PendingDoctors: React.FC<Props> = ({ doctors }) => {
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);

  const {
    loading,
    data,
    fn: submitStatusUpdate,
  } = useFetch(updateDoctorsStatus);
  const credentialDocument = selectedDoctor?.credentialUrl
    ? getCredentialDocument(selectedDoctor.credentialUrl)
    : null;

  const handleViewDetails = (doc: Doctor) => {
    setSelectedDoctor(doc);
  };

  const handleCloseDialog = () => {
    setSelectedDoctor(null);
  };

  const handleUpdateStatus = async (doctorId: string, status: "VERIFIED" | "REJECTED") => {
    if (loading) return;

    const formData = new FormData();
    formData.append("doctorId", doctorId);
    formData.append("status", status);

    await submitStatusUpdate(formData);
  };

  useEffect(() => {
    if (data && data.success) {
      toast.success("Doctor verification status updated successfully!");
      handleCloseDialog();
    }
  }, [data]);

  return (
    <div>
      <Card className="bg-muted/20 border-emerald-900/30">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-xl font-bold text-white flex items-center gap-2">
                <Stethoscope className="h-5 w-5 text-emerald-400" />
                Pending Doctor Applications
              </CardTitle>
              <CardDescription className="text-muted-foreground text-xs sm:text-sm mt-0.5">
                Review credential documents and verify doctors before enabling appointments.
              </CardDescription>
            </div>
            <Badge variant="outline" className="bg-amber-900/30 border-amber-700/40 text-amber-400 text-xs self-start sm:self-center">
              {doctors.length} Awaiting Review
            </Badge>
          </div>
        </CardHeader>

        <CardContent>
          {doctors.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">
              <Check className="h-10 w-10 text-emerald-500 mx-auto mb-2 opacity-80" />
              <p className="font-medium text-white">All caught up!</p>
              <p className="text-xs text-muted-foreground mt-0.5">There are no pending doctor applications to review right now.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {doctors.map((doctor) => (
                <div
                  key={doctor.id}
                  className="p-4 rounded-xl bg-muted/30 border border-emerald-900/30 hover:border-emerald-700/40 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-emerald-950/80 border border-emerald-700/40 flex items-center justify-center text-emerald-400 font-bold">
                      <User className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-white">{doctor.name || "Dr. Applicant"}</h3>
                      <p className="text-xs text-emerald-400 font-medium">
                        {doctor.specialty || "Specialist"} • {doctor.experience || 0} years experience
                      </p>
                      <p className="text-[11px] text-muted-foreground">{doctor.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-auto">
                    <Badge variant="outline" className="bg-amber-900/20 border-amber-800/40 text-amber-400 text-xs">
                      Pending Verification
                    </Badge>
                    <Button
                      onClick={() => handleViewDetails(doctor)}
                      variant="outline"
                      size="sm"
                      className="border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40 hover:text-white text-xs"
                    >
                      Review Credentials
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Review Dialog */}
      {selectedDoctor && (
        <Dialog open={!!selectedDoctor} onOpenChange={handleCloseDialog}>
          <DialogContent className="flex max-h-[92dvh] w-[calc(100%-1rem)] max-w-6xl flex-col gap-0 overflow-hidden border-emerald-900/40 bg-background p-0 text-white sm:w-[calc(100%-2rem)]">
            <DialogHeader className="shrink-0 border-b border-border/70 px-5 py-5 pr-14 text-left sm:px-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-700/40 bg-emerald-950/50 text-emerald-300">
                  <Medal className="h-5 w-5" />
                </span>
                <Badge
                  variant="outline"
                  className="border-amber-700/40 bg-amber-950/30 text-amber-300"
                >
                  <Clock3 className="mr-1 h-3 w-3" />
                  Pending review
                </Badge>
              </div>
              <DialogTitle className="mt-3 text-xl font-bold sm:text-2xl">
                Review doctor application
              </DialogTitle>
              <DialogDescription className="max-w-2xl text-sm leading-5">
                Check the uploaded credential alongside the applicant’s professional details before making a decision.
              </DialogDescription>
            </DialogHeader>

            <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:overflow-hidden">
              <section className="order-1 min-w-0 border-b border-border/70 bg-black/10 p-4 sm:p-6 lg:order-2 lg:overflow-y-auto lg:border-b-0 lg:border-l">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-2 text-sm font-semibold text-white">
                      <FileCheck2 className="h-4 w-4 text-emerald-400" />
                      Uploaded certificate
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Preview the doctor&apos;s submitted license or qualification.
                    </p>
                  </div>
                  {credentialDocument && (
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      className="shrink-0 border-emerald-700/40 text-emerald-300 hover:bg-emerald-950/40"
                    >
                      <a
                        href={credentialDocument.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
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
                      title={`${selectedDoctor.name || "Doctor"} certificate`}
                      referrerPolicy="no-referrer"
                      className="h-[42vh] min-h-72 w-full bg-white lg:h-[58vh]"
                    />
                  ) : credentialDocument?.previewType === "image" ? (
                    <div className="flex min-h-72 items-center justify-center p-3 sm:p-5">
                      <img
                        src={credentialDocument.url}
                        alt={`${selectedDoctor.name || "Doctor"} certificate`}
                        loading="lazy"
                        className="max-h-[58vh] w-auto max-w-full rounded-lg object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex min-h-72 flex-col items-center justify-center px-6 py-10 text-center">
                      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-950/60 text-emerald-300">
                        <FileText className="h-7 w-7" />
                      </span>
                      <p className="mt-4 text-sm font-medium text-white">
                        {credentialDocument ? "Preview unavailable for this file type" : "No certificate available"}
                      </p>
                      <p className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
                        {credentialDocument
                          ? "Open the document in a new tab to view it."
                          : "The applicant did not provide a valid document link."}
                      </p>
                      {credentialDocument && (
                        <Button
                          asChild
                          variant="outline"
                          className="mt-4 border-emerald-700/40 text-emerald-300"
                        >
                          <a
                            href={credentialDocument.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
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
              </section>

              <section className="order-2 min-w-0 space-y-5 p-4 sm:p-6 lg:order-1 lg:overflow-y-auto">
                <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/20 p-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-emerald-700/40 bg-emerald-950/70 text-lg font-semibold text-emerald-300">
                    {selectedDoctor.name?.trim().charAt(0).toUpperCase() || <User className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-white">
                      {selectedDoctor.name || "Doctor applicant"}
                    </p>
                    <a
                      href={`mailto:${selectedDoctor.email}`}
                      className="mt-0.5 inline-flex max-w-full items-center gap-1.5 truncate text-xs text-emerald-300 hover:underline"
                    >
                      <Mail className="h-3 w-3 shrink-0" />
                      {selectedDoctor.email}
                    </a>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
                    <p className="text-xs text-muted-foreground">Medical specialty</p>
                    <p className="mt-1 wrap-break-word text-sm font-semibold text-emerald-300">
                      {selectedDoctor.specialty || "Not provided"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
                    <p className="text-xs text-muted-foreground">Clinical experience</p>
                    <p className="mt-1 text-sm font-semibold text-white">
                      {selectedDoctor.experience ?? "Not provided"}
                      {selectedDoctor.experience !== null ? " years" : ""}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-4 sm:col-span-2">
                    <p className="text-xs text-muted-foreground">Application received</p>
                    <p className="mt-1 inline-flex items-center gap-2 text-sm font-medium text-white">
                      <CalendarDays className="h-4 w-4 text-emerald-400" />
                      {format(new Date(selectedDoctor.createdAt), "MMM d, yyyy")}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
                  <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
                    <FileText className="h-4 w-4 text-emerald-400" />
                    Professional bio
                  </p>
                  <p className="max-h-48 overflow-y-auto whitespace-pre-line wrap-break-word text-sm leading-6 text-muted-foreground">
                    {selectedDoctor.description || "No professional bio was provided."}
                  </p>
                </div>
              </section>
            </div>

            <DialogFooter className="shrink-0 flex-col gap-2 border-t border-border/70 bg-background px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <Button
                variant="destructive"
                disabled={loading}
                onClick={() => handleUpdateStatus(selectedDoctor.id, "REJECTED")}
                className="w-full bg-red-600 text-white hover:bg-red-700 sm:w-auto"
              >
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <X className="mr-2 h-4 w-4" />}
                Reject application
              </Button>

              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  disabled={loading}
                  onClick={handleCloseDialog}
                  className="w-full border-border/80 sm:w-auto"
                >
                  Keep pending
                </Button>
                <Button
                  disabled={loading}
                  onClick={() => handleUpdateStatus(selectedDoctor.id, "VERIFIED")}
                  className="w-full bg-emerald-600 text-white hover:bg-emerald-700 sm:w-auto"
                >
                  {loading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="mr-2 h-4 w-4" />
                  )}
                  Approve doctor
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default PendingDoctors;
