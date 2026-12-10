"use client";

import React, { useEffect, useMemo, useState } from "react";
import { getAllVerifiedDoctors, type DirectoryDoctor } from "@/actions/doctor";
import DoctorCard from "@/components/doctorCard";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Search, ShieldCheck, Stethoscope, Users, X } from "lucide-react";

export default function DoctorsDirectoryPage() {
  const [doctors, setDoctors] = useState<DirectoryDoctor[]>([]);
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadDoctors() {
      setLoading(true);
      try {
        const res = await getAllVerifiedDoctors();
        if (!active) return;
        if (res.error) {
          setError(res.error);
        } else {
          setDoctors(res.doctors || []);
          setSpecialties(res.specialties || []);
        }
      } catch (err) {
        console.error("Failed to fetch doctors:", err);
        if (active) setError("Unable to load verified doctors right now.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDoctors();
    return () => {
      active = false;
    };
  }, []);

  const filteredDoctors = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return doctors.filter((doc) => {
      const matchesSpecialty =
        selectedSpecialty === "ALL" ||
        (doc.specialty || "").trim().toLowerCase() === selectedSpecialty.toLowerCase();

      if (!matchesSpecialty) return false;
      if (!query) return true;

      return (
        (doc.name || "").toLowerCase().includes(query) ||
        (doc.specialty || "").toLowerCase().includes(query) ||
        (doc.description || "").toLowerCase().includes(query)
      );
    });
  }, [doctors, selectedSpecialty, searchQuery]);

  const specialtyCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const doc of doctors) {
      const spec = doc.specialty?.trim();
      if (spec) {
        counts[spec] = (counts[spec] || 0) + 1;
      }
    }
    return counts;
  }, [doctors]);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-r from-emerald-950/75 via-muted/50 to-emerald-950/75 border border-emerald-800/40 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <Badge
              variant="outline"
              className="bg-emerald-900/40 border-emerald-700/40 text-emerald-400 text-[11px] inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified Medical Specialists
            </Badge>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Book a Consultation
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Browse all verified doctors across active specialties, inspect credentials and fees upfront, and click any doctor card to view full details and available time slots.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-center">
            <div className="px-4 py-2.5 rounded-xl bg-background/80 border border-emerald-800/40 text-center">
              <p className="text-[10px] text-muted-foreground uppercase font-semibold">Verified Doctors</p>
              <p className="text-xl font-extrabold text-emerald-400">{doctors.length}</p>
            </div>
            <div className="px-4 py-2.5 rounded-xl bg-background/80 border border-emerald-800/40 text-center">
              <p className="text-[10px] text-muted-foreground uppercase font-semibold">Specialties</p>
              <p className="text-xl font-extrabold text-white">{specialties.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search & DB-Driven Specialty Filter Bar */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search doctors by name, specialty, or expertise..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-10 h-11 bg-muted/25 border-emerald-900/40 focus-visible:ring-emerald-500 text-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Dynamic Specialties fetched strictly from Database */}
        {specialties.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedSpecialty("ALL")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border ${
                selectedSpecialty === "ALL"
                  ? "bg-emerald-600 border-emerald-500 text-white shadow-sm"
                  : "bg-muted/20 border-emerald-900/40 text-muted-foreground hover:text-white hover:border-emerald-700/50"
              }`}
            >
              All Specialties ({doctors.length})
            </button>
            {specialties.map((spec) => (
              <button
                key={spec}
                type="button"
                onClick={() => setSelectedSpecialty(spec)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border ${
                  selectedSpecialty === spec
                    ? "bg-emerald-600 border-emerald-500 text-white shadow-sm"
                    : "bg-muted/20 border-emerald-900/40 text-muted-foreground hover:text-white hover:border-emerald-700/50"
                }`}
              >
                {spec} ({specialtyCounts[spec] || 0})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Directory Content */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
          <p className="text-sm">Loading verified doctors...</p>
        </div>
      ) : error ? (
        <Card className="border-red-900/40 bg-red-950/10 p-8 text-center">
          <p className="text-sm text-red-400">{error}</p>
        </Card>
      ) : filteredDoctors.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {filteredDoctors.map((doctor) => (
            <DoctorCard key={doctor.id} doctor={doctor} />
          ))}
        </div>
      ) : (
        <Card className="border-emerald-900/30 bg-muted/15">
          <CardContent className="p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-950/70 border border-emerald-800/40 flex items-center justify-center mx-auto text-emerald-400">
              {doctors.length === 0 ? <Users className="h-6 w-6" /> : <Stethoscope className="h-6 w-6" />}
            </div>
            <h3 className="text-lg font-semibold text-white">
              {doctors.length === 0
                ? "No verified doctors available right now"
                : "No doctors matched your filter"}
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
              {doctors.length === 0
                ? "Our medical review team is currently onboarding practitioners. Please check back shortly."
                : "Try clearing your search or selecting All Specialties to view every verified physician."}
            </p>
            {(selectedSpecialty !== "ALL" || searchQuery) && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedSpecialty("ALL");
                  setSearchQuery("");
                }}
                className="border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40 mt-2"
              >
                Show All Verified Doctors
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
