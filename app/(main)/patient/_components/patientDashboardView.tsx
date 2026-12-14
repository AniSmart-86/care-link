"use client";

import React, { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import AppointmentCard from "@/components/appointmentCard";
import JoinAppointmentButton from "@/components/joinAppointmentButton";
import DrugVerification from "@/components/drugVerification";
import AiHealthAssistant from "@/components/aiHealthAssistant";
import LabTestAnalyzer from "@/components/labTestAnalyzer";
import PatientHealthHistory from "@/components/patientHealthHistory";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Bot,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileText,
  FlaskConical,
  LayoutGrid,
  Pill,
  Plus,
  Receipt,
  Settings,
  Stethoscope,
  Star,
  Table as TableIcon,
  User,
  Video,
} from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { formatNaira, type AppointmentRecord, type TransactionRecord } from "@/lib/types";
import { LabAnalysisResult } from "@/actions/lab-analyzer";
import DoctorReviewDialog from "@/components/doctorReviewDialog";
import PatientSettings from "./patientSettings";

interface PatientDashboardViewProps {
  user: {
    id: string;
    name: string | null;
    email: string;
    phone?: string | null;
    imageUrl: string | null;
    transactions: TransactionRecord[];
  };
  appointments: AppointmentRecord[];
  labReports: LabAnalysisResult[];
}

export const PatientDashboardView: React.FC<PatientDashboardViewProps> = ({
  user,
  appointments,
  labReports: initialLabReports,
}) => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialTab = searchParams.get("tab") || "overview";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [clockNow, setClockNow] = useState(() => Date.now());
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentRecord | null>(null);
  const [labReports, setLabReports] = useState<LabAnalysisResult[]>(initialLabReports);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && tabParam !== activeTab) {
      setActiveTab(tabParam);
    }
  }, [searchParams, activeTab]);

  useEffect(() => {
    setLabReports(initialLabReports);
  }, [initialLabReports]);

  useEffect(() => {
    const interval = setInterval(() => setClockNow(Date.now()), 15_000);
    return () => clearInterval(interval);
  }, []);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    router.replace(`/patient?tab=${value}`, { scroll: false });
  };

  const upcomingAppointments = appointments.filter(
    (a) => a.status === "SCHEDULED" && new Date(a.endTime).getTime() > clockNow
  );
  const pastAppointments = appointments.filter(
    (a) => a.status === "COMPLETED" || (a.status === "SCHEDULED" && new Date(a.endTime).getTime() <= clockNow)
  );
  const completedAppointments = appointments.filter(
    (appointment) =>
      (appointment.status === "COMPLETED" ||
        (appointment.status === "SCHEDULED" && new Date(appointment.endTime).getTime() <= clockNow)) &&
      appointment.isPaid &&
      Boolean(appointment.videoSessionId)
  );
  const pendingRefundAppointments = appointments.filter(
    (a) => a.status === "CANCELED" && a.refundStatus === "PENDING"
  );

  const totalSpent = appointments
    .filter((a) => a.isPaid)
    .reduce((sum, a) => sum + Number(a.amountPaid || 0), 0);

  const activeNow = upcomingAppointments.find((a) => {
    const start = new Date(a.startTime).getTime();
    const end = new Date(a.endTime).getTime();
    return clockNow >= start - 5 * 60 * 1000 && clockNow <= end;
  });

  return (
    <div className="container mx-auto px-3 sm:px-6 max-w-7xl space-y-6">
      {/* Welcome Banner (Mobile Optimized) */}
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-r from-emerald-950/70 via-muted/50 to-emerald-950/70 border border-emerald-800/40 p-5 sm:p-8 shadow-xl no-print">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-xl shrink-0">
              {user.imageUrl ? (
               
                <img
                  src={user.imageUrl}
                  alt={user.name || "Patient"}
                  className="w-full h-full object-cover rounded-2xl"
                />
              ) : (
                <User className="h-7 w-7" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-3xl font-extrabold text-white truncate">
                  Welcome, {user.name || "Patient"}
                </h1>
              
              </div>
              <p className="text-muted-foreground text-xs sm:text-sm mt-1">
                Analyze lab results, manage printable health histories, verify drugs, and book specialists.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 w-full md:w-auto">
            <Button
              type="button"
              onClick={() => handleTabChange("lab-analyzer")}
              variant="outline"
              size="sm"
              className="border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40 h-10 px-3 sm:px-4 text-xs sm:text-sm"
            >
              <FlaskConical className="h-4 w-4 mr-1.5 shrink-0" /> Analyze Lab
            </Button>
            <Button asChild size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold h-10 px-3 sm:px-4 text-xs sm:text-sm">
              <Link href="/doctors">
                <Plus className="h-4 w-4 mr-1.5 shrink-0" /> Book Consultation
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Pending Refunds Alert Banner (When Doctor Cancels) */}
      {pendingRefundAppointments.length > 0 && (
        <Card className="border-amber-600/60 bg-amber-950/30 no-print">
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm sm:text-base font-bold text-amber-300 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-400" />
                Refund Pending Notice ({pendingRefundAppointments.length})
              </h3>
              <Badge className="bg-amber-600 text-white text-[10px]">Refund Pending</Badge>
            </div>
            {pendingRefundAppointments.map((apt) => (
              <div key={apt.id} className="text-xs text-gray-200 bg-background/50 p-3 rounded-lg border border-amber-900/40">
                <p>
                  Consultation with <strong>Dr. {apt.doctor?.name}</strong> (
                  {format(new Date(apt.startTime), "MMM d, yyyy 'at' h:mm a")}) was cancelled by{" "}
                  <strong>{apt.cancelledBy || "Doctor"}</strong>.
                </p>
                <p className="text-amber-300 mt-1">
                  <strong>Reason:</strong> {apt.cancellationReason || "Schedule adjustment"} •{" "}
                  <strong>Refund Amount:</strong> {formatNaira(apt.amountPaid || 0)} (Pending Admin Processing)
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Active Consultation Alert Banner */}
      {activeNow && (
        <Card className="border-2 border-emerald-500 bg-linear-to-r from-emerald-950/90 to-background shadow-2xl no-print">
          <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-full bg-emerald-500 text-black shrink-0">
                <Video className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  Consultation {clockNow < new Date(activeNow.startTime).getTime() ? "Starting Soon" : "Ready"}
                  <Badge className="bg-emerald-600 text-white text-[10px]">
                    {clockNow < new Date(activeNow.startTime).getTime() ? "Starting soon" : "Live"}
                  </Badge>
                </h3>
                <p className="text-xs sm:text-sm text-gray-300">
                  Dr. {activeNow.doctor?.name || "Specialist"} ({activeNow.doctor?.specialty}) •{" "}
                  {format(new Date(activeNow.startTime), "h:mm a")}
                </p>
              </div>
            </div>

            <JoinAppointmentButton
              appointmentId={activeNow.id}
              label="Join Video Call"
              className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-black font-bold h-10 px-5"
            />
          </CardContent>
        </Card>
      )}

      {/* Main Mobile-First Scrollable Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
        <div className="overflow-x-auto pb-1 -mx-3 px-3 sm:mx-0 sm:px-0 no-print">
          <TabsList className="bg-muted/30 border border-emerald-900/30 p-1.5 rounded-xl h-auto inline-flex min-w-full sm:w-auto gap-1">
            <TabsTrigger
              value="overview"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
          
              <span>Overview</span>
            </TabsTrigger>

            <TabsTrigger
              value="lab-analyzer"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <FlaskConical className="h-4 w-4" />
              <span>Lab Analyzer</span>
            </TabsTrigger>

            <TabsTrigger
              value="health-history"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <FileText className="h-4 w-4" />
              <span>Health History & PDF</span>
            </TabsTrigger>

            <TabsTrigger
              value="appointments"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <Calendar className="h-4 w-4" />
              <span>Appointments</span>
              {upcomingAppointments.length > 0 && (
                <Badge className="ml-0.5 bg-emerald-500 text-black text-[10px] px-1.5 py-0 h-4">
                  {upcomingAppointments.length}
                </Badge>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="ai-checker"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <Bot className="h-4 w-4" />
              <span>AI Chat</span>
            </TabsTrigger>

            <TabsTrigger
              value="drug-verification"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <Pill className="h-4 w-4" />
              <span>Verify Drugs</span>
            </TabsTrigger>

            <TabsTrigger
              value="payments"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <Receipt className="h-4 w-4" />
              <span>Payments</span>
            </TabsTrigger>

            <TabsTrigger
              value="settings"
              className="flex items-center gap-1.5 py-2 px-3 sm:px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <Settings className="h-4 w-4" />
              <span>Settings</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* 1. OVERVIEW TAB */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Card className="border-emerald-900/30 bg-muted/20">
              <CardContent className="p-4 sm:p-5 flex items-center justify-between">
                <div>
                  <p className="text-[10px] sm:text-xs text-muted-foreground uppercase font-semibold">Lab Reports</p>
                  <p className="text-xl sm:text-2xl font-bold text-white mt-1">{labReports.length}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-950/60 text-emerald-400">
                  <FlaskConical className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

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
                  <p className="text-xl sm:text-2xl font-bold text-white mt-1">{pastAppointments.length}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-950/60 text-emerald-400">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-emerald-900/30 bg-muted/20">
              <CardContent className="p-4 sm:p-5 flex items-center justify-between">
                <div>
                  <p className="text-[10px] sm:text-xs text-muted-foreground uppercase font-semibold">Total Paid</p>
                  <p className="text-lg sm:text-2xl font-bold text-emerald-400 mt-1">{formatNaira(totalSpent)}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-950/60 text-emerald-400">
                  <Banknote className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <Card className="border-emerald-800/40 bg-linear-to-br from-muted/30 via-emerald-950/20 to-muted/30">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-800/40 text-emerald-400">
                    <FlaskConical className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base sm:text-lg font-bold text-white">AI Lab Test Analyzer</CardTitle>
                    <CardDescription className="text-xs text-emerald-400">
                      Snap or upload lab test results
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Take a photo or upload your lab slip to get plain-English explanations and tailored health tips.
                </p>
                <Button
                  onClick={() => handleTabChange("lab-analyzer")}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs sm:text-sm"
                >
                  <FlaskConical className="h-4 w-4 mr-2" />
                  Analyze Lab Report
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
              </CardContent>
            </Card>

            <Card className="border-emerald-800/40 bg-linear-to-br from-muted/30 via-emerald-950/20 to-muted/30">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-800/40 text-emerald-400">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base sm:text-lg font-bold text-white">Printable Health History</CardTitle>
                    <CardDescription className="text-xs text-emerald-400">
                      Export medical records as PDF
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Review your documented lab results and doctor clinical notes, then print or export as PDF anytime.
                </p>
                <Button
                  onClick={() => handleTabChange("health-history")}
                  variant="outline"
                  className="w-full border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40 text-xs sm:text-sm"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Open Health History
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
              </CardContent>
            </Card>

            <Card className="border-emerald-800/40 bg-linear-to-br from-muted/30 via-emerald-950/20 to-muted/30">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-800/40 text-emerald-400">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base sm:text-lg font-bold text-white">AI Health Chat & Drug Check</CardTitle>
                    <CardDescription className="text-xs text-emerald-400">
                      Symptom guidance & verification
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Chat about symptoms to find the right doctor specialty or verify medication authenticity.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    onClick={() => handleTabChange("ai-checker")}
                    variant="outline"
                    className="border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40 text-xs"
                  >
                    AI Chat
                  </Button>
                  <Button
                    onClick={() => handleTabChange("drug-verification")}
                    variant="outline"
                    className="border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40 text-xs"
                  >
                    Verify Drugs
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 2. AI LAB TEST ANALYZER TAB */}
        <TabsContent value="lab-analyzer">
          <LabTestAnalyzer
            onAnalysisSaved={(newReport) => setLabReports((prev) => [newReport, ...prev])}
          />
        </TabsContent>

        {/* 3. HEALTH HISTORY & PRINT / PDF EXPORT TAB */}
        <TabsContent value="health-history">
          <PatientHealthHistory
            patient={{ name: user.name, email: user.email, phone: user.phone }}
            appointments={appointments}
            labReports={labReports}
          />
        </TabsContent>

        {/* 4. APPOINTMENTS TAB (Tabular & Cards with Refund Pending status) */}
        <TabsContent value="appointments" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                <Calendar className="h-5 w-5 text-emerald-400" />
                My Appointments ({appointments.length})
              </h2>
              <p className="text-xs text-muted-foreground">View schedule, payment verification, cancellation details, and refunds.</p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
              <div className="flex bg-muted/30 p-1 rounded-lg border border-emerald-900/30">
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

              <Button asChild size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs">
                <Link href="/doctors">
                  <Plus className="h-3.5 w-3.5 mr-1" /> Book
                </Link>
              </Button>
            </div>
          </div>

          {completedAppointments.length > 0 && (
            <Card className="border-emerald-900/30 bg-muted/20">
              <CardHeader>
                <CardTitle className="text-base font-bold text-white flex items-center gap-2">
                  <Star className="h-4 w-4 text-emerald-400" />
                  Review your completed consultations
                </CardTitle>
                <CardDescription className="text-xs">
                  Your rating and feedback help other patients choose a doctor.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {completedAppointments.map((appointment) => (
                  <div
                    key={appointment.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-900/30 bg-background/50 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        Dr. {appointment.doctor?.name || "Doctor"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(appointment.startTime), "MMM d, yyyy")}
                      </p>
                      {appointment.review && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-emerald-400">
                          <Star className="h-3 w-3 fill-current" />
                          {appointment.review.rating}/5 · Review submitted
                        </p>
                      )}
                    </div>
                    <DoctorReviewDialog
                      appointmentId={appointment.id}
                      doctorName={appointment.doctor?.name || "Doctor"}
                      review={appointment.review}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {appointments.length === 0 ? (
            <Card className="border-emerald-900/30 bg-muted/10 p-8 text-center">
              <Stethoscope className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm font-medium text-white">No appointments found</p>
              <p className="text-xs text-muted-foreground mt-1 mb-4">
                Find a verified doctor, review their fee upfront, and confirm your booking.
              </p>
              <Button asChild size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white">
                <Link href="/doctors">Book Consultation</Link>
              </Button>
            </Card>
          ) : viewMode === "table" ? (
            <>
              {/* Mobile Responsive Compact List */}
              <div className="space-y-3 md:hidden">
                {appointments.map((apt) => (
                  <Card key={apt.id} className="border-emerald-900/30 bg-muted/20">
                    <CardContent className="p-4 space-y-3 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-white text-sm">Dr. {apt.doctor?.name}</p>
                          <p className="text-emerald-400">{apt.doctor?.specialty}</p>
                        </div>
                        <Badge
                          variant="outline"
                          className={`text-[10px] ${
                            apt.status === "COMPLETED" ||
                            (apt.status === "SCHEDULED" && new Date(apt.endTime).getTime() <= clockNow)
                              ? "text-emerald-400 border-emerald-800/40"
                              : apt.status === "CANCELED"
                              ? "text-red-400 border-red-800/40"
                              : "text-amber-400 border-amber-800/40"
                          }`}
                        >
                          {apt.status === "SCHEDULED" && new Date(apt.endTime).getTime() <= clockNow
                            ? "COMPLETED"
                            : apt.status}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between text-muted-foreground pt-1 border-t border-emerald-950/50">
                        <span>
                          {format(new Date(apt.startTime), "MMM d, yyyy • h:mm a")}
                        </span>
                        <span className="font-bold text-white">
                          {formatNaira(apt.amountPaid || apt.doctor?.consultationFee || 10000)}
                        </span>
                      </div>

                      {apt.status === "CANCELED" && apt.refundStatus && apt.refundStatus !== "NONE" && (
                        <div className="p-2 rounded-lg bg-amber-950/30 border border-amber-900/40 flex items-center justify-between">
                          <span className="text-amber-200">{apt.cancellationReason || "Cancelled"}</span>
                          <Badge className={apt.refundStatus === "PAID" ? "bg-emerald-600 text-white text-[10px]" : "bg-amber-600 text-white text-[10px]"}>
                            Refund {apt.refundStatus}
                          </Badge>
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
                          Details
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Desktop & Tablet Data Table */}
              <Card className="hidden md:block border-emerald-900/30 bg-muted/20 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-emerald-900/40 bg-muted/40 text-muted-foreground text-[11px] uppercase tracking-wider">
                        <th className="py-3 px-4 font-semibold">Doctor</th>
                        <th className="py-3 px-4 font-semibold">Date &amp; Time</th>
                        <th className="py-3 px-4 font-semibold">Fee</th>
                        <th className="py-3 px-4 font-semibold">Status &amp; Refund</th>
                        <th className="py-3 px-4 font-semibold">Cancellation Details</th>
                        <th className="py-3 px-4 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-900/20">
                      {appointments.map((apt) => (
                        <tr key={apt.id} className="hover:bg-muted/20 transition-colors">
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <p className="font-semibold text-white">Dr. {apt.doctor?.name}</p>
                            <p className="text-[11px] text-emerald-400">{apt.doctor?.specialty}</p>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-xs text-gray-300">
                            <p>{format(new Date(apt.startTime), "MMM d, yyyy")}</p>
                            <p className="text-muted-foreground">
                              {format(new Date(apt.startTime), "h:mm a")} - {format(new Date(apt.endTime), "h:mm a")}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap font-bold text-white">
                            {formatNaira(apt.amountPaid || apt.doctor?.consultationFee || 10000)}
                            <span className="block text-[10px] font-normal text-emerald-400">
                              {apt.isPaid ? "Paid" : "Pending"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap space-y-1">
                            <Badge
                              variant="outline"
                              className={`text-[10px] block w-fit ${
                                apt.status === "COMPLETED" ||
                                (apt.status === "SCHEDULED" && new Date(apt.endTime).getTime() <= clockNow)
                                  ? "text-emerald-400 border-emerald-800/40"
                                  : apt.status === "CANCELED"
                                  ? "text-red-400 border-red-800/40"
                                  : "text-amber-400 border-amber-800/40"
                              }`}
                            >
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
                          <td className="py-3.5 px-4 text-xs max-w-xs">
                            {apt.status === "CANCELED" ? (
                              <div className="space-y-0.5">
                                <span className="text-red-300 font-medium block">
                                  By {apt.cancelledBy || "System"}
                                </span>
                                <span className="text-muted-foreground">
                                  {apt.cancellationReason || "Cancelled"}
                                </span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {apt.status === "SCHEDULED" &&
                                new Date(apt.endTime).getTime() > clockNow &&
                                apt.videoSessionId &&
                                apt.videoSessionToken && (
                                <Button asChild size="sm" className="h-7 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white">
                                  <Link href={`/video-call?sessionId=${apt.videoSessionId}&token=${apt.videoSessionToken}&appointmentId=${apt.id}`}>
                                    <Video className="h-3 w-3 mr-1" /> Join
                                  </Link>
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedAppointment(apt)}
                                className="h-7 text-xs border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40"
                              >
                                Details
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
              {appointments.map((apt) => (
                <AppointmentCard key={apt.id} appointment={apt} userRole="PATIENT" />
              ))}
            </div>
          )}
          {selectedAppointment && (
            <AppointmentCard
              appointment={selectedAppointment}
              userRole="PATIENT"
              displayCard={false}
              open
              onOpenChange={(open) => {
                if (!open) setSelectedAppointment(null);
              }}
            />
          )}
        </TabsContent>

        {/* 5. AI HEALTH ASSISTANT */}
        <TabsContent value="ai-checker">
          <AiHealthAssistant />
        </TabsContent>

        {/* 6. DRUG VERIFICATION */}
        <TabsContent value="drug-verification">
          <DrugVerification />
        </TabsContent>

        {/* 7. PAYMENTS HISTORY TAB */}
        <TabsContent value="payments" className="space-y-4">
          <Card className="border-emerald-900/30 bg-muted/20 overflow-hidden">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-emerald-400" />
                Consultation Payment History
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Record of all consultation fees and refunds processed.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {user.transactions && user.transactions.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-y border-emerald-900/30 bg-muted/40 text-muted-foreground text-[11px] uppercase">
                        <th className="py-3 px-4 font-semibold">Date</th>
                        <th className="py-3 px-4 font-semibold">Description</th>
                        <th className="py-3 px-4 font-semibold">Reference</th>
                        <th className="py-3 px-4 font-semibold text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-900/20">
                      {user.transactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-muted/20">
                          <td className="py-3 px-4 whitespace-nowrap text-xs text-gray-300">
                            {format(new Date(tx.createdAt), "MMM d, yyyy h:mm a")}
                          </td>
                          <td className="py-3 px-4 text-white">{tx.description || tx.type}</td>
                          <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-muted-foreground">
                            {tx.reference || "—"}
                          </td>
                          <td
                            className={`py-3 px-4 whitespace-nowrap text-right font-bold ${
                              tx.type === "APPOINTMENT_REFUND" ? "text-emerald-400" : "text-white"
                            }`}
                          >
                            {tx.type === "APPOINTMENT_REFUND" ? "+" : ""}
                            {formatNaira(Math.abs(tx.amount))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  No consultation payments recorded yet.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <PatientSettings name={user.name} email={user.email} imageUrl={user.imageUrl} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PatientDashboardView;
