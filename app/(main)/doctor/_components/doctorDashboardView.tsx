"use client";

import React, { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AppointmentCard from "@/components/appointmentCard";
import JoinAppointmentButton from "@/components/joinAppointmentButton";
import AvailabilitySetting from "./availabilitySetting";
import {
  ArrowDownToLine,
  Banknote,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  LayoutGrid,
  Loader2,
  ShieldCheck,
  Stethoscope,
  Table as TableIcon,
  User,
  Video,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { calculateWithdrawalBreakdown, formatNaira } from "@/lib/types";
import { updateDoctorFee } from "@/actions/user";
import { requestWithdrawalAction } from "@/actions/withdrawal";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import type {
  AppointmentRecord,
  TransactionRecord,
  WithdrawalRecord,
} from "@/lib/types";

interface DoctorDashboardViewProps {
  doctor: {
    id: string;
    name: string | null;
    email: string;
    imageUrl: string | null;
    specialty: string | null;
    experience: number | null;
    description: string | null;
    credentialUrl: string | null;
    consultationFee: number;
    totalEarnings: number;
    availableBalance: number;
    verificationStatus: string | null;
    transactions: TransactionRecord[];
    withdrawals: WithdrawalRecord[];
  };
  appointments: AppointmentRecord[];
  slots: {
    id: string;
    startTime: string;
    endTime: string;
  }[];
}

export const DoctorDashboardView: React.FC<DoctorDashboardViewProps> = ({
  doctor,
  appointments,
  slots,
}) => {
  const router = useRouter();
  const [filter, setFilter] = useState<"ALL" | "UPCOMING" | "COMPLETED" | "CANCELED">("UPCOMING");
  const [clockNow, setClockNow] = useState(() => Date.now());
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentRecord | null>(null);

  const [feeInput, setFeeInput] = useState(doctor.consultationFee.toString());
  const [savingFee, setSavingFee] = useState(false);

  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);

  const breakdown = calculateWithdrawalBreakdown(Number(withdrawAmount) || 0);

  useEffect(() => {
    const interval = setInterval(() => setClockNow(Date.now()), 15_000);
    return () => clearInterval(interval);
  }, []);

  const upcomingAppointments = appointments.filter(
    (a) => a.status === "SCHEDULED" && new Date(a.endTime).getTime() > clockNow
  );
  const completedAppointments = appointments.filter(
    (a) => a.status === "COMPLETED" || (a.status === "SCHEDULED" && new Date(a.endTime).getTime() <= clockNow)
  );

  const activeNow = upcomingAppointments.find((a) => {
    const start = new Date(a.startTime).getTime();
    const end = new Date(a.endTime).getTime();
    return clockNow >= start - 5 * 60 * 1000 && clockNow <= end;
  });

  const filteredAppointments = appointments.filter((a) => {
    if (filter === "UPCOMING") return a.status === "SCHEDULED" && new Date(a.endTime).getTime() > clockNow;
    if (filter === "COMPLETED") return a.status === "COMPLETED" || (a.status === "SCHEDULED" && new Date(a.endTime).getTime() <= clockNow);
    if (filter === "CANCELED") return a.status === "CANCELED";
    return true;
  });

  const handleSaveFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingFee) return;
    setSavingFee(true);
    try {
      const formData = new FormData();
      formData.append("consultationFee", feeInput);
      const res = await updateDoctorFee(formData);
      if (res.success) {
        toast.success(`Consultation fee updated to ${formatNaira(res.consultationFee)}`);
        router.refresh();
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update fee");
    } finally {
      setSavingFee(false);
    }
  };

  const handleRequestWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (withdrawing) return;

    const reqAmt = Number(withdrawAmount);
    if (!reqAmt || reqAmt < 1000) {
      toast.error("Minimum withdrawal amount is ₦1,000");
      return;
    }

    if (reqAmt > doctor.availableBalance) {
      toast.error("Requested amount exceeds your available balance");
      return;
    }

    setWithdrawing(true);
    try {
      const formData = new FormData();
      formData.append("amount", withdrawAmount);
      formData.append("bankName", bankName.trim());
      formData.append("accountNumber", accountNumber.trim());
      formData.append("accountName", accountName.trim());

      const res = await requestWithdrawalAction(formData);
      if (res.success) {
        toast.success(res.message);
        setWithdrawAmount("");
        setBankName("");
        setAccountNumber("");
        setAccountName("");
        router.refresh();
      } else {
        toast.error(res.message || "Withdrawal failed");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error requesting withdrawal");
    } finally {
      setWithdrawing(false);
    }
  };

  const pendingWithdrawalsCount = doctor.withdrawals.filter(
    (w) => w.status === "PENDING"
  ).length;

  return (
    <div className="container mx-auto px-3 sm:px-6 max-w-7xl pt-20 sm:pt-24 pb-16 space-y-6">
      {/* Doctor Profile Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-r from-emerald-950/70 via-muted/50 to-emerald-950/70 border border-emerald-800/40 p-5 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              {doctor.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={doctor.imageUrl}
                  alt={doctor.name || "Doctor"}
                  className="w-full h-full object-cover rounded-2xl"
                />
              ) : (
                <Stethoscope className="h-7 w-7" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-3xl font-extrabold text-white truncate">
                  Dr. {doctor.name || "Practitioner"}
                </h1>
                <Badge className="bg-emerald-600 text-white text-[10px] flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" /> Verified
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-emerald-400 mt-1 font-medium">
                {doctor.specialty || "General Medicine"} • {doctor.experience || 0} Yrs Exp.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-background/80 border border-emerald-800/40 shadow-sm">
              <p className="text-[10px] text-muted-foreground uppercase font-semibold">Consultation Fee</p>
              <p className="text-lg sm:text-xl font-bold text-emerald-400">
                {formatNaira(doctor.consultationFee)}
              </p>
            </div>

            <div className="px-4 py-2 rounded-xl bg-background/80 border border-emerald-800/40 shadow-sm">
              <p className="text-[10px] text-muted-foreground uppercase font-semibold">Available Payout</p>
              <p className="text-lg sm:text-xl font-bold text-white">
                {formatNaira(doctor.availableBalance)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Active Consultation Alert */}
      {activeNow && (
        <Card className="border-2 border-emerald-500 bg-linear-to-r from-emerald-950/90 to-background shadow-2xl">
          <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-full bg-emerald-500 text-black shrink-0">
                <Video className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white">
                  Consultation {clockNow < new Date(activeNow.startTime).getTime() ? "Starting Soon" : "Live"}
                </h3>
                <p className="text-xs sm:text-sm text-gray-300">
                  Patient: <strong>{activeNow.patient?.name}</strong> •{" "}
                  {format(new Date(activeNow.startTime), "h:mm a")}
                </p>
              </div>
            </div>

            <JoinAppointmentButton
              appointmentId={activeNow.id}
              label="Join Video Room"
              className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-black font-bold h-10 px-5"
            />
          </CardContent>
        </Card>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="border-emerald-900/30 bg-muted/20">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] sm:text-xs text-muted-foreground uppercase font-semibold">Upcoming</p>
              <p className="text-xl sm:text-2xl font-bold text-white mt-1">{upcomingAppointments.length}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-950/60 text-emerald-400">
              <Calendar className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-900/30 bg-muted/20">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] sm:text-xs text-muted-foreground uppercase font-semibold">Completed</p>
              <p className="text-xl sm:text-2xl font-bold text-white mt-1">{completedAppointments.length}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-950/60 text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-900/30 bg-muted/20">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] sm:text-xs text-muted-foreground uppercase font-semibold">Total Earned</p>
              <p className="text-lg sm:text-2xl font-bold text-emerald-400 mt-1">
                {formatNaira(doctor.totalEarnings)}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-950/60 text-emerald-400">
              <Banknote className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-900/30 bg-muted/20">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] sm:text-xs text-muted-foreground uppercase font-semibold">Withdrawable</p>
              <p className="text-lg sm:text-2xl font-bold text-white mt-1">
                {formatNaira(doctor.availableBalance)}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-950/60 text-emerald-400">
              <Wallet className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Mobile Scrollable Tabs */}
      <Tabs defaultValue="appointments" className="space-y-6">
        <div className="overflow-x-auto pb-1 -mx-3 px-3 sm:mx-0 sm:px-0">
          <TabsList className="bg-muted/30 border border-emerald-900/30 p-1.5 rounded-xl h-auto inline-flex min-w-full sm:w-auto gap-1">
            <TabsTrigger
              value="appointments"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <Calendar className="h-4 w-4" />
              <span>Consultations</span>
              {upcomingAppointments.length > 0 && (
                <Badge className="ml-0.5 bg-emerald-500 text-black text-[10px] px-1.5 py-0 h-4">
                  {upcomingAppointments.length}
                </Badge>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="availability"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <Clock className="h-4 w-4" />
              <span>Availability</span>
            </TabsTrigger>

            <TabsTrigger
              value="earnings"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <Wallet className="h-4 w-4" />
              <span>Earnings &amp; Withdrawals</span>
              {pendingWithdrawalsCount > 0 && (
                <Badge className="ml-0.5 bg-amber-500 text-black text-[10px] px-1.5 py-0 h-4">
                  {pendingWithdrawalsCount}
                </Badge>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="profile"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <User className="h-4 w-4" />
              <span>Fee & Profile</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* 1. CONSULTATIONS TAB (Table & Cards) */}
        <TabsContent value="appointments" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 bg-muted/20 p-1 rounded-lg border border-emerald-900/30">
              {(["UPCOMING", "COMPLETED", "CANCELED", "ALL"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
                    filter === f ? "bg-emerald-600 text-white" : "text-muted-foreground hover:text-white"
                  }`}
                >
                  {f.charAt(0) + f.slice(1).toLowerCase()}
                </button>
              ))}
            </div>

            <div className="flex bg-muted/30 p-1 rounded-lg border border-emerald-900/30 self-start sm:self-center">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`px-2.5 py-1 text-xs rounded-md flex items-center gap-1 font-medium ${
                  viewMode === "table" ? "bg-emerald-600 text-white" : "text-muted-foreground"
                }`}
              >
                <TableIcon className="h-3.5 w-3.5" /> Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`px-2.5 py-1 text-xs rounded-md flex items-center gap-1 font-medium ${
                  viewMode === "cards" ? "bg-emerald-600 text-white" : "text-muted-foreground"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Cards
              </button>
            </div>
          </div>

          {filteredAppointments.length === 0 ? (
            <Card className="border-emerald-900/20 bg-muted/10 p-10 text-center text-sm text-muted-foreground">
              No {filter.toLowerCase()} consultations found.
            </Card>
          ) : viewMode === "table" ? (
            <>
              {/* Mobile Responsive Cards */}
              <div className="space-y-3 md:hidden">
                {filteredAppointments.map((apt) => (
                  <Card key={apt.id} className="border-emerald-900/30 bg-muted/20">
                    <CardContent className="p-4 space-y-3 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-white text-sm">{apt.patient?.name || "Patient"}</p>
                          <p className="text-muted-foreground">{apt.patient?.email}</p>
                        </div>
                        <Badge
                          variant="outline"
                          className={`text-[10px] ${
                            apt.status === "COMPLETED" ||
                            (apt.status === "SCHEDULED" && new Date(apt.endTime).getTime() <= clockNow)
                              ? "text-emerald-400 border-emerald-800/40"
                              : ""
                          }`}
                        >
                          {apt.status === "SCHEDULED" && new Date(apt.endTime).getTime() <= clockNow
                            ? "COMPLETED"
                            : apt.status}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between text-gray-300 pt-1 border-t border-emerald-950/50">
                        <span>{format(new Date(apt.startTime), "MMM d, yyyy • h:mm a")}</span>
                        <span className="font-bold text-emerald-400">
                          {formatNaira(apt.amountPaid || doctor.consultationFee)}
                        </span>
                      </div>

                      {apt.status === "CANCELED" && (
                        <div className="p-2 rounded-lg bg-amber-950/20 border border-amber-900/40 flex items-center justify-between">
                          <span className="text-gray-300">{apt.cancellationReason || "Cancelled"}</span>
                          {apt.refundStatus && apt.refundStatus !== "NONE" && (
                            <Badge className={apt.refundStatus === "PAID" ? "bg-emerald-600 text-white text-[10px]" : "bg-amber-600 text-white text-[10px]"}>
                              Refund {apt.refundStatus}
                            </Badge>
                          )}
                        </div>
                      )}

                      <div className="flex gap-2 pt-1">
                        {apt.status === "SCHEDULED" &&
                          new Date(apt.endTime).getTime() > clockNow &&
                          apt.videoSessionId &&
                          apt.videoSessionToken && (
                          <Button asChild size="sm" className="flex-1 h-8 bg-emerald-600 hover:bg-emerald-700 text-white text-xs">
                            <Link href={`/video-call?sessionId=${apt.videoSessionId}&token=${apt.videoSessionToken}&appointmentId=${apt.id}`}>
                              <Video className="h-3.5 w-3.5 mr-1.5" /> Join Video
                            </Link>
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedAppointment(apt)}
                          className="flex-1 h-8 text-xs border-emerald-700/40 text-emerald-400"
                        >
                          Manage
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Desktop Table */}
              <Card className="hidden md:block border-emerald-900/30 bg-muted/20 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-emerald-900/40 bg-muted/40 text-muted-foreground text-[11px] uppercase">
                        <th className="py-3 px-4 font-semibold">Patient</th>
                        <th className="py-3 px-4 font-semibold">Date &amp; Time</th>
                        <th className="py-3 px-4 font-semibold">Fee</th>
                        <th className="py-3 px-4 font-semibold">Status &amp; Refund</th>
                        <th className="py-3 px-4 font-semibold">Cancellation Reason</th>
                        <th className="py-3 px-4 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-900/20">
                      {filteredAppointments.map((apt) => (
                        <tr key={apt.id} className="hover:bg-muted/20 transition-colors">
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <p className="font-semibold text-white">{apt.patient?.name || "Patient"}</p>
                            <p className="text-[11px] text-muted-foreground">{apt.patient?.email}</p>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-xs text-gray-300">
                            <p>{format(new Date(apt.startTime), "MMM d, yyyy")}</p>
                            <p className="text-muted-foreground">
                              {format(new Date(apt.startTime), "h:mm a")} - {format(new Date(apt.endTime), "h:mm a")}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap font-bold text-emerald-400">
                            {formatNaira(apt.amountPaid || doctor.consultationFee)}
                            <span className="block text-[10px] font-normal text-muted-foreground">
                              {apt.isPaid ? "Paid" : "Pending"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap space-y-1">
                            <Badge variant="outline" className="text-[10px] block w-fit">
                              {apt.status === "SCHEDULED" && new Date(apt.endTime).getTime() <= clockNow
                                ? "COMPLETED"
                                : apt.status}
                            </Badge>
                            {apt.status === "CANCELED" && apt.refundStatus === "PENDING" && (
                              <Badge className="bg-amber-600 text-white text-[10px] block w-fit">
                                Refund Pending
                              </Badge>
                            )}
                            {apt.status === "CANCELED" && apt.refundStatus === "PAID" && (
                              <Badge className="bg-emerald-600 text-white text-[10px] block w-fit">
                                Refund Paid
                              </Badge>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-xs max-w-xs text-gray-300">
                            {apt.status === "CANCELED" ? apt.cancellationReason || "Cancelled" : "—"}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {apt.status === "SCHEDULED" &&
                                new Date(apt.endTime).getTime() > clockNow &&
                                apt.videoSessionId &&
                                apt.videoSessionToken && (
                                <Button asChild size="sm" className="h-7 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white">
                                  <Link href={`/video-call?sessionId=${apt.videoSessionId}&token=${apt.videoSessionToken}&appointmentId=${apt.id}`}>
                                    <Video className="h-3 w-3 mr-1" /> Video
                                  </Link>
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedAppointment(apt)}
                                className="h-7 text-xs border-emerald-700/40 text-emerald-400"
                              >
                                Manage
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          ) : (
            <div className="space-y-4">
              {filteredAppointments.map((apt) => (
                <AppointmentCard key={apt.id} appointment={apt} userRole="DOCTOR" />
              ))}
            </div>
          )}
          {selectedAppointment && (
            <AppointmentCard
              appointment={selectedAppointment}
              userRole="DOCTOR"
              displayCard={false}
              open
              onOpenChange={(open) => {
                if (!open) setSelectedAppointment(null);
              }}
            />
          )}
        </TabsContent>

        {/* 2. AVAILABILITY TAB */}
        <TabsContent value="availability">
          <AvailabilitySetting slots={slots} />
        </TabsContent>

        {/* 3. EARNINGS & WITHDRAWALS TAB (5% Platform Deduction) */}
        <TabsContent value="earnings" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1 border-emerald-900/40 bg-muted/20">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                  <ArrowDownToLine className="h-5 w-5 text-emerald-400" />
                  Request Withdrawal
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Available Balance:{" "}
                  <strong className="text-emerald-400">{formatNaira(doctor.availableBalance)}</strong>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleRequestWithdrawal} className="space-y-3.5">
                  <div className="space-y-1">
                    <Label className="text-xs text-gray-300">Withdrawal Amount (₦)</Label>
                    <Input
                      type="number"
                      min="1000"
                      max={doctor.availableBalance}
                      required
                      placeholder="e.g. 50000"
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      className="bg-background/80 border-emerald-900/40 text-sm"
                    />
                  </div>

                  {Number(withdrawAmount) > 0 && (
                    <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-800/40 space-y-2 text-xs">
                      <p className="font-semibold text-emerald-300 uppercase text-[10px]">
                        Payout Breakdown (5% Platform Fee)
                      </p>
                      <div className="flex justify-between text-gray-300">
                        <span>Requested Amount:</span>
                        <span>{formatNaira(breakdown.requestedAmount)}</span>
                      </div>
                      <div className="flex justify-between text-amber-400">
                        <span>Platform Fee (5% deducted):</span>
                        <span>-{formatNaira(breakdown.platformFee)}</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-emerald-800/40 font-bold text-sm text-emerald-400">
                        <span>You Will Receive (95%):</span>
                        <span>{formatNaira(breakdown.netAmount)}</span>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <Label className="text-xs text-gray-300">Bank Name</Label>
                    <Input
                      required
                      placeholder="e.g. GTBank / Access Bank"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="bg-background/80 border-emerald-900/40 text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs text-gray-300">Account Number</Label>
                    <Input
                      required
                      placeholder="0123456789"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      className="bg-background/80 border-emerald-900/40 text-sm font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs text-gray-300">Account Name</Label>
                    <Input
                      required
                      placeholder="Dr. John Doe"
                      value={accountName}
                      onChange={(e) => setAccountName(e.target.value)}
                      className="bg-background/80 border-emerald-900/40 text-sm"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={withdrawing || doctor.availableBalance < 1000}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                  >
                    {withdrawing ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      `Withdraw ${Number(withdrawAmount) > 0 ? formatNaira(breakdown.netAmount) : "Funds"}`
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2 border-emerald-900/40 bg-muted/20 overflow-hidden">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-emerald-400" />
                  Withdrawal Requests History
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  5% platform fee is deducted automatically upon request.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {doctor.withdrawals && doctor.withdrawals.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-y border-emerald-900/30 bg-muted/40 text-muted-foreground text-[11px] uppercase">
                          <th className="py-3 px-4 font-semibold">Date</th>
                          <th className="py-3 px-4 font-semibold">Bank Account</th>
                          <th className="py-3 px-4 font-semibold">Requested</th>
                          <th className="py-3 px-4 font-semibold">5% Fee</th>
                          <th className="py-3 px-4 font-semibold">You Receive</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-emerald-900/20">
                        {doctor.withdrawals.map((w) => (
                          <tr key={w.id} className="hover:bg-muted/20">
                            <td className="py-3 px-4 whitespace-nowrap text-xs text-gray-300">
                              {format(new Date(w.createdAt), "MMM d, yyyy")}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-xs">
                              <p className="font-semibold text-white">{w.bankName}</p>
                              <p className="text-muted-foreground font-mono">{w.accountNumber}</p>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-gray-300">
                              {formatNaira(w.requestedAmount)}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-amber-400">
                              -{formatNaira(w.platformFee)}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap font-bold text-emerald-400">
                              {formatNaira(w.netAmount)}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <Badge
                                variant="outline"
                                className={`text-[10px] ${
                                  w.status === "PAID"
                                    ? "text-emerald-400 border-emerald-700/40"
                                    : w.status === "REJECTED"
                                    ? "text-red-400 border-red-700/40"
                                    : "text-amber-400 border-amber-700/40"
                                }`}
                              >
                                {w.status}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-10 text-center text-xs text-muted-foreground">
                    No withdrawal requests submitted yet.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 4. PROFILE & FEE SETTINGS */}
        <TabsContent value="profile" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border-emerald-900/30 bg-muted/20">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                  <Banknote className="h-5 w-5 text-emerald-400" />
                  Set Consultation Fee
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Displayed on your public profile card and charged when patients book.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveFee} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-gray-300">Consultation Rate (₦)</Label>
                    <Input
                      type="number"
                      min="1000"
                      step="500"
                      required
                      value={feeInput}
                      onChange={(e) => setFeeInput(e.target.value)}
                      className="bg-background/80 border-emerald-900/40 text-base font-bold text-emerald-400"
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={savingFee}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                  >
                    {savingFee ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                    Update Consultation Fee
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="border-emerald-900/30 bg-muted/20">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                  <Stethoscope className="h-5 w-5 text-emerald-400" />
                  Clinical Profile Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs sm:text-sm">
                <div className="flex justify-between py-2 border-b border-muted/30">
                  <span className="text-muted-foreground">Specialty:</span>
                  <strong className="text-white">{doctor.specialty}</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-muted/30">
                  <span className="text-muted-foreground">Experience:</span>
                  <strong className="text-white">{doctor.experience} Years</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-muted/30">
                  <span className="text-muted-foreground">Credentials:</span>
                  {doctor.credentialUrl ? (
                    <a
                      href={doctor.credentialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-400 hover:underline flex items-center gap-1"
                    >
                      View Document <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="text-muted-foreground">None</span>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DoctorDashboardView;
