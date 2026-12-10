"use client";

import { useEffect, useState } from "react";
import { getDoctorsBySpecialty, type DirectoryDoctor } from "@/actions/doctor";
import DoctorCard from "@/components/doctorCard";
import PageHeader from "@/components/page.header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Loader2, Stethoscope } from "lucide-react";
import Link from "next/link";
import { redirect, useParams } from "next/navigation";

export default function SpecialtyPage() {
  const params = useParams();
  const { specialty } = params;

  const [doctors, setDoctors] = useState<DirectoryDoctor[]>([]);
  const [fallbackDoctors, setFallbackDoctors] = useState<DirectoryDoctor[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDoctors() {
      if (!specialty) {
        redirect("/doctors");
        return;
      }

      try {
        const specialtyString = Array.isArray(specialty)
          ? specialty.join(" ")
          : specialty;

        const res = await getDoctorsBySpecialty(specialtyString);

        if (res.error) {
          setError(res.error);
        } else {
          setDoctors(res.doctors || []);
          setFallbackDoctors(res.fallbackDoctors || []);
        }
      } catch (err) {
        console.error("Error fetching doctors:", err);
        setError("Failed to fetch doctors");
      } finally {
        setLoading(false);
      }
    }

    fetchDoctors();
  }, [specialty]);

  const rawSpecialty = Array.isArray(specialty) ? specialty.join(" ") : specialty || "";
  const decodedSpecialty = decodeURIComponent(rawSpecialty);

  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
        <p className="text-sm">Finding verified {decodedSpecialty} specialists...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12 text-red-500">
        <p>Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={decodedSpecialty}
        backLink="/doctors"
        backLabel="All Doctors"
      />

      {doctors.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {doctors.map((doctor) => (
            <DoctorCard key={doctor.id} doctor={doctor} />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <Alert className="bg-amber-950/20 border-amber-800/40">
            <Stethoscope className="h-4 w-4 text-amber-400" />
            <AlertDescription className="text-xs sm:text-sm text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span>
                No verified <strong>{decodedSpecialty}</strong> specialists are currently available.{" "}
                {fallbackDoctors.length > 0
                  ? "We recommend consulting one of our verified General Physicians below for initial clinical assessment:"
                  : "Browse our full verified doctors directory to book a General Physician."}
              </span>
              <Button asChild size="sm" variant="outline" className="border-emerald-700/40 text-emerald-400 shrink-0">
                <Link href="/doctors">View All Doctors</Link>
              </Button>
            </AlertDescription>
          </Alert>

          {fallbackDoctors.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-base sm:text-lg font-bold text-white">
                Recommended General Physicians to Book
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {fallbackDoctors.map((doctor) => (
                  <DoctorCard key={doctor.id} doctor={doctor} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
