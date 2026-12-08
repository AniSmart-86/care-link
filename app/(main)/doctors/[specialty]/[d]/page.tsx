"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getAvailableTimeSlots, getDoctorById } from "@/actions/appointments";
import DoctorsProfile from "./_components/doctorsProfile";
import { Loader2 } from "lucide-react";
import type { DaySlots, DoctorSummary } from "@/lib/types";

export default function DoctorProfilePage() {
  const params = useParams<{ specialty: string; d: string }>();
  const router = useRouter();
  const doctorId = params?.d;

  const [doctor, setDoctor] = useState<DoctorSummary | null>(null);
  const [days, setDays] = useState<DaySlots[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!doctorId) {
        router.push("/doctors");
        return;
      }

      try {
        const [doctorData, slotsData] = await Promise.all([
          getDoctorById(doctorId),
          getAvailableTimeSlots(doctorId),
        ]);

        if (!doctorData?.doctor) {
          router.push("/doctors");
        } else {
          setDoctor(doctorData.doctor);
          setDays(slotsData.days || []);
        }
      } catch (error) {
        console.error("Error loading doctor profile:", error);
        router.push("/doctors");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [doctorId, router]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
        <p className="text-sm">Loading doctor profile and availability...</p>
      </div>
    );
  }

  if (!doctor) return null;

  return <DoctorsProfile doctor={doctor} availableDays={days} />;
}
