"use client";

import React, { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import PendingDoctors from "./pendingDoctors";
import { DoctorCertificateModal } from "./certificatePreview";
import { Input } from "@/components/ui/input";
import {
  AlertTriangle,
  Banknote,
  Calendar,
  Check,
  Clock,
  FileCheck2,
  Loader2,
  RotateCcw,
  Search,
  ShieldCheck,
  Stethoscope,
  Users,
  Video,
  Wallet,
  X,
} from "lucide-react";
import { format } from "date-fns";
import { formatNaira } from "@/lib/types";
import {
  updateAppointmentRefundStatusAction,
  updateDoctorsActiveStatus,
  updateWithdrawalStatusAction,
} from "@/actions/admin";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import type {
  AppointmentRecord,
  DoctorSummary,
  PatientSummary,
  WithdrawalRecord,
} from "@/lib/types";

interface AdminDashboardViewProps {
  stats: {
    totalPatients: number;
    verifiedDoctors: number;
    pendingDoctors: number;
    totalAppointments: number;
    completedAppointments: number;
    pendingRefundsCount?: number;
    platformRevenue: number;
    totalPayouts: number;
    totalWithdrawalRequests: number;
  };
  pendingDoctors: DoctorSummary[];
  verifiedDoctors: DoctorSummary[];
  patients: PatientSummary[];
  appointments: AppointmentRecord[];
  withdrawals: WithdrawalRecord[];
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  stats,
  pendingDoctors,
  verifiedDoctors,
  patients,
  appointments,
  withdrawals,
}) => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("pending");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [verifiedSearch, setVerifiedSearch] = useState("");
  const [inspectedDoctor, setInspectedDoctor] = useState<DoctorSummary | null>(null);

  const filteredVerifiedDoctors = verifiedDoctors.filter((doc) => {
    const query = verifiedSearch.trim().toLowerCase();
    if (!query) return true;
    return (
      (doc.name?.toLowerCase().includes(query) ?? false) ||
      (doc.specialty?.toLowerCase().includes(query) ?? false) ||
      doc.email.toLowerCase().includes(query)
    );
  });

  const refundAppointments = appointments.filter(
    (apt) => apt.status === "CANCELED" && apt.refundStatus && apt.refundStatus !== "NONE"
  );
  const pendingWithdrawalsCount = withdrawals.filter((w) => w.status === "PENDING").length;

  const handleWithdrawalUpdate = async (withdrawalId: string, status: "PAID" | "REJECTED") => {
    if (processingId) return;
    if (!window.confirm(`Confirm marking this withdrawal as ${status}?`)) return;

    setProcessingId(withdrawalId);
    try {
      const formData = new FormData();
      formData.append("withdrawalId", withdrawalId);
      formData.append("status", status);
      const res = await updateWithdrawalStatusAction(formData);
      if (res.success) {
        toast.success(`Withdrawal marked as ${status}`);
        router.refresh();
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update withdrawal");
    } finally {
      setProcessingId(null);
    }
  };

  const handleRefundStatusUpdate = async (appointmentId: string, refundStatus: "PAID" | "PENDING") => {
    if (processingId) return;
    if (!window.confirm(`Update patient refund status to ${refundStatus}?`)) return;

    setProcessingId(appointmentId);
    try {
      const formData = new FormData();
      formData.append("appointmentId", appointmentId);
      formData.append("refundStatus", refundStatus);
      const res = await updateAppointmentRefundStatusAction(formData);
      if (res.success) {
        toast.success(`Refund status updated to ${refundStatus}!`);
        router.refresh();
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update refund status");
    } finally {
      setProcessingId(null);
    }
  };

  const handleSuspendDoctor = async (doctorId: string, name: string) => {
    if (processingId) return;
    if (!window.confirm(`Suspend Dr. ${name}?`)) return;

    setProcessingId(doctorId);
    try {
      const formData = new FormData();
      formData.append("doctorId", doctorId);
      formData.append("suspend", "true");
      const res = await updateDoctorsActiveStatus(formData);
      if (res.success) {
        toast.success(`Suspended Dr. ${name}`);
        router.refresh();
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to suspend doctor");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="container mx-auto px-3 sm:px-6 max-w-7xl space-y-6">
      {/* Admin Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-r from-emerald-950/80 via-muted/60 to-emerald-950/80 border border-emerald-800/40 p-5 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <ShieldCheck className="h-7 w-7 sm:h-8 sm:w-8" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-3xl font-extrabold text-white">Platform Administration</h1>
                <Badge className="bg-emerald-600 text-white text-[10px]">Executive Suite</Badge>
              </div>
              <p className="text-muted-foreground text-xs sm:text-sm mt-1">
                Manage doctors, patients, bookings, 5% withdrawal payouts, and cancellation refunds.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-background/80 border border-emerald-800/40 shadow-sm">
              <p className="text-[10px] text-muted-foreground uppercase font-semibold">5% Fee Revenue</p>
              <p className="text-lg sm:text-xl font-bold text-emerald-400">
                {formatNaira(stats.platformRevenue)}
              </p>
            </div>
            <div className="px-4 py-2 rounded-xl bg-background/80 border border-emerald-800/40 shadow-sm">
              <p className="text-[10px] text-muted-foreground uppercase font-semibold">Pending Refunds</p>
              <p className="text-lg sm:text-xl font-bold text-amber-400">
                {stats.pendingRefundsCount || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="border-emerald-900/30 bg-muted/20">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] sm:text-xs text-muted-foreground uppercase font-semibold">Pending Docs</p>
              <p className="text-xl sm:text-2xl font-bold text-amber-400 mt-1">{stats.pendingDoctors}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-950/40 text-amber-400">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-900/30 bg-muted/20">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] sm:text-xs text-muted-foreground uppercase font-semibold">Active Docs</p>
              <p className="text-xl sm:text-2xl font-bold text-emerald-400 mt-1">{stats.verifiedDoctors}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-950/60 text-emerald-400">
              <Stethoscope className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-900/30 bg-muted/20">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] sm:text-xs text-muted-foreground uppercase font-semibold">Patients</p>
              <p className="text-xl sm:text-2xl font-bold text-white mt-1">{stats.totalPatients}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-950/60 text-emerald-400">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-900/30 bg-muted/20">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] sm:text-xs text-muted-foreground uppercase font-semibold">Consultations</p>
              <p className="text-xl sm:text-2xl font-bold text-white mt-1">{stats.totalAppointments}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-950/60 text-emerald-400">
              <Video className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Mobile Scrollable Tab Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="overflow-x-auto pb-1 -mx-3 px-3 sm:mx-0 sm:px-0">
          <TabsList className="bg-muted/30 border border-emerald-900/30 p-1.5 rounded-xl h-auto inline-flex min-w-full sm:w-auto gap-1">
            <TabsTrigger
              value="pending"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <Clock className="h-4 w-4" />
              <span>Approvals</span>
              {stats.pendingDoctors > 0 && (
                <Badge className="ml-0.5 bg-amber-500 text-black text-[10px] px-1.5 py-0 h-4">
                  {stats.pendingDoctors}
                </Badge>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="doctors"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <Stethoscope className="h-4 w-4" />
              <span>Doctors ({verifiedDoctors.length})</span>
            </TabsTrigger>

            <TabsTrigger
              value="patients"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <Users className="h-4 w-4" />
              <span>Patients ({patients.length})</span>
            </TabsTrigger>

            <TabsTrigger
              value="appointments"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <Calendar className="h-4 w-4" />
              <span>Appointments ({appointments.length})</span>
            </TabsTrigger>

            <TabsTrigger
              value="refunds"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Refunds</span>
              {(stats.pendingRefundsCount || 0) > 0 && (
                <Badge className="ml-0.5 bg-amber-500 text-black text-[10px] px-1.5 py-0 h-4">
                  {stats.pendingRefundsCount}
                </Badge>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="withdrawals"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <Wallet className="h-4 w-4" />
              <span>Withdrawals ({withdrawals.length})</span>
              {pendingWithdrawalsCount > 0 && (
                <Badge className="ml-0.5 bg-amber-500 text-black text-[10px] px-1.5 py-0 h-4">
                  {pendingWithdrawalsCount}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
        </div>

        {/* 1. PENDING DOCTORS */}
        <TabsContent value="pending">
          <PendingDoctors doctors={pendingDoctors} />
        </TabsContent>

        {/* 2. DOCTORS TABULAR VIEW */}
        <TabsContent value="doctors">
          <Card className="border-emerald-900/30 bg-muted/20 overflow-hidden">
            <CardHeader>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-lg font-bold text-white">Verified Doctors Directory</CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">
                    Overview of certified practitioners, consultation fees, gross earnings, and stored certificates.
                  </CardDescription>
                </div>
                <div className="relative w-full md:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Filter by name, specialty, or email..."
                    value={verifiedSearch}
                    onChange={(e) => setVerifiedSearch(e.target.value)}
                    className="pl-9 h-9 bg-background/80 border-emerald-900/40 text-xs sm:text-sm"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-emerald-900/20 md:hidden">
                {filteredVerifiedDoctors.length === 0 ? (
                  <p className="py-8 px-4 text-center text-xs text-muted-foreground">
                    {verifiedSearch ? "No verified doctors match your search." : "No verified doctors yet."}
                  </p>
                ) : (
                  filteredVerifiedDoctors.map((doc) => (
                    <div key={doc.id} className="p-4 space-y-2.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-white">Dr. {doc.name}</p>
                          <p className="text-emerald-400">{doc.specialty} • {doc.experience} yrs</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setInspectedDoctor(doc)}
                            className="h-7 text-xs border-emerald-800/40 text-emerald-300"
                          >
                            <FileCheck2 className="h-3.5 w-3.5 mr-1" />
                            Certificate
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={processingId === doc.id}
                            onClick={() => handleSuspendDoctor(doc.id, doc.name || "Specialist")}
                            className="h-7 text-xs border-red-900/40 text-red-400"
                          >
                            Suspend
                          </Button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-gray-300 pt-1">
                        <span>Fee: <strong className="text-white">{formatNaira(doc.consultationFee ?? 10000)}</strong></span>
                        <span>Earned: <strong className="text-emerald-400">{formatNaira(doc.totalEarnings ?? 0)}</strong></span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-y border-emerald-900/30 bg-muted/40 text-muted-foreground text-[11px] uppercase">
                      <th className="py-3 px-4 font-semibold">Doctor</th>
                      <th className="py-3 px-4 font-semibold">Specialty & Exp.</th>
                      <th className="py-3 px-4 font-semibold">Set Fee</th>
                      <th className="py-3 px-4 font-semibold">Gross Earnings</th>
                      <th className="py-3 px-4 font-semibold">Bookings</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-900/20">
                    {filteredVerifiedDoctors.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-muted-foreground">
                          {verifiedSearch ? "No verified doctors match your search." : "No verified doctors yet."}
                        </td>
                      </tr>
                    ) : (
                      filteredVerifiedDoctors.map((doc) => (
                        <tr key={doc.id} className="hover:bg-muted/20">
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <p className="font-semibold text-white">Dr. {doc.name}</p>
                            <p className="text-[11px] text-muted-foreground">{doc.email}</p>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <p className="text-emerald-400 font-medium">{doc.specialty}</p>
                            <p className="text-[11px] text-muted-foreground">{doc.experience} yrs</p>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap font-bold text-white">
                            {formatNaira(doc.consultationFee ?? 10000)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap font-bold text-emerald-400">
                            {formatNaira(doc.totalEarnings ?? 0)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-gray-300">
                            {doc.doctorAppointments?.length || 0}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-right">
                            <div className="inline-flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setInspectedDoctor(doc)}
                                className="h-7 text-xs border-emerald-800/40 text-emerald-300 hover:bg-emerald-950/40"
                              >
                                <FileCheck2 className="h-3.5 w-3.5 mr-1.5" />
                                View Certificate
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={processingId === doc.id}
                                onClick={() => handleSuspendDoctor(doc.id, doc.name || "Specialist")}
                                className="h-7 text-xs border-red-900/40 text-red-400 hover:bg-red-950/30"
                              >
                                Suspend
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 3. PATIENTS TABULAR VIEW */}
        <TabsContent value="patients">
          <Card className="border-emerald-900/30 bg-muted/20 overflow-hidden">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-white">Registered Patients</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Tabular registry of patients and their booking activity.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-emerald-900/20 md:hidden">
                {patients.length === 0 ? (
                  <p className="py-8 px-4 text-center text-xs text-muted-foreground">
                    No patients registered yet.
                  </p>
                ) : (
                  patients.map((p) => (
                    <div key={p.id} className="p-4 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-white">{p.name || "Unnamed Patient"}</p>
                        <Badge variant="outline" className="text-[10px] text-emerald-400 border-emerald-800/40">
                          {p.patientAppointments?.length || 0} bookings
                        </Badge>
                      </div>
                      <p className="text-gray-300">{p.email}</p>
                      <p className="text-muted-foreground">
                        {p.phone || "No phone"} • Joined {format(new Date(p.createdAt), "MMM d, yyyy")}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-y border-emerald-900/30 bg-muted/40 text-muted-foreground text-[11px] uppercase">
                      <th className="py-3 px-4 font-semibold">Patient Name</th>
                      <th className="py-3 px-4 font-semibold">Contact Email</th>
                      <th className="py-3 px-4 font-semibold">Phone</th>
                      <th className="py-3 px-4 font-semibold">Bookings</th>
                      <th className="py-3 px-4 font-semibold">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-900/20">
                    {patients.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-muted-foreground">
                          No patients registered yet.
                        </td>
                      </tr>
                    ) : (
                      patients.map((p) => (
                        <tr key={p.id} className="hover:bg-muted/20">
                          <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-white">
                            {p.name || "Unnamed Patient"}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-gray-300">{p.email}</td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-muted-foreground">
                            {p.phone || "—"}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-emerald-400 font-bold">
                            {p.patientAppointments?.length || 0}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-xs text-muted-foreground">
                            {format(new Date(p.createdAt), "MMM d, yyyy")}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 4. APPOINTMENTS TABULAR VIEW */}
        <TabsContent value="appointments">
          <Card className="border-emerald-900/30 bg-muted/20 overflow-hidden">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-white">All Appointments &amp; Payments</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Real-time log of consultation bookings, cancellations, and refund tracking.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-emerald-900/20 md:hidden">
                {appointments.length === 0 ? (
                  <p className="py-8 px-4 text-center text-xs text-muted-foreground">
                    No appointments recorded yet.
                  </p>
                ) : (
                  appointments.map((apt) => (
                    <div key={apt.id} className="p-4 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-white">{apt.patient?.name}</p>
                          <p className="text-emerald-400">Dr. {apt.doctor?.name} • {apt.doctor?.specialty}</p>
                        </div>
                        <Badge variant="outline" className="text-[10px]">
                          {apt.status}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-gray-300">
                        <span>{format(new Date(apt.startTime), "MMM d, yyyy h:mm a")}</span>
                        <strong className="text-white">{formatNaira(apt.amountPaid || apt.doctor?.consultationFee || 0)}</strong>
                      </div>
                      {apt.refundStatus && apt.refundStatus !== "NONE" && (
                        <Badge className={apt.refundStatus === "PAID" ? "bg-emerald-600 text-white text-[10px]" : "bg-amber-600 text-white text-[10px]"}>
                          Refund {apt.refundStatus}
                        </Badge>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-y border-emerald-900/30 bg-muted/40 text-muted-foreground text-[11px] uppercase">
                      <th className="py-3 px-4 font-semibold">Patient</th>
                      <th className="py-3 px-4 font-semibold">Doctor</th>
                      <th className="py-3 px-4 font-semibold">Scheduled Time</th>
                      <th className="py-3 px-4 font-semibold">Amount</th>
                      <th className="py-3 px-4 font-semibold">Status & Refund</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-900/20">
                    {appointments.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-muted-foreground">
                          No appointments recorded yet.
                        </td>
                      </tr>
                    ) : (
                      appointments.map((apt) => (
                        <tr key={apt.id} className="hover:bg-muted/20">
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <p className="font-semibold text-white">{apt.patient?.name}</p>
                            <p className="text-[11px] text-muted-foreground">{apt.patient?.email}</p>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <p className="font-semibold text-emerald-400">Dr. {apt.doctor?.name}</p>
                            <p className="text-[11px] text-muted-foreground">{apt.doctor?.specialty}</p>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-xs text-gray-300">
                            {format(new Date(apt.startTime), "MMM d, yyyy h:mm a")}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap font-bold text-white">
                            {formatNaira(apt.amountPaid || apt.doctor?.consultationFee || 0)}
                            <span className="block text-[10px] font-normal text-emerald-400">
                              {apt.isPaid ? "Paid" : "Unpaid"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap space-y-1">
                            <Badge variant="outline" className="text-[10px] block w-fit">
                              {apt.status}
                            </Badge>
                            {apt.refundStatus && apt.refundStatus !== "NONE" && (
                              <Badge
                                className={`text-[10px] block w-fit ${
                                  apt.refundStatus === "PAID" ? "bg-emerald-600 text-white" : "bg-amber-600 text-white"
                                }`}
                              >
                                Refund {apt.refundStatus}
                              </Badge>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 5. CANCELLATION REFUNDS TABULAR VIEW */}
        <TabsContent value="refunds">
          <Card className="border-emerald-900/30 bg-muted/20 overflow-hidden">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-400" />
                Cancelled Consultation Refunds
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Review appointments cancelled by doctors or patients and update Refund Pending to Paid once settled.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-emerald-900/20 md:hidden">
                {refundAppointments.length === 0 ? (
                  <p className="py-8 px-4 text-center text-xs text-muted-foreground">
                    No cancelled paid appointments requiring refunds.
                  </p>
                ) : (
                  refundAppointments.map((apt) => (
                    <div key={apt.id} className="p-4 space-y-2.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-white">{apt.patient?.name}</p>
                          <p className="text-emerald-400">Dr. {apt.doctor?.name}</p>
                        </div>
                        <Badge
                          className={`text-[10px] ${
                            apt.refundStatus === "PAID" ? "bg-emerald-600 text-white" : "bg-amber-600 text-white"
                          }`}
                        >
                          {apt.refundStatus}
                        </Badge>
                      </div>
                      <p className="text-red-300 font-medium">
                        Cancelled by {apt.cancelledBy || "Doctor"}: {apt.cancellationReason || "Schedule unavailable"}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <strong className="text-white text-sm">{formatNaira(apt.amountPaid || 0)}</strong>
                        {apt.refundStatus === "PENDING" ? (
                          <Button
                            size="sm"
                            disabled={processingId === apt.id}
                            onClick={() => handleRefundStatusUpdate(apt.id, "PAID")}
                            className="h-8 px-3 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            {processingId === apt.id ? <Loader2 className="h-3 w-3 animate-spin" /> : "Mark Refund Paid"}
                          </Button>
                        ) : (
                          <span className="text-xs text-emerald-400 font-medium">Completed</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-y border-emerald-900/30 bg-muted/40 text-muted-foreground text-[11px] uppercase">
                      <th className="py-3 px-4 font-semibold">Patient</th>
                      <th className="py-3 px-4 font-semibold">Doctor</th>
                      <th className="py-3 px-4 font-semibold">Cancellation Details</th>
                      <th className="py-3 px-4 font-semibold">Refund Amount</th>
                      <th className="py-3 px-4 font-semibold">Refund Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-900/20">
                    {refundAppointments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-muted-foreground">
                          No cancelled paid appointments requiring refunds.
                        </td>
                      </tr>
                    ) : (
                      refundAppointments.map((apt) => (
                        <tr key={apt.id} className="hover:bg-muted/20">
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <p className="font-semibold text-white">{apt.patient?.name}</p>
                            <p className="text-[11px] text-muted-foreground">{apt.patient?.email}</p>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <p className="font-semibold text-emerald-400">Dr. {apt.doctor?.name}</p>
                            <p className="text-[11px] text-muted-foreground">{apt.doctor?.specialty}</p>
                          </td>
                          <td className="py-3.5 px-4 text-xs max-w-xs">
                            <p className="font-semibold text-red-300">
                              Cancelled by {apt.cancelledBy || "Doctor"}
                            </p>
                            <p className="text-muted-foreground">
                              {apt.cancellationReason || "Schedule unavailable"}
                            </p>
                            {apt.cancelledAt && (
                              <p className="text-[10px] text-gray-400">
                                {format(new Date(apt.cancelledAt), "MMM d, yyyy h:mm a")}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap font-bold text-white">
                            {formatNaira(apt.amountPaid || 0)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <Badge
                              className={`text-[10px] ${
                                apt.refundStatus === "PAID"
                                  ? "bg-emerald-600 text-white"
                                  : "bg-amber-600 text-white"
                              }`}
                            >
                              {apt.refundStatus}
                            </Badge>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-right">
                            {apt.refundStatus === "PENDING" ? (
                              <Button
                                size="sm"
                                disabled={processingId === apt.id}
                                onClick={() => handleRefundStatusUpdate(apt.id, "PAID")}
                                className="h-7 px-3 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                              >
                                {processingId === apt.id ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <>
                                    <Check className="h-3 w-3 mr-1" /> Mark Refund Paid
                                  </>
                                )}
                              </Button>
                            ) : (
                              <span className="text-xs text-emerald-400 font-medium">Completed</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 6. WITHDRAWALS TABULAR VIEW */}
        <TabsContent value="withdrawals">
          <Card className="border-emerald-900/30 bg-muted/20 overflow-hidden">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                <Banknote className="h-5 w-5 text-emerald-400" />
                Doctor Withdrawal Requests (5% Fee Model)
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                5% platform fee is retained; transfer the Net Payout (95%) to the doctor&apos;s bank.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-emerald-900/20 md:hidden">
                {withdrawals.length === 0 ? (
                  <p className="py-8 px-4 text-center text-xs text-muted-foreground">
                    No withdrawal requests at the moment.
                  </p>
                ) : (
                  withdrawals.map((w) => (
                    <div key={w.id} className="p-4 space-y-2.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-white">Dr. {w.doctor?.name}</p>
                          <p className="text-muted-foreground">{w.bankName} • {w.accountNumber}</p>
                        </div>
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
                      </div>
                      <div className="flex items-center justify-between text-gray-300">
                        <span>Gross: {formatNaira(w.requestedAmount)} (-5%)</span>
                        <strong className="text-emerald-400 text-sm">Net: {formatNaira(w.netAmount)}</strong>
                      </div>
                      {w.status === "PENDING" && (
                        <div className="flex gap-2 pt-1">
                          <Button
                            size="sm"
                            disabled={processingId === w.id}
                            onClick={() => handleWithdrawalUpdate(w.id, "PAID")}
                            className="flex-1 h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            {processingId === w.id ? <Loader2 className="h-3 w-3 animate-spin" /> : "Mark Paid"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={processingId === w.id}
                            onClick={() => handleWithdrawalUpdate(w.id, "REJECTED")}
                            className="h-8 px-3 text-xs border-red-900/40 text-red-400"
                          >
                            Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-y border-emerald-900/30 bg-muted/40 text-muted-foreground text-[11px] uppercase">
                      <th className="py-3 px-4 font-semibold">Doctor</th>
                      <th className="py-3 px-4 font-semibold">Bank Details</th>
                      <th className="py-3 px-4 font-semibold">Gross Req.</th>
                      <th className="py-3 px-4 font-semibold">5% Fee</th>
                      <th className="py-3 px-4 font-semibold">Net Payout</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-900/20">
                    {withdrawals.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-muted-foreground">
                          No withdrawal requests at the moment.
                        </td>
                      </tr>
                    ) : (
                      withdrawals.map((w) => (
                        <tr key={w.id} className="hover:bg-muted/20">
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <p className="font-semibold text-white">Dr. {w.doctor?.name}</p>
                            <p className="text-[11px] text-muted-foreground">{w.doctor?.email}</p>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                            <p className="font-medium text-white">{w.bankName}</p>
                            <p className="font-mono text-muted-foreground">
                              {w.accountNumber} • {w.accountName}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-gray-300">
                            {formatNaira(w.requestedAmount)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-emerald-400 font-semibold">
                            +{formatNaira(w.platformFee)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap font-extrabold text-white">
                            {formatNaira(w.netAmount)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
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
                          <td className="py-3.5 px-4 whitespace-nowrap text-right">
                            {w.status === "PENDING" ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  size="sm"
                                  disabled={processingId === w.id}
                                  onClick={() => handleWithdrawalUpdate(w.id, "PAID")}
                                  className="h-7 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                                >
                                  {processingId === w.id ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <>
                                      <Check className="h-3 w-3 mr-1" /> Mark Paid
                                    </>
                                  )}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={processingId === w.id}
                                  onClick={() => handleWithdrawalUpdate(w.id, "REJECTED")}
                                  className="h-7 px-2.5 text-xs border-red-900/40 text-red-400 hover:bg-red-950/30"
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">Settled</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <DoctorCertificateModal
        doctor={inspectedDoctor}
        onClose={() => setInspectedDoctor(null)}
      />
    </div>
  );
};

export default AdminDashboardView;
