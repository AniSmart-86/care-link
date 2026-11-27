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
import { Separator } from "@/components/ui/separator";
import useFetch from "@/hooks/useFetch";
import { Check, ExternalLink, FileText, Loader2, Medal, Stethoscope, User, X } from "lucide-react";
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

export const PendingDoctors: React.FC<Props> = ({ doctors }) => {
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);

  const {
    loading,
    data,
    fn: submitStatusUpdate,
  } = useFetch(updateDoctorsStatus);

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
          <DialogContent className="max-w-2xl bg-background border-emerald-900/40 text-white">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold flex items-center gap-2">
                <Medal className="h-5 w-5 text-emerald-400" />
                Doctor Verification Dossier
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Inspect applicant qualifications, license certificate, and clinical experience.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5 py-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-muted/40 border border-muted/50">
                  <p className="text-muted-foreground mb-1">Doctor Name</p>
                  <p className="font-semibold text-white text-sm">{selectedDoctor.name}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/40 border border-muted/50">
                  <p className="text-muted-foreground mb-1">Email</p>
                  <p className="font-semibold text-white truncate">{selectedDoctor.email}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/40 border border-muted/50">
                  <p className="text-muted-foreground mb-1">Submission Date</p>
                  <p className="font-semibold text-white">
                    {format(new Date(selectedDoctor.createdAt), "MMM d, yyyy")}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-muted/40 border border-muted/50">
                  <p className="text-muted-foreground mb-1">Medical Specialty</p>
                  <p className="font-semibold text-emerald-400 text-sm">{selectedDoctor.specialty}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/40 border border-muted/50">
                  <p className="text-muted-foreground mb-1">Clinical Experience</p>
                  <p className="font-semibold text-white text-sm">{selectedDoctor.experience} Years</p>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-muted/40 border border-muted/50 text-xs">
                <p className="text-muted-foreground mb-1 flex items-center gap-1.5 font-medium">
                  <ExternalLink className="h-3.5 w-3.5 text-emerald-400" />
                  Credentials & Licensing Document:
                </p>
                {selectedDoctor.credentialUrl ? (
                  <div className="flex items-center justify-between gap-2 mt-2">
                    <p className="font-mono text-[11px] text-gray-300 truncate max-w-md">
                      {selectedDoctor.credentialUrl}
                    </p>
                    <Button asChild size="sm" variant="outline" className="border-emerald-700/50 text-emerald-400 hover:bg-emerald-950/40 text-xs">
                      <a href={selectedDoctor.credentialUrl} target="_blank" rel="noopener noreferrer">
                        Open Document <ExternalLink className="ml-1 h-3.5 w-3.5" />
                      </a>
                    </Button>
                  </div>
                ) : (
                  <p className="text-amber-400 italic">No document link provided.</p>
                )}
              </div>

              <div className="p-3.5 rounded-lg bg-muted/40 border border-muted/50 text-xs">
                <p className="text-muted-foreground mb-1 font-medium flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-emerald-400" />
                  Doctor Professional Bio:
                </p>
                <p className="text-gray-300 leading-relaxed whitespace-pre-line mt-1">
                  {selectedDoctor.description || "No description provided."}
                </p>
              </div>
            </div>

            <DialogFooter className="flex sm:justify-between gap-2 pt-2 border-t border-muted/40">
              <Button
                variant="destructive"
                disabled={loading}
                onClick={() => handleUpdateStatus(selectedDoctor.id, "REJECTED")}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <X className="h-4 w-4 mr-1.5" />}
                Reject Application
              </Button>

              <Button
                disabled={loading}
                onClick={() => handleUpdateStatus(selectedDoctor.id, "VERIFIED")}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Check className="h-4 w-4 mr-1.5" />}
                Approve & Verify Doctor
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default PendingDoctors;
