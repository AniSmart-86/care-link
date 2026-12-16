"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { updateDoctorsActiveStatus } from "@/actions/admin";
import useFetch from "@/hooks/useFetch";
import {
  Ban,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Loader2,
  Search,
  ShieldCheck,
  Stethoscope,
  User,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import Link from "next/link";
import type { DoctorSummary } from "@/lib/types";
import { DoctorCertificateModal } from "./certificatePreview";

interface VerifiedDoctorsProps {
  doctors: DoctorSummary[];
}

export const VerifiedDoctors: React.FC<VerifiedDoctorsProps> = ({ doctors }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [targetDoctor, setTargetDoctor] = useState<DoctorSummary | null>(null);
  const [inspectDoctor, setInspectDoctor] = useState<DoctorSummary | null>(null);

  const filteredDoctors = doctors.filter((doctor) => {
    const query = searchTerm.toLowerCase();
    return (
      (doctor.name?.toLowerCase().includes(query) ?? false) ||
      (doctor.specialty?.toLowerCase().includes(query) ?? false) ||
      (doctor.email?.toLowerCase().includes(query) ?? false)
    );
  });

  const {
    loading,
    data,
    fn: submitStatusUpdate,
  } = useFetch(updateDoctorsActiveStatus);

  const handleStatusChange = async (doctor: DoctorSummary) => {
    const confirmed = window.confirm(
      `Are you sure you want to suspend Dr. ${doctor.name || "Specialist"}? They will be unable to accept new consultations until reactivated.`
    );
    if (!confirmed || loading) return;

    const formData = new FormData();
    formData.append("doctorId", doctor.id);
    formData.append("suspend", "true");

    setTargetDoctor(doctor);
    await submitStatusUpdate(formData);
  };

  useEffect(() => {
    if (data?.success && targetDoctor) {
      toast.success(`Suspended Dr. ${targetDoctor.name} successfully.`);
      setTargetDoctor(null);
    }
  }, [data, targetDoctor]);

  return (
    <>
      <Card className="bg-muted/20 border-emerald-900/30">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-xl font-bold text-white flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
                Verified Doctor Directory
              </CardTitle>
              <CardDescription className="text-muted-foreground text-xs sm:text-sm mt-0.5">
                Active certified physicians accepting patient consultations on the NduLinka network.
              </CardDescription>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="absolute top-1/2 left-3 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Filter by name, specialty, or email..."
                className="pl-9 h-10 bg-background/80 border-emerald-900/40 text-xs sm:text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {filteredDoctors.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">
              {searchTerm ? (
                <p>
                  No verified doctors match &quot;<strong className="text-white">{searchTerm}</strong>&quot;.
                </p>
              ) : (
                <div className="space-y-1">
                  <Stethoscope className="h-10 w-10 text-muted-foreground mx-auto mb-2 opacity-50" />
                  <p className="font-medium text-white">No verified doctors registered yet.</p>
                  <p className="text-xs">Approve pending applications from the Approvals tab.</p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredDoctors.map((doctor) => (
                <div
                  key={doctor.id}
                  className="p-4 rounded-xl bg-muted/30 border border-emerald-900/30 hover:border-emerald-700/40 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-emerald-950/80 border border-emerald-700/40 flex items-center justify-center text-emerald-400 font-bold">
                      <User className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-semibold text-white">Dr. {doctor.name || "Physician"}</h3>
                        <Badge className="bg-emerald-600/30 text-emerald-400 border-emerald-700/40 text-[10px] flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Active
                        </Badge>
                      </div>
                      <p className="text-xs text-emerald-400 font-medium">
                        {doctor.specialty || "General Medicine"} • {doctor.experience || 0} Years Experience
                      </p>
                      <p className="text-[11px] text-muted-foreground">{doctor.email}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-end md:self-auto">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setInspectDoctor(doctor)}
                      className="border-emerald-700/40 text-emerald-300 hover:bg-emerald-950/40 text-xs"
                    >
                      <FileCheck2 className="h-3.5 w-3.5 mr-1.5" />
                      View Certificate
                    </Button>

                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40 text-xs"
                    >
                      <Link href={`/doctors/${doctor.specialty || ""}`}>
                        <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                        Public Card
                      </Link>
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={loading && targetDoctor?.id === doctor.id}
                      onClick={() => handleStatusChange(doctor)}
                      className="border-red-900/40 text-red-400 hover:bg-red-950/40 text-xs"
                    >
                      {loading && targetDoctor?.id === doctor.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                      ) : (
                        <Ban className="h-3.5 w-3.5 mr-1" />
                      )}
                      Suspend
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <DoctorCertificateModal
        doctor={inspectDoctor}
        onClose={() => setInspectDoctor(null)}
      />
    </>
  );
};

export default VerifiedDoctors;
