"use client";

import React, { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import AppointmentCard, { Appointment } from "@/components/appointmentCard";
import DrugVerification from "@/components/drugVerification";
import AiHealthAssistant from "@/components/aiHealthAssistant";
import {
  AlertCircle,
  ArrowRight,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  CreditCard,
  History,
  Pill,
  Plus,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  TrendingUp,
  User,
  Video,
} from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";

interface PatientDashboardViewProps {
  user: {
    id: string;
    name: string | null;
    email: string;
    imageUrl: string | null;
    creadits: number;
    transactions: {
      id: string;
      amount: number;
      type: string;
      description: string | null;
      createdAt: Date | string;
    }[];
  };
  appointments: any[];
}

export const PatientDashboardView: React.FC<PatientDashboardViewProps> = ({
  user,
  appointments,
}) => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialTab = searchParams.get("tab") || "overview";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [credits, setCredits] = useState(user.creadits);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && tabParam !== activeTab) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    router.replace(`/patient?tab=${value}`, { scroll: false });
  };

  // Filter appointments
  const upcomingAppointments = appointments.filter(
    (a) => a.status === "SCHEDULED" && new Date(a.endTime) >= new Date()
  );
  const pastAppointments = appointments.filter(
    (a) => a.status === "COMPLETED" || (a.status === "SCHEDULED" && new Date(a.endTime) < new Date())
  );
  const cancelledAppointments = appointments.filter((a) => a.status === "CANCELED");

  // Check if any appointment is active right now (or within 15 min window)
  const activeNow = upcomingAppointments.find((a) => {
    const now = new Date().getTime();
    const start = new Date(a.startTime).getTime();
    const end = new Date(a.endTime).getTime();
    return now >= start - 15 * 60 * 1000 && now <= end;
  });

  return (
    <div className="container mx-auto px-4 max-w-7xl space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-950/70 via-muted/50 to-emerald-950/70 border border-emerald-800/40 p-6 md:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-2xl shadow-inner">
              {user.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.imageUrl}
                  alt={user.name || "Patient"}
                  className="w-full h-full object-cover rounded-2xl"
                />
              ) : (
                <User className="h-8 w-8" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Welcome, {user.name || "Patient"}
                </h1>
                <Badge variant="outline" className="bg-emerald-900/40 text-emerald-400 border-emerald-700/40 text-xs">
                  Patient Portal
                </Badge>
              </div>
              <p className="text-muted-foreground text-sm mt-1">
                Manage your consultations, check symptoms, and verify medications in one place.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-background/80 border border-emerald-800/40 shadow-sm flex items-center gap-3">
              <Coins className="h-5 w-5 text-emerald-400" />
              <div>
                <p className="text-[10px] text-muted-foreground uppercase font-semibold">Available Credits</p>
                <p className="text-xl font-bold text-emerald-400">{credits} <span className="text-xs font-normal text-muted-foreground">Credits</span></p>
              </div>
            </div>

            <Button asChild size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-md shadow-emerald-950/40">
              <Link href="/doctors">
                <Plus className="h-4 w-4 mr-1.5" /> Book Doctor
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40">
              <Link href="/pricing">
                <CreditCard className="h-4 w-4 mr-1.5" /> Top Up Credits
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
                  Live Consultation Ready
                  <Badge className="bg-emerald-600 text-white text-xs">Starting Now</Badge>
                </h3>
                <p className="text-sm text-gray-300">
                  Your appointment with Dr. {activeNow.doctor?.name || "Specialist"} ({activeNow.doctor?.specialty}) is ready to join.
                </p>
              </div>
            </div>

            <Button
              asChild
              size="lg"
              className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-black font-bold shadow-lg"
            >
              <Link href={`/video-call?sessionId=${activeNow.videoSessionId}&token=${activeNow.videoSessionToken}&appointmentId=${activeNow.id}`}>
                <Video className="h-5 w-5 mr-2" />
                Join Video Call Now
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
        <TabsList className="bg-muted/30 border border-emerald-900/30 p-1.5 rounded-xl h-auto flex flex-wrap gap-1">
          <TabsTrigger
            value="overview"
            className="flex items-center gap-2 py-2.5 px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg transition-all text-xs sm:text-sm font-medium"
          >
            <Sparkles className="h-4 w-4" />
            <span>Overview</span>
          </TabsTrigger>

          <TabsTrigger
            value="appointments"
            className="flex items-center gap-2 py-2.5 px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg transition-all text-xs sm:text-sm font-medium"
          >
            <Calendar className="h-4 w-4" />
            <span>My Appointments</span>
            {upcomingAppointments.length > 0 && (
              <Badge className="ml-1 bg-emerald-500 text-black text-[10px] px-1.5 py-0 h-4">
                {upcomingAppointments.length}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger
            value="ai-checker"
            className="flex items-center gap-2 py-2.5 px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg transition-all text-xs sm:text-sm font-medium"
          >
            <Bot className="h-4 w-4" />
            <span>AI Health Assistant</span>
            <span className="relative flex h-2 w-2 ml-0.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          </TabsTrigger>

          <TabsTrigger
            value="drug-verification"
            className="flex items-center gap-2 py-2.5 px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg transition-all text-xs sm:text-sm font-medium"
          >
            <Pill className="h-4 w-4" />
            <span>Drug Verification</span>
          </TabsTrigger>

          <TabsTrigger
            value="credits"
            className="flex items-center gap-2 py-2.5 px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg transition-all text-xs sm:text-sm font-medium"
          >
            <Coins className="h-4 w-4" />
            <span>Credits & Wallet</span>
          </TabsTrigger>
        </TabsList>

        {/* 1. OVERVIEW TAB */}
        <TabsContent value="overview" className="space-y-6">
          {/* Quick Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-emerald-900/30 bg-muted/20">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-semibold">Credit Balance</p>
                  <p className="text-2xl font-bold text-white mt-1">{credits}</p>
                  <p className="text-[11px] text-emerald-400 mt-0.5">2 credits per consultation</p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/40 text-emerald-400">
                  <Coins className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-emerald-900/30 bg-muted/20">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-semibold">Upcoming Calls</p>
                  <p className="text-2xl font-bold text-white mt-1">{upcomingAppointments.length}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">Scheduled sessions</p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/40 text-emerald-400">
                  <Calendar className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-emerald-900/30 bg-muted/20">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-semibold">Completed</p>
                  <p className="text-2xl font-bold text-white mt-1">{pastAppointments.length}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">Past consultations</p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/40 text-emerald-400">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-emerald-900/30 bg-muted/20">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-semibold">Patient Status</p>
                  <p className="text-2xl font-bold text-emerald-400 mt-1">Active</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">Verified profile</p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/40 text-emerald-400">
                  <ShieldCheck className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Action Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card A: AI Symptom Checker Feature */}
            <Card className="border-emerald-800/40 bg-gradient-to-br from-muted/30 via-emerald-950/20 to-muted/30 hover:border-emerald-700/60 transition-all">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-800/40 text-emerald-400">
                    <Bot className="h-6 w-6" />
                  </div>
                  <div>
                    <CardTitle className="text-lg font-bold text-white">AI Health Assistant</CardTitle>
                    <CardDescription className="text-xs text-emerald-400">
                      Smart triage & clinical specialty recommendations
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Experiencing health discomfort or new symptoms? Chat with our AI clinical assistant to get immediate insights and a recommendation on the best doctor specialty to book.
                </p>
                <Button
                  onClick={() => handleTabChange("ai-checker")}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                >
                  <Bot className="h-4 w-4 mr-2" />
                  Launch AI Symptom Checker
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
              </CardContent>
            </Card>

            {/* Card B: NAFDAC Drug Verification Feature */}
            <Card className="border-emerald-800/40 bg-gradient-to-br from-muted/30 via-emerald-950/20 to-muted/30 hover:border-emerald-700/60 transition-all">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-800/40 text-emerald-400">
                    <Pill className="h-6 w-6" />
                  </div>
                  <div>
                    <CardTitle className="text-lg font-bold text-white">NAFDAC Drug Verification</CardTitle>
                    <CardDescription className="text-xs text-emerald-400">
                      Check authenticity of medicines & guard against counterfeits
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Verify your medications against official regulatory registries. Confirm registered manufacturer, dosage strength, and expiration validity using your NAFDAC registration code.
                </p>
                <Button
                  onClick={() => handleTabChange("drug-verification")}
                  variant="outline"
                  className="w-full border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40 hover:text-white font-medium"
                >
                  <Pill className="h-4 w-4 mr-2" />
                  Verify Medication
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Upcoming Consultations Preview */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Calendar className="h-5 w-5 text-emerald-400" />
                Upcoming Consultations
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleTabChange("appointments")}
                className="text-xs text-emerald-400 hover:text-emerald-300"
              >
                View All ({appointments.length}) <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </div>

            {upcomingAppointments.length > 0 ? (
              <div className="grid grid-cols-1 gap-4">
                {upcomingAppointments.slice(0, 2).map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    userRole="PATIENT"
                  />
                ))}
              </div>
            ) : (
              <Card className="border-emerald-900/30 bg-muted/10 p-8 text-center">
                <Calendar className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <h3 className="text-base font-semibold text-white mb-1">No Upcoming Appointments</h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto mb-4">
                  You do not have any scheduled consultations. Choose a specialty and book your appointment with a verified doctor.
                </p>
                <Button asChild size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white">
                  <Link href="/doctors">
                    <Stethoscope className="h-4 w-4 mr-2" />
                    Find Doctors Now
                  </Link>
                </Button>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* 2. APPOINTMENTS TAB */}
        <TabsContent value="appointments" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Calendar className="h-5 w-5 text-emerald-400" />
                My Consultations
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Join active video rooms, view notes from doctors, or manage bookings.
              </p>
            </div>

            <Button asChild size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <Link href="/doctors">
                <Plus className="h-4 w-4 mr-1.5" /> Book New Consultation
              </Link>
            </Button>
          </div>

          {/* Upcoming Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge className="bg-emerald-900/40 text-emerald-400 border-emerald-700/30 text-xs">
                Upcoming & Active ({upcomingAppointments.length})
              </Badge>
            </div>

            {upcomingAppointments.length > 0 ? (
              <div className="space-y-4">
                {upcomingAppointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    userRole="PATIENT"
                  />
                ))}
              </div>
            ) : (
              <Card className="border-emerald-900/20 bg-muted/10 p-6 text-center text-sm text-muted-foreground">
                No active or upcoming appointments scheduled.
              </Card>
            )}
          </div>

          {/* Past / Completed Section */}
          {pastAppointments.length > 0 && (
            <div className="space-y-3 pt-6 border-t border-emerald-900/20">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-muted-foreground border-muted/50 text-xs">
                  Completed Consultations ({pastAppointments.length})
                </Badge>
              </div>

              <div className="space-y-4">
                {pastAppointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    userRole="PATIENT"
                  />
                ))}
              </div>
            </div>
          )}

          {/* Cancelled Section */}
          {cancelledAppointments.length > 0 && (
            <div className="space-y-3 pt-6 border-t border-emerald-900/20">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-red-400 border-red-900/30 text-xs">
                  Cancelled Appointments ({cancelledAppointments.length})
                </Badge>
              </div>

              <div className="space-y-4">
                {cancelledAppointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    userRole="PATIENT"
                  />
                ))}
              </div>
            </div>
          )}
        </TabsContent>

        {/* 3. AI HEALTH ASSISTANT TAB */}
        <TabsContent value="ai-checker" className="space-y-4">
          <AiHealthAssistant />
        </TabsContent>

        {/* 4. DRUG VERIFICATION TAB */}
        <TabsContent value="drug-verification" className="space-y-4">
          <DrugVerification
            userCredits={credits}
            onVerificationSuccess={(newCredits) => setCredits(newCredits)}
          />
        </TabsContent>

        {/* 5. CREDITS & WALLET TAB */}
        <TabsContent value="credits" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Balance Overview */}
            <Card className="md:col-span-1 border-emerald-900/40 bg-muted/20">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                  <Coins className="h-5 w-5 text-emerald-400" />
                  Wallet Balance
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Your credit balance for consultations & drug verifications
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="p-4 rounded-xl bg-background/80 border border-emerald-900/40 text-center">
                  <p className="text-xs text-muted-foreground uppercase font-semibold">Available</p>
                  <p className="text-4xl font-extrabold text-emerald-400 my-1">{credits}</p>
                  <p className="text-xs text-muted-foreground">Consultation Credits</p>
                </div>

                <div className="space-y-2 text-xs text-muted-foreground">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-muted/20">
                    <span>1 Video Consultation:</span>
                    <strong className="text-white">2 Credits</strong>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-muted/20">
                    <span>1 Drug Verification:</span>
                    <strong className="text-white">1 Credit</strong>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-muted/20">
                    <span>Cancellation Refund:</span>
                    <strong className="text-emerald-400">100% (2 Credits)</strong>
                  </div>
                </div>

                <Button asChild className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium">
                  <Link href="/pricing">
                    <Plus className="h-4 w-4 mr-2" /> Purchase More Credits
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Transactions History */}
            <Card className="md:col-span-2 border-emerald-900/40 bg-muted/20">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                  <History className="h-5 w-5 text-emerald-400" />
                  Transaction History
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Record of all credit purchases, deductions, and reversals
                </CardDescription>
              </CardHeader>
              <CardContent>
                {user.transactions && user.transactions.length > 0 ? (
                  <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                    {user.transactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-muted/40 text-xs"
                      >
                        <div className="space-y-0.5">
                          <p className="font-medium text-white">{tx.description || tx.type}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {format(new Date(tx.createdAt), "MMM d, yyyy 'at' h:mm a")}
                          </p>
                        </div>
                        <div className="text-right">
                          <span
                            className={`font-mono font-bold text-sm ${
                              tx.amount > 0 ? "text-emerald-400" : "text-amber-400"
                            }`}
                          >
                            {tx.amount > 0 ? `+${tx.amount}` : tx.amount} Credits
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10 text-muted-foreground text-sm">
                    No transactions recorded yet.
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

export default PatientDashboardView;
