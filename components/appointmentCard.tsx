"use client";

import { generateVideoSession } from "@/actions/appointments";
import useFetch from "@/hooks/useFetch";
import { format } from "date-fns";
import {
  AlertTriangle,
  Banknote,
  Calendar,
  CheckCircle,
  Clock,
  Edit,
  Loader2,
  Stethoscope,
  User,
  Video,
  X,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { Badge } from "./ui/badge";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { useRouter } from "next/navigation";
import { Textarea } from "./ui/textarea";
import { cancelAppointment, addAppointmentNotes, markAppointmentCompleted } from "@/actions/patient";
import { formatNaira } from "@/lib/types";

export interface Appointment {
  id: string;
  startTime: string | Date;
  endTime: string | Date;
  isPaid?: boolean;
  amountPaid?: number | null;
  paymentReference?: string | null;
  videoSessionId?: string | null;
  videoSessionToken?: string | null;
  cancelledBy?: string | null;
  cancellationReason?: string | null;
  cancelledAt?: string | Date | null;
  refundStatus?: string;
  refundUpdatedAt?: string | Date | null;
  patient?: {
    id?: string;
    name: string | null;
    email: string;
    phone?: string | null;
    imageUrl?: string | null;
  } | null;
  doctor?: {
    name: string | null;
    id: string;
    email: string;
    imageUrl?: string | null;
    specialty: string | null;
  } | null;
  patientDescription?: string | null;
  notes?: string | null;
  status: string;
}

interface Props {
  appointment: Appointment;
  userRole: string;
  displayCard?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const AppointmentCard: React.FC<Props> = ({
  appointment,
  userRole,
  displayCard = true,
  open: openProp,
  onOpenChange,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = openProp ?? internalOpen;
  const setOpen = (nextOpen: boolean) => {
    if (openProp === undefined) setInternalOpen(nextOpen);
    onOpenChange?.(nextOpen);
  };
  const [action, setAction] = useState<string | null>(null);
  const [notes, setNotes] = useState(appointment.notes || "");
  const [cancelReason, setCancelReason] = useState("");
  const [showCancelPrompt, setShowCancelPrompt] = useState(false);

  const router = useRouter();
  const { loading: cancelLoading, fn: submitCancel, data: cancelData } = useFetch(cancelAppointment);
  const { loading: notesLoading, fn: submitNotes, data: notesData } = useFetch(addAppointmentNotes);
  const { loading: tokenLoading, fn: submitTokenRequest, data: tokenData } = useFetch(generateVideoSession);
  const { loading: completeLoading, fn: submitMarkCompleted, data: completeData } = useFetch(markAppointmentCompleted);

  const toDate = (value: string | Date): Date =>
    value instanceof Date ? value : new Date(value);

  const formatTime = (dateValue: string | Date) => {
    try {
      return format(toDate(dateValue), "h:mm a");
    } catch {
      return "Invalid time";
    }
  };

  const formatDateTime = (dateValue: string | Date) => {
    try {
      return format(toDate(dateValue), "MMM d, yyyy 'at' h:mm a");
    } catch {
      return "Invalid date";
    }
  };

  const handleMarkComplete = async () => {
    if (completeLoading) return;
    if (window.confirm("Are you sure you want to mark this appointment as completed?")) {
      const formData = new FormData();
      formData.append("appointmentId", appointment.id);
      await submitMarkCompleted(formData);
    }
  };

  useEffect(() => {
    if (completeData?.success) {
      toast.success("Appointment marked as completed");
      setOpen(false);
      router.refresh();
    }
  }, [completeData, router]);

  const markCompleted = () => {
    if (userRole !== "DOCTOR" || appointment.status !== "SCHEDULED") return false;
    const now = new Date();
    const appointmentEndTime = toDate(appointment.endTime);
    return now >= appointmentEndTime;
  };

  const isAppointmentActive = () => {
    const now = new Date();
    const appointmentTime = toDate(appointment.startTime);
    const appointmentEndTime = toDate(appointment.endTime);
    return (
      (appointmentTime.getTime() - now.getTime() <= 30 * 60 * 1000 && now < appointmentTime) ||
      (now >= appointmentTime && now <= appointmentEndTime)
    );
  };

  const handleJoinVideoCall = async () => {
    if (tokenLoading) return;
    setAction("video");
    const formData = new FormData();
    formData.append("appointmentId", appointment.id);
    await submitTokenRequest(formData);
  };

  useEffect(() => {
    if (tokenData?.success) {
      router.push(
        `/video-call?sessionId=${tokenData.videoSessionId}&token=${tokenData.token}&appointmentId=${appointment.id}`
      );
    }
  }, [tokenData, appointment.id, router]);

  const handleSaveNotes = async () => {
    if (notesLoading || userRole !== "DOCTOR") return;
    const formData = new FormData();
    formData.append("appointmentId", appointment.id);
    formData.append("notes", notes);
    await submitNotes(formData);
  };

  useEffect(() => {
    if (notesData?.success) {
      toast.success("Notes saved successfully!");
      setAction(null);
      router.refresh();
    }
  }, [notesData, router]);

  const handleConfirmCancel = async () => {
    if (cancelLoading) return;
    const formData = new FormData();
    formData.append("appointmentId", appointment.id);
    if (cancelReason.trim()) {
      formData.append("cancellationReason", cancelReason.trim());
    }
    await submitCancel(formData);
  };

  useEffect(() => {
    if (cancelData?.success) {
      toast.success(
        cancelData.refundStatus === "PENDING"
          ? "Appointment cancelled. Refund is now Pending."
          : "Appointment cancelled successfully!"
      );
      setShowCancelPrompt(false);
      setOpen(false);
      router.refresh();
    }
  }, [cancelData, router]);

  const otherParty = userRole === "DOCTOR" ? appointment.patient : appointment.doctor;
  const otherPartyLabel = userRole === "DOCTOR" ? "Patient" : "Doctor";
  const otherPartyIcon =
    userRole === "DOCTOR" ? (
      <User className="h-5 w-5 text-emerald-400" />
    ) : (
      <Stethoscope className="h-5 w-5 text-emerald-400" />
    );
  const isCanceled = appointment.status === "CANCELED" || appointment.status === "CANCELLED";

  return (
    <>
      {displayCard && (
      <Card className="border-emerald-900/30 bg-muted/20 hover:border-emerald-700/40 transition-all">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col md:flex-row justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="bg-emerald-950/70 border border-emerald-800/40 rounded-full p-2.5 mt-0.5">
                {otherPartyIcon}
              </div>
              <div className="space-y-1">
                <h3 className="font-semibold text-white text-sm sm:text-base">
                  {userRole === "DOCTOR" ? otherParty?.name : `Dr. ${otherParty?.name}`}
                </h3>
                {userRole === "DOCTOR" && (
                  <p className="text-xs text-muted-foreground">
                    {otherParty && "email" in otherParty ? otherParty.email : ""}
                  </p>
                )}
                {userRole === "PATIENT" && (
                  <p className="text-xs text-emerald-400 font-medium">
                    {otherParty && "specialty" in otherParty ? otherParty.specialty : ""}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
                  <span className="flex items-center">
                    <Calendar className="h-3.5 w-3.5 mr-1 text-emerald-400" />
                    {formatDateTime(appointment.startTime)}
                  </span>
                  <span className="flex items-center">
                    <Clock className="h-3.5 w-3.5 mr-1 text-emerald-400" />
                    {formatTime(appointment.startTime)} - {formatTime(appointment.endTime)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:items-end justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {appointment.amountPaid && (
                  <Badge variant="outline" className="bg-emerald-950/40 border-emerald-800/40 text-emerald-400 text-[10px]">
                    <Banknote className="h-3 w-3 mr-1" />
                    {formatNaira(appointment.amountPaid)} {appointment.isPaid ? "• Paid" : "• Unpaid"}
                  </Badge>
                )}

                <Badge
                  variant={"outline"}
                  className={`text-[10px] ${
                    appointment.status === "COMPLETED"
                      ? "bg-emerald-900/20 border-emerald-900/30 text-emerald-400"
                      : isCanceled
                      ? "bg-red-900/20 border-red-900/30 text-red-400"
                      : "bg-amber-900/20 border-amber-900/30 text-amber-400"
                  }`}
                >
                  {appointment.status}
                </Badge>

                {isCanceled && appointment.refundStatus === "PENDING" && (
                  <Badge className="bg-amber-600 text-white text-[10px]">Refund Pending</Badge>
                )}
                {isCanceled && appointment.refundStatus === "PAID" && (
                  <Badge className="bg-emerald-600 text-white text-[10px]">Refund Paid</Badge>
                )}
              </div>

              <div className="flex gap-2 flex-wrap">
                {markCompleted() && (
                  <Button
                    size={"sm"}
                    className="bg-emerald-600 hover:bg-emerald-700 text-xs text-white"
                    disabled={completeLoading}
                    onClick={handleMarkComplete}
                  >
                    {completeLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <>
                        <CheckCircle className="h-3.5 w-3.5 mr-1" />
                        Complete
                      </>
                    )}
                  </Button>
                )}

                <Button
                  size={"sm"}
                  variant="outline"
                  className="border-emerald-800/40 text-emerald-400 hover:bg-emerald-950/40 text-xs"
                  onClick={() => setOpen(true)}
                >
                  View Details
                </Button>
              </div>
            </div>
          </div>

          {/* Inline Cancellation & Refund Status Details */}
          {isCanceled && (appointment.cancellationReason || appointment.refundStatus !== "NONE") && (
            <div className="p-3 rounded-lg bg-red-950/20 border border-red-900/30 text-xs space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-red-300 flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                  Cancelled by {appointment.cancelledBy || "System"}
                  {appointment.cancelledAt && ` on ${format(toDate(appointment.cancelledAt), "MMM d, yyyy")}`}
                </span>
                {appointment.refundStatus && appointment.refundStatus !== "NONE" && (
                  <span
                    className={`font-bold ${
                      appointment.refundStatus === "PAID" ? "text-emerald-400" : "text-amber-400"
                    }`}
                  >
                    Refund: {appointment.refundStatus}
                  </span>
                )}
              </div>
              {appointment.cancellationReason && (
                <p className="text-gray-300">
                  <strong>Reason:</strong> {appointment.cancellationReason}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
      )}

      {/* Details Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[calc(100vw-1rem)] max-w-lg max-h-[calc(100dvh-1rem)] overflow-y-auto bg-background border-emerald-900/40 text-white p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-white">Appointment Details</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {appointment.status === "SCHEDULED" ? "Manage your upcoming appointment" : "View appointment record"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs sm:text-sm">
            <div className="min-w-0 p-3.5 rounded-xl bg-muted/30 border border-muted/40 flex items-center gap-3">
              <div className="p-2 rounded-full bg-emerald-950/80 border border-emerald-800/40">
                {otherPartyIcon}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground uppercase">{otherPartyLabel}</p>
                <p className="text-white font-semibold wrap-break-word">
                  {userRole === "DOCTOR" ? otherParty?.name : `Dr. ${otherParty?.name}`}
                </p>
                <p className="text-xs text-emerald-400 break-all">
                  {otherParty &&
                    (userRole === "DOCTOR"
                      ? "email" in otherParty
                        ? otherParty.email
                        : ""
                      : "specialty" in otherParty
                      ? otherParty.specialty
                      : "")}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-muted/20 border border-muted/40">
                <p className="text-muted-foreground mb-1">Scheduled Time</p>
                <p className="text-white font-medium">{formatDateTime(appointment.startTime)}</p>
                <p className="text-emerald-400">
                  {formatTime(appointment.startTime)} - {formatTime(appointment.endTime)}
                </p>
              </div>

              <div className="p-3 rounded-lg bg-muted/20 border border-muted/40">
                <p className="text-muted-foreground mb-1">Payment & Refund</p>
                <p className="text-white font-bold">{formatNaira(appointment.amountPaid || 0)}</p>
                {isCanceled && appointment.refundStatus && appointment.refundStatus !== "NONE" ? (
                  <p className={appointment.refundStatus === "PAID" ? "text-emerald-400 font-semibold" : "text-amber-400 font-semibold"}>
                    Refund {appointment.refundStatus}
                  </p>
                ) : (
                  <p className={appointment.isPaid ? "text-emerald-400" : "text-amber-400"}>
                    {appointment.isPaid ? "Paid" : "Awaiting Payment"}
                  </p>
                )}
              </div>
            </div>

            {isCanceled && (
              <div className="p-3 rounded-lg bg-red-950/20 border border-red-900/40 space-y-1 text-xs">
                <p className="font-semibold text-red-300">
                  Cancelled by: {appointment.cancelledBy || "System"}
                </p>
                <p className="text-gray-200">
                  <strong>Reason:</strong> {appointment.cancellationReason || "No reason specified"}
                </p>
                {appointment.refundStatus && appointment.refundStatus !== "NONE" && (
                  <p className="text-amber-300 font-medium">
                    Refund Status: <strong>{appointment.refundStatus}</strong>
                    {appointment.refundUpdatedAt && ` (Updated ${format(toDate(appointment.refundUpdatedAt), "MMM d, yyyy")})`}
                  </p>
                )}
              </div>
            )}

            {appointment.patientDescription && (
              <div className="p-3 rounded-lg bg-muted/20 border border-muted/40 space-y-1">
                <h4 className="text-xs font-medium text-muted-foreground">
                  {userRole === "DOCTOR" ? "Patient Symptoms / Description" : "Your Reason for Visit"}
                </h4>
                <p className="text-white text-xs whitespace-pre-line">{appointment.patientDescription}</p>
              </div>
            )}

            {appointment.status === "SCHEDULED" && (
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-muted-foreground">Video Consultation Room</h4>
                <Button
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                  disabled={!isAppointmentActive() || action === "video" || tokenLoading}
                  onClick={handleJoinVideoCall}
                >
                  {tokenLoading || action === "video" ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Starting Video Call...
                    </>
                  ) : (
                    <>
                      <Video className="h-4 w-4 mr-2" />
                      {isAppointmentActive()
                        ? "Join Video Consultation"
                        : "Room opens 30 mins before scheduled time"}
                    </>
                  )}
                </Button>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-medium text-muted-foreground">Doctor Clinical Notes</h4>
                {userRole === "DOCTOR" && action !== "notes" && !isCanceled && (
                  <Button
                    variant={"ghost"}
                    size={"sm"}
                    onClick={() => setAction("notes")}
                    className="h-7 text-xs text-emerald-400 hover:text-emerald-300"
                  >
                    <Edit className="h-3.5 w-3.5 mr-1" />
                    {appointment.notes ? "Edit" : "Add Notes"}
                  </Button>
                )}
              </div>

              {userRole === "DOCTOR" && action === "notes" ? (
                <div className="space-y-2">
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Enter clinical findings and prescription advice..."
                    className="bg-background border-emerald-900/40 min-h-22.5 text-xs"
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant={"outline"}
                      size={"sm"}
                      onClick={() => {
                        setAction(null);
                        setNotes(appointment.notes || "");
                      }}
                      disabled={notesLoading}
                    >
                      Cancel
                    </Button>
                    <Button
                      size={"sm"}
                      onClick={handleSaveNotes}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white"
                      disabled={notesLoading}
                    >
                      {notesLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : null}
                      Save Notes
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-muted/20 border border-muted/40 min-h-15 text-xs">
                  {appointment.notes ? (
                    <p className="text-white whitespace-pre-line">{appointment.notes}</p>
                  ) : (
                    <p className="text-muted-foreground italic">No clinical notes added yet.</p>
                  )}
                </div>
              )}
            </div>

            {/* Doctor/Patient Cancellation Reason Form */}
            {showCancelPrompt && appointment.status === "SCHEDULED" && (
              <div className="p-3.5 rounded-xl bg-red-950/30 border border-red-800/50 space-y-2.5">
                <p className="text-xs font-semibold text-red-300">
                  {userRole === "DOCTOR"
                    ? "Provide cancellation reason (patient refund will be marked Pending):"
                    : "Provide reason for cancelling this appointment:"}
                </p>
                <Textarea
                  rows={2}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Emergency schedule conflict, rescheduling needed..."
                  className="bg-background border-red-900/40 text-xs"
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShowCancelPrompt(false)}
                    disabled={cancelLoading}
                    className="h-8 text-xs"
                  >
                    Keep Booking
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleConfirmCancel}
                    disabled={cancelLoading}
                    className="h-8 text-xs bg-red-600 hover:bg-red-700 text-white"
                  >
                    {cancelLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : null}
                    Confirm Cancellation
                  </Button>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2 pt-2 border-t border-muted/30">
            {appointment.status === "SCHEDULED" && !showCancelPrompt && (
              <Button
                variant={"outline"}
                size={"sm"}
                onClick={() => setShowCancelPrompt(true)}
                className="border-red-900/40 text-red-400 hover:bg-red-950/30 text-xs"
                disabled={cancelLoading}
              >
                <X className="h-3.5 w-3.5 mr-1" />
                Cancel Appointment
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AppointmentCard;
