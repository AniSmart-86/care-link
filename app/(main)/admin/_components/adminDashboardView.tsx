"use client";

import React, { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import PendingDoctors from "./pendingDoctors";
import VerifiedDoctors from "./verifiedDoctors";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  FileCheck,
  Server,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
  Users,
  Video,
} from "lucide-react";

interface AdminDashboardViewProps {
  stats: {
    totalPatients: number;
    verifiedDoctors: number;
    pendingDoctors: number;
    totalAppointments: number;
    completedAppointments: number;
    platformCredits: number;
  };
  pendingDoctors: any[];
  verifiedDoctors: any[];
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  stats,
  pendingDoctors,
  verifiedDoctors,
}) => {
  const [activeTab, setActiveTab] = useState("pending");

  return (
    <div className="container mx-auto px-4 max-w-7xl space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-950/80 via-muted/60 to-emerald-950/80 border border-emerald-800/40 p-6 md:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-2xl shadow-inner">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Platform Administration
                </h1>
                <Badge className="bg-emerald-600 text-white text-xs">
                  Executive Suite
                </Badge>
              </div>
              <p className="text-muted-foreground text-sm mt-1">
                Oversee clinical governance, approve practitioner applications, and monitor platform activity.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-background/80 border border-emerald-800/40 shadow-sm flex items-center gap-3">
              <Coins className="h-5 w-5 text-emerald-400" />
              <div>
                <p className="text-[10px] text-muted-foreground uppercase font-semibold">Admin Credit Vault</p>
                <p className="text-xl font-bold text-emerald-400">
                  {stats.platformCredits} <span className="text-xs font-normal text-muted-foreground">Credits</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-emerald-900/30 bg-muted/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase font-semibold">Pending Approvals</p>
              <p className="text-2xl font-bold text-amber-400 mt-1">{stats.pendingDoctors}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Awaiting credential vetting</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/40 text-amber-400">
              <Clock className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-900/30 bg-muted/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase font-semibold">Active Doctors</p>
              <p className="text-2xl font-bold text-emerald-400 mt-1">{stats.verifiedDoctors}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Fully certified practitioners</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/40 text-emerald-400">
              <Stethoscope className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-900/30 bg-muted/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase font-semibold">Registered Patients</p>
              <p className="text-2xl font-bold text-white mt-1">{stats.totalPatients}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Across all medical specialties</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/40 text-emerald-400">
              <Users className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-900/30 bg-muted/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase font-semibold">Total Consultations</p>
              <p className="text-2xl font-bold text-white mt-1">{stats.totalAppointments}</p>
              <p className="text-[11px] text-emerald-400 mt-0.5">{stats.completedAppointments} completed sessions</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/40 text-emerald-400">
              <Video className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs Layout */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-muted/30 border border-emerald-900/30 p-1.5 rounded-xl h-auto flex flex-wrap gap-1">
          <TabsTrigger
            value="pending"
            className="flex items-center gap-2 py-2.5 px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg transition-all text-xs sm:text-sm font-medium"
          >
            <Clock className="h-4 w-4" />
            <span>Pending Verifications</span>
            {stats.pendingDoctors > 0 && (
              <Badge className="ml-1 bg-amber-500 text-black text-[10px] px-1.5 py-0 h-4">
                {stats.pendingDoctors}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger
            value="doctors"
            className="flex items-center gap-2 py-2.5 px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg transition-all text-xs sm:text-sm font-medium"
          >
            <Stethoscope className="h-4 w-4" />
            <span>Verified Doctors</span>
            <Badge variant="outline" className="ml-1 text-[10px] border-muted px-1.5 py-0 h-4">
              {stats.verifiedDoctors}
            </Badge>
          </TabsTrigger>

          <TabsTrigger
            value="system"
            className="flex items-center gap-2 py-2.5 px-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg transition-all text-xs sm:text-sm font-medium"
          >
            <Server className="h-4 w-4" />
            <span>Platform Services</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          <PendingDoctors doctors={pendingDoctors} />
        </TabsContent>

        <TabsContent value="doctors" className="space-y-4">
          <VerifiedDoctors doctors={verifiedDoctors} />
        </TabsContent>

        <TabsContent value="system" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-emerald-900/30 bg-muted/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold text-white flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  Telehealth Video Router
                </CardTitle>
                <CardDescription className="text-xs">Vonage OpenTok RTC Video Infrastructure</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-muted-foreground">
                <div className="flex justify-between py-1 border-b border-muted/30">
                  <span>Routing Mode:</span>
                  <strong className="text-white">ROUTED (Media Gateway)</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-muted/30">
                  <span>Encryption:</span>
                  <strong className="text-emerald-400">DTLS / SRTP End-to-End</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span>Status:</span>
                  <strong className="text-emerald-400">Operational</strong>
                </div>
              </CardContent>
            </Card>

            <Card className="border-emerald-900/30 bg-muted/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold text-white flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  NAFDAC Medication Verification
                </CardTitle>
                <CardDescription className="text-xs">Regulatory EMDEX & National Drug Registry</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-muted-foreground">
                <div className="flex justify-between py-1 border-b border-muted/30">
                  <span>Query Fee:</span>
                  <strong className="text-white">1 Credit per verification</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-muted/30">
                  <span>Admin Fee Share:</span>
                  <strong className="text-emerald-400">100% (+1 to Admin Vault)</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span>Status:</span>
                  <strong className="text-emerald-400">Operational</strong>
                </div>
              </CardContent>
            </Card>

            <Card className="border-emerald-900/30 bg-muted/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold text-white flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  AI Clinical Assistant Engine
                </CardTitle>
                <CardDescription className="text-xs">Groq LLaMA3-70B Medical Triage Model</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-muted-foreground">
                <div className="flex justify-between py-1 border-b border-muted/30">
                  <span>Latency:</span>
                  <strong className="text-white">&lt; 350ms</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-muted/30">
                  <span>Specialty Matching:</span>
                  <strong className="text-emerald-400">Active (12 Specialties)</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span>Status:</span>
                  <strong className="text-emerald-400">Operational</strong>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminDashboardView;
