"use client";

import React, { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import AppointmentCard, { Appointment } from "@/components/appointmentCard";
import AvailabilitySetting from "./availabilitySetting";
import {
  AlertCircle,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  ExternalLink,
  FileText,
  History,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  TrendingUp,
  User,
  Video,
} from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";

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
    creadits: number;
    verificationStatus: string | null;
    transactions: {
      id: string;
      amount: number;
      type: string;
      description: string | null;
      createdAt: Date | string;
    }[];
  };
  appointments: any[];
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
  const [filter, setFilter] = useState<"ALL" | "UPCOMING" | "COMPLETED" | "CANCELED">("UPCOMING");

  const upcomingAppointments = appointments.filter(
    (a) => a.status === "SCHEDULED" && new Date(a.endTime) >= new Date()
  );
  const completedAppointments = appointments.filter(
    (a) => a.status === "COMPLETED" || (a.status === "SCHEDULED" && new Date(a.endTime) < new Date())
  );
  const cancelledAppointments = appointments.filter((a) => a.status === "CANCELED");

  // Determine active now appointment
  const activeNow = upcomingAppointments.find((a) => {
    const now = new Date().getTime();
    const start = new Date(a.startTime).getTime();
    const end = new Date(a.endTime).getTime();
    return now >= start - 15 * 60 * 1000 && now <= end;
  });

  const filteredAppointments = appointments.filter((a) => {
    if (filter === "UPCOMING") return a.status === "SCHEDULED" && new Date(a.endTime) >= new Date();
    if (filter === "COMPLETED") return a.status === "COMPLETED" || (a.status === "SCHEDULED" && new Date(a.endTime) < new Date());
    if (filter === "CANCELED") return a.status === "CANCELED";
    return true;
  });

  return (
    <div className="container mx-auto px-4 max-w-7xl pt-24 pb-16 space-y-8">
      {/* Doctor Profile Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-950/70 via-muted/50 to-emerald-950/70 border border-emerald-800/40 p-6 md:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-2xl shadow-inner">
              {doctor.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={doctor.imageUrl}
                  alt={doctor.name || "Doctor"}
                  className="w-full h-full object-cover rounded-2xl"
                />
              ) : (
                <Stethoscope className="h-8 w-8" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Dr. {doctor.name || "Medical Practitioner"}
                </h1>
                <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white text-xs flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" /> Verified Specialist
                </Badge>
              </div>
              <p className="text-sm text-emerald-400 mt-1 font-medium">
                {doctor.specialty || "General Medicine"} • {doctor.experience || 0} Years Experience
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{doctor.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-background/80 border border-emerald-800/40 shadow-sm flex items-center gap-3">
              <Coins className="h-5 w-5 text-emerald-400" />
              <div>
                <p className="text-[10px] text-muted-foreground uppercase font-semibold">Consultation Credits</p>
                <p className="text-xl font-bold text-emerald-400">{doctor.creadits} <span className="text-xs font-normal text-muted-foreground">Credits</span></p>
              </div>
            </div>

            <Button asChild variant="outline" size="sm" className="border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40">
              <Link href={`/doctors/${doctor.specialty || ""}`}>
                <ExternalLink className="h-4 w-4 mr-1.5" /> View Public Profile
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Active Consultation Alert Banner */}
      {activeNow && (
        <Card className="border-2 border-emerald-500 bg-gradient-to-r from-emerald-950/90 to-background shadow-2xl animate-pulse">
          <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="p-3 rounded-full bg-emerald-500 text-black">
                <Video className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  Patient Consultation in Progress / Ready
                  <Badge className="bg-emerald-600 text-white text-xs">Live</Badge>
                </h3>
                <p className="text-sm text-gray-300">
                  Patient: <strong>{activeNow.patient?.name || "Patient"}</strong> • Time: {format(new Date(activeNow.startTime), "h:mm a")} - {format(new Date(activeNow.endTime), "h:mm a")}
                </p>
                {activeNow.patientDescription && (
                  <p className="text-xs text-muted-foreground mt-0.5 italic">
                    Reason: &quot;{activeNow.patientDescription}&quot;
                  </p>
                )}
              </div>
            </div>

            <Button
              asChild
              size="lg"
              className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-black font-bold shadow-lg"
            >
              <Link href={`/video-call?sessionId=${activeNow.videoSessionId}&token=${activeNow.videoSessionToken}&appointmentId=${activeNow.id}`}>
                <Video className="h-5 w-5 mr-2" />
                Join Patient Video Room
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Key Metrics Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-emerald-900/30 bg-muted/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase font-semibold">Upcoming Sessions</p>
              <p className="text-2xl font-bold text-white mt-1">{upcomingAppointments.length}</p>
              <p className="text-[11px] text-emerald-400 mt-0.5">Next consultations scheduled</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/40 text-emerald-400">
              <Calendar className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-900/30 bg-muted/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase font-semibold">Completed Visits</p>
              <p className="text-2xl font-bold text-white mt-1">{completedAppointments.length}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Total patients attended</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/40 text-emerald-400">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-900/30 bg-muted/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase font-semibold">Credits Earned</p>
              <p className="text-2xl font-bold text-emerald-400 mt-1">{doctor.creadits}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">+2 credits per consultation</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/40 text-emerald-400">
              <Coins className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-900/30 bg-muted/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase font-semibold">Active Daily Slots</p>
              <p className="text-2xl font-bold text-white mt-1">{slots.length}</p>
              <p className="text-[11px] text-emerald-400 mt-0.5">Accepting bookings</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/40 text-emerald-400">
              <Clock className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Doctor Dashboard Tabs */}
      <Tabs defaultValue="appointments" className="space-y-6">
        <TabsList className="bg-muted/30 border border-emerald-900/30 p-1.5 rounded-xl h-auto flex flex-wrap gap-1">
          <TabsTrigger
            value="appointments"
            className="flex items-center gap-2 py-2.5 px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg transition-all text-xs sm:text-sm font-medium"
          >
            <Calendar className="h-4 w-4" />
            <span>Consultations</span>
            {upcomingAppointments.length > 0 && (
              <Badge className="ml-1 bg-emerald-500 text-black text-[10px] px-1.5 py-0 h-4">
                {upcomingAppointments.length}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger
            value="availability"
            className="flex items-center gap-2 py-2.5 px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg transition-all text-xs sm:text-sm font-medium"
          >
            <Clock className="h-4 w-4" />
            <span>Availability Schedule</span>
          </TabsTrigger>

          <TabsTrigger
            value="profile"
            className="flex items-center gap-2 py-2.5 px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg transition-all text-xs sm:text-sm font-medium"
          >
            <User className="h-4 w-4" />
            <span>Profile & Credentials</span>
          </TabsTrigger>

          <TabsTrigger
            value="earnings"
            className="flex items-center gap-2 py-2.5 px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg transition-all text-xs sm:text-sm font-medium"
          >
            <Coins className="h-4 w-4" />
            <span>Earnings & Ledger</span>
          </TabsTrigger>
        </TabsList>

        {/* 1. CONSULTATIONS TAB */}
        <TabsContent value="appointments" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Calendar className="h-5 w-5 text-emerald-400" />
                Patient Consultations
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Join video rooms, add clinical notes, and manage patient sessions.
              </p>
            </div>

            {/* Filter buttons */}
            <div className="flex flex-wrap items-center gap-1.5 bg-muted/20 p-1 rounded-lg border border-emerald-900/30">
              <button
                type="button"
                onClick={() => setFilter("UPCOMING")}
                className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                  filter === "UPCOMING"
                    ? "bg-emerald-600 text-white"
                    : "text-muted-foreground hover:text-white"
                }`}
              >
                Upcoming ({upcomingAppointments.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter("COMPLETED")}
                className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                  filter === "COMPLETED"
                    ? "bg-emerald-600 text-white"
                    : "text-muted-foreground hover:text-white"
                }`}
              >
                Completed ({completedAppointments.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter("CANCELED")}
                className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                  filter === "CANCELED"
                    ? "bg-emerald-600 text-white"
                    : "text-muted-foreground hover:text-white"
                }`}
              >
                Cancelled ({cancelledAppointments.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter("ALL")}
                className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                  filter === "ALL"
                    ? "bg-emerald-600 text-white"
                    : "text-muted-foreground hover:text-white"
                }`}
              >
                All ({appointments.length})
              </button>
            </div>
          </div>

          {filteredAppointments.length > 0 ? (
            <div className="space-y-4">
              {filteredAppointments.map((appointment) => (
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  userRole="DOCTOR"
                />
              ))}
            </div>
          ) : (
            <Card className="border-emerald-900/20 bg-muted/10 p-10 text-center">
              <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <h3 className="text-base font-semibold text-white mb-1">
                No {filter.toLowerCase()} consultations found
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {filter === "UPCOMING"
                  ? "Ensure your availability schedule is up to date so patients can book appointments with you."
                  : "No consultations match this filter."}
              </p>
            </Card>
          )}
        </TabsContent>

        {/* 2. AVAILABILITY TAB */}
        <TabsContent value="availability" className="space-y-4">
          <AvailabilitySetting slots={slots} />
        </TabsContent>

        {/* 3. PROFILE & CREDENTIALS TAB */}
        <TabsContent value="profile" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2 border-emerald-900/30 bg-muted/20">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                  <Stethoscope className="h-5 w-5 text-emerald-400" />
                  Clinical Profile Information
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Your credentials as presented to prospective patients across the DocLink network.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-background/60 border border-muted/40">
                    <p className="text-xs text-muted-foreground mb-1">Primary Medical Specialty</p>
                    <p className="text-base font-semibold text-white">{doctor.specialty || "General Medicine"}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-background/60 border border-muted/40">
                    <p className="text-xs text-muted-foreground mb-1">Clinical Experience</p>
                    <p className="text-base font-semibold text-white">{doctor.experience || 0} Years</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-background/60 border border-muted/40">
                  <p className="text-xs text-muted-foreground mb-1">Professional Bio / Practice Statement</p>
                  <p className="text-sm text-gray-200 leading-relaxed">
                    {doctor.description || "No description provided yet."}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-background/60 border border-muted/40 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">Verification Credential Document</p>
                    <p className="text-xs text-white truncate max-w-sm font-mono">
                      {doctor.credentialUrl || "No document URL on file"}
                    </p>
                  </div>
                  {doctor.credentialUrl && (
                    <Button asChild size="sm" variant="outline" className="border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40">
                      <a href={doctor.credentialUrl} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-4 w-4 mr-1.5" /> View Document
                      </a>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-emerald-900/30 bg-muted/20">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                  <Award className="h-5 w-5 text-emerald-400" />
                  Verification Status
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Official platform licensing status
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-800/40 text-center">
                  <ShieldCheck className="h-10 w-10 text-emerald-400 mx-auto mb-2" />
                  <p className="text-base font-bold text-white">Full Clinical Certification</p>
                  <p className="text-xs text-emerald-400 mt-1">Status: VERIFIED DOCTOR</p>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Your identity, license, and credentials have been thoroughly vetted by DocLink Administrative Board.
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 4. EARNINGS & CREDITS TAB */}
        <TabsContent value="earnings" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-emerald-900/40 bg-muted/20">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                  <Coins className="h-5 w-5 text-emerald-400" />
                  Credits Earned
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Consultation fee allocations
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-xl bg-background/80 border border-emerald-900/40 text-center">
                  <p className="text-xs text-muted-foreground uppercase font-semibold">Accumulated Balance</p>
                  <p className="text-4xl font-extrabold text-emerald-400 my-1">{doctor.creadits}</p>
                  <p className="text-xs text-muted-foreground">Earned Credits</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/30 border border-muted/40 text-xs text-muted-foreground">
                  For every completed consultation, 2 credits are transferred directly to your balance.
                </div>
              </CardContent>
            </Card>

            <Card className="md:col-span-2 border-emerald-900/40 bg-muted/20">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                  <History className="h-5 w-5 text-emerald-400" />
                  Credit Transactions Ledger
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  History of incoming consultation credits and platform settlements
                </CardDescription>
              </CardHeader>
              <CardContent>
                {doctor.transactions && doctor.transactions.length > 0 ? (
                  <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
                    {doctor.transactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-muted/40 text-xs"
                      >
                        <div>
                          <p className="font-medium text-white">{tx.description || tx.type}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {format(new Date(tx.createdAt), "MMM d, yyyy 'at' h:mm a")}
                          </p>
                        </div>
                        <span
                          className={`font-mono font-bold text-sm ${
                            tx.amount > 0 ? "text-emerald-400" : "text-amber-400"
                          }`}
                        >
                          {tx.amount > 0 ? `+${tx.amount}` : tx.amount} Credits
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10 text-muted-foreground text-sm">
                    No transactions recorded yet. Completed appointments will generate credit records here.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DoctorDashboardView;
