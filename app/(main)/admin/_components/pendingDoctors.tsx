"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatNaira, type DoctorSummary } from "@/lib/types";
import {
  AlertCircle,
  Banknote,
  CalendarDays,
  Check,
  Clock3,
  FileCheck2,
  FileText,
  Loader2,
  Mail,
  Medal,
  Phone,
  Search,
  ShieldCheck,
  Stethoscope,
  User,
  X,
  XCircle,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { CertificatePreview } from "./certificatePreview";

interface Props {
  doctors: DoctorSummary[];
}

type StatusFilter = "ALL" | "PENDING" | "REJECTED";

const QUICK_REJECTION_REASONS = [
  "Uploaded certificate image is blurry or unreadable. Please upload a clearer copy.",
  "Medical license appears expired. Please upload your current practicing license.",
  "Name on the uploaded credential does not match your registered profile name.",
  "Missing valid MDCN practicing license or degree certificate.",
];

export const PendingDoctors: React.FC<Props> = ({ doctors }) => {
  const router = useRouter();
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorSummary | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const pendingCount = useMemo(
    () => doctors.filter((d) => d.verificationStatus !== "REJECTED").length,
    [doctors]
  );
  const rejectedCount = useMemo(
    () => doctors.filter((d) => d.verificationStatus === "REJECTED").length,
    [doctors]
  );

  const filteredDoctors = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return doctors.filter((doc) => {
      const isRejected = doc.verificationStatus === "REJECTED";
      if (statusFilter === "PENDING" && isRejected) return false;
      if (statusFilter === "REJECTED" && !isRejected) return false;
      if (!query) return true;
      return (
        (doc.name?.toLowerCase().includes(query) ?? false) ||
        (doc.specialty?.toLowerCase().includes(query) ?? false) ||
        doc.email.toLowerCase().includes(query)
      );
    });
  }, [doctors, searchTerm, statusFilter]);

  const handleOpenReview = (doc: DoctorSummary) => {
    setSelectedDoctor(doc);
    setIsRejecting(false);
    setRejectionReason(doc.verificationRejectionReason || "");
  };

  const handleCloseDialog = () => {
    if (submitting) return;
    setSelectedDoctor(null);
    setIsRejecting(false);
    setRejectionReason("");
  };

  const handleUpdateStatus = async (doctorId: string, status: "VERIFIED" | "REJECTED") => {
    if (submitting) return;

    const trimmedReason = rejectionReason.trim();
    if (status === "REJECTED") {
      if (trimmedReason.length < 5) {
        toast.error("Please enter a rejection reason (at least 5 characters).");
        return;
      }
      if (trimmedReason.length > 2000) {
        toast.error("Rejection reason cannot exceed 2,000 characters.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("doctorId", doctorId);
      formData.append("status", status);
      if (status === "REJECTED") {
        formData.append("rejectionReason", trimmedReason);
      }

      const res = await updateDoctorsStatus(formData);
      if (res?.success) {
        if (status === "VERIFIED") {
          toast.success("Doctor approved and activated!");
          if (res.emailSent === false && res.emailError) {
            toast.warning(res.emailError);
          }
        } else {
          toast.success("Application rejected with feedback. Doctor can now resubmit.");
        }
        setSelectedDoctor(null);
        setIsRejecting(false);
        setRejectionReason("");
        router.refresh();
      }
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update verification status."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const appendQuickReason = (reason: string) => {
    setRejectionReason((prev) => {
      const current = prev.trim();
      if (!current) return reason;
      if (current.includes(reason)) return prev;
      return `${current}\n${reason}`;
    });
  };

  const selectedIsRejected = selectedDoctor?.verificationStatus === "REJECTED";

  return (
    <div>
      <Card className="overflow-hidden border-emerald-900/30 bg-muted/20">
        <CardHeader className="space-y-4 border-b border-emerald-900/20 bg-linear-to-r from-emerald-950/30 via-transparent to-amber-950/10">
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div>
              <CardTitle className="flex items-center gap-2 text-xl font-bold text-white">
                <Stethoscope className="h-5 w-5 text-emerald-400" />
                Doctor Credential Queue
              </CardTitle>
              <CardDescription className="mt-1 text-xs text-muted-foreground sm:text-sm">
                Inspect submitted licenses, approve qualified physicians, or reject with actionable feedback for resubmission.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="border-amber-700/40 bg-amber-950/30 px-3 py-1 text-xs text-amber-300"
              >
                <Clock3 className="mr-1.5 h-3.5 w-3.5" />
                {pendingCount} Pending Review
              </Badge>
              <Badge
                variant="outline"
                className="border-red-800/40 bg-red-950/30 px-3 py-1 text-xs text-red-300"
              >
                <XCircle className="mr-1.5 h-3.5 w-3.5" />
                {rejectedCount} Rejected
              </Badge>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: "ALL", label: `All (${doctors.length})` },
                  { key: "PENDING", label: `Pending (${pendingCount})` },
                  { key: "REJECTED", label: `Rejected (${rejectedCount})` },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setStatusFilter(item.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === item.key
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "border border-emerald-900/40 bg-background/50 text-muted-foreground hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search name, specialty, or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-9 border-emerald-900/40 bg-background/70 pl-9 text-xs sm:text-sm"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-6">
          {filteredDoctors.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-emerald-900/40 bg-background/30 py-14 text-center text-sm text-muted-foreground">
              <Check className="mx-auto mb-2.5 h-10 w-10 text-emerald-500 opacity-80" />
              <p className="font-semibold text-white">
                {searchTerm || statusFilter !== "ALL"
                  ? "No matching doctor applications"
                  : "All caught up!"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {searchTerm || statusFilter !== "ALL"
                  ? "Try clearing your search or switching the status filter."
                  : "There are no pending or rejected doctor applications right now."}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredDoctors.map((doctor) => {
                const isRejected = doctor.verificationStatus === "REJECTED";
                return (
                  <div
                    key={doctor.id}
                    className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 transition-all ${
                      isRejected
                        ? "border-red-900/40 bg-red-950/10 hover:border-red-700/50"
                        : "border-emerald-900/35 bg-muted/25 hover:border-emerald-600/50"
                    }`}
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-emerald-700/40 bg-emerald-950/80 font-bold text-emerald-300">
                            {doctor.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={doctor.imageUrl}
                                alt={doctor.name || "Applicant"}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              doctor.name?.trim().charAt(0).toUpperCase() || <User className="h-5 w-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate text-base font-bold text-white">
                              Dr. {doctor.name || "Applicant"}
                            </h3>
                            <p className="truncate text-xs font-medium text-emerald-400">
                              {doctor.specialty || "General Practice"} • {doctor.experience ?? 0} yrs exp
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {doctor.email}
                            </p>
                          </div>
                        </div>

                        <Badge
                          variant="outline"
                          className={`shrink-0 text-[11px] ${
                            isRejected
                              ? "border-red-700/50 bg-red-950/40 text-red-300"
                              : "border-amber-700/50 bg-amber-950/40 text-amber-300"
                          }`}
                        >
                          {isRejected ? "Rejected" : "Pending Review"}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-lg border border-border/60 bg-background/50 px-3 py-2">
                          <span className="block text-[10px] uppercase tracking-wide text-muted-foreground">
                            Proposed Fee
                          </span>
                          <span className="font-semibold text-white">
                            {formatNaira(doctor.consultationFee ?? 10000)}
                          </span>
                        </div>
                        <div className="rounded-lg border border-border/60 bg-background/50 px-3 py-2">
                          <span className="block text-[10px] uppercase tracking-wide text-muted-foreground">
                            Certificate
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              doctor.credentialUrl ? "text-emerald-400" : "text-red-400"
                            }`}
                          >
                            <FileCheck2 className="h-3.5 w-3.5" />
                            {doctor.credentialUrl ? "Attached" : "Missing"}
                          </span>
                        </div>
                      </div>

                      {doctor.description && (
                        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {doctor.description}
                        </p>
                      )}

                      {isRejected && doctor.verificationRejectionReason && (
                        <div className="rounded-xl border border-red-900/40 bg-red-950/25 p-3 text-xs">
                          <p className="mb-0.5 flex items-center gap-1.5 font-semibold text-red-300">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            Rejection reason sent to doctor:
                          </p>
                          <p className="line-clamp-2 text-red-200/90">
                            {doctor.verificationRejectionReason}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-border/50 pt-3">
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <CalendarDays className="h-3.5 w-3.5 text-emerald-400" />
                        {format(new Date(doctor.updatedAt || doctor.createdAt), "MMM d, yyyy")}
                      </span>

                      <Button
                        onClick={() => handleOpenReview(doctor)}
                        size="sm"
                        className="bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        {isRejected ? "Review & Update" : "Review Credentials"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedDoctor && (
        <Dialog open={!!selectedDoctor} onOpenChange={(open) => !open && handleCloseDialog()}>
          <DialogContent className="flex max-h-[94dvh] w-[calc(100%-1rem)] max-w-6xl flex-col gap-0 overflow-hidden border-emerald-900/40 bg-background p-0 text-white sm:w-[calc(100%-2rem)]">
            <DialogHeader className="shrink-0 border-b border-border/70 px-5 py-4 pr-14 text-left sm:px-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-700/40 bg-emerald-950/50 text-emerald-300">
                  <Medal className="h-4 w-4" />
                </span>
                <Badge
                  variant="outline"
                  className={
                    selectedIsRejected
                      ? "border-red-700/40 bg-red-950/30 text-red-300"
                      : "border-amber-700/40 bg-amber-950/30 text-amber-300"
                  }
                >
                  {selectedIsRejected ? (
                    <XCircle className="mr-1 h-3 w-3" />
                  ) : (
                    <Clock3 className="mr-1 h-3 w-3" />
                  )}
                  {selectedIsRejected ? "Previously rejected" : "Pending review"}
                </Badge>
              </div>
              <DialogTitle className="mt-2.5 text-xl font-bold sm:text-2xl">
                Review Dr. {selectedDoctor.name || "Applicant"}
              </DialogTitle>
              <DialogDescription className="max-w-2xl text-sm">
                Verify the uploaded license alongside the doctor&apos;s profile before approving or sending a rejection reason.
              </DialogDescription>
            </DialogHeader>

            <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:overflow-hidden">
              <section className="order-2 min-w-0 space-y-4 p-4 sm:p-6 lg:order-1 lg:overflow-y-auto">
                <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/20 p-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-emerald-700/40 bg-emerald-950/70 text-lg font-semibold text-emerald-300">
                    {selectedDoctor.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={selectedDoctor.imageUrl}
                        alt={selectedDoctor.name || "Applicant"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      selectedDoctor.name?.trim().charAt(0).toUpperCase() || (
                        <User className="h-5 w-5" />
                      )
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-white">
                      Dr. {selectedDoctor.name || "Applicant"}
                    </p>
                    <a
                      href={`mailto:${selectedDoctor.email}`}
                      className="mt-0.5 inline-flex max-w-full items-center gap-1.5 truncate text-xs text-emerald-300 hover:underline"
                    >
                      <Mail className="h-3 w-3 shrink-0" />
                      {selectedDoctor.email}
                    </a>
                    {selectedDoctor.phone && (
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Phone className="h-3 w-3 shrink-0" />
                        {selectedDoctor.phone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5">
                    <p className="text-xs text-muted-foreground">Medical specialty</p>
                    <p className="mt-1 wrap-break-word text-sm font-semibold text-emerald-300">
                      {selectedDoctor.specialty || "Not provided"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5">
                    <p className="text-xs text-muted-foreground">Clinical experience</p>
                    <p className="mt-1 text-sm font-semibold text-white">
                      {selectedDoctor.experience ?? "Not provided"}
                      {selectedDoctor.experience !== null ? " years" : ""}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5">
                    <p className="text-xs text-muted-foreground">Consultation fee</p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-white">
                      <Banknote className="h-4 w-4 text-emerald-400" />
                      {formatNaira(selectedDoctor.consultationFee ?? 10000)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5">
                    <p className="text-xs text-muted-foreground">Application date</p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-white">
                      <CalendarDays className="h-4 w-4 text-emerald-400" />
                      {format(
                        new Date(selectedDoctor.updatedAt || selectedDoctor.createdAt),
                        "MMM d, yyyy"
                      )}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
                  <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
                    <FileText className="h-4 w-4 text-emerald-400" />
                    Professional bio
                  </p>
                  <p className="max-h-40 overflow-y-auto whitespace-pre-line wrap-break-word text-sm leading-6 text-muted-foreground">
                    {selectedDoctor.description || "No professional bio was provided."}
                  </p>
                </div>

                {selectedIsRejected && selectedDoctor.verificationRejectionReason && !isRejecting && (
                  <div className="rounded-xl border border-red-900/50 bg-red-950/20 p-4">
                    <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-red-300">
                      <AlertCircle className="h-3.5 w-3.5" />
                      Current rejection reason
                    </p>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-red-200/90">
                      {selectedDoctor.verificationRejectionReason}
                    </p>
                  </div>
                )}
              </section>

              <section className="order-1 min-w-0 border-b border-border/70 bg-black/15 p-4 sm:p-6 lg:order-2 lg:overflow-y-auto lg:border-b-0 lg:border-l">
                <CertificatePreview
                  credentialUrl={selectedDoctor.credentialUrl}
                  doctorName={selectedDoctor.name}
                />
              </section>
            </div>

            <DialogFooter className="shrink-0 flex-col gap-3 border-t border-border/70 bg-background px-4 py-4 sm:px-6">
              {isRejecting ? (
                <div className="w-full space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-red-300">
                      Write a rejection reason for Dr. {selectedDoctor.name || "Applicant"}
                    </p>
                    <span className="text-xs text-muted-foreground">
                      {rejectionReason.trim().length}/2000 characters
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_REJECTION_REASONS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => appendQuickReason(preset)}
                        className="rounded-full border border-red-900/40 bg-red-950/20 px-2.5 py-1 text-left text-[11px] text-red-200 transition-colors hover:bg-red-950/40"
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>

                  <Textarea
                    rows={3}
                    maxLength={2000}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Explain clearly what is missing or needs to be corrected so the doctor can update and resubmit..."
                    className="border-red-900/50 bg-muted/20 text-sm text-white placeholder:text-muted-foreground"
                  />

                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={submitting}
                      onClick={() => setIsRejecting(false)}
                      className="border-border/80"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={submitting || rejectionReason.trim().length < 5}
                      onClick={() => handleUpdateStatus(selectedDoctor.id, "REJECTED")}
                      className="bg-red-600 text-white hover:bg-red-700"
                    >
                      {submitting ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <X className="mr-2 h-4 w-4" />
                      )}
                      Confirm Rejection &amp; Notify Doctor
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={submitting}
                    onClick={() => setIsRejecting(true)}
                    className="w-full bg-red-600/90 text-white hover:bg-red-700 sm:w-auto"
                  >
                    <X className="mr-2 h-4 w-4" />
                    {selectedIsRejected ? "Update Rejection Reason" : "Reject with Reason"}
                  </Button>

                  <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={submitting}
                      onClick={handleCloseDialog}
                      className="w-full border-border/80 sm:w-auto"
                    >
                      Close
                    </Button>
                    <Button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleUpdateStatus(selectedDoctor.id, "VERIFIED")}
                      className="w-full bg-emerald-600 text-white hover:bg-emerald-700 sm:w-auto"
                    >
                      {submitting ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <ShieldCheck className="mr-2 h-4 w-4" />
                      )}
                      Approve &amp; Send Welcome Email
                    </Button>
                  </div>
                </div>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default PendingDoctors;
