import { redirect } from "next/navigation";
import React from "react";
import { getDoctorsAvailability } from "@/actions/availability";
import { getDoctorAppointment } from "@/actions/patient";
import { getCurrentUser } from "@/actions/user";
import DoctorDashboardView from "./_components/doctorDashboardView";

export const metadata = {
  title: "Doctor Dashboard - DocLink Telehealth",
  description: "Clinical consultation management, availability settings, and patient scheduling.",
};

const DoctorDashboard = async () => {
  const user = await getCurrentUser();

  if (!user || user.role !== "DOCTOR") {
    redirect("/onboarding");
  }

  if (user.verificationStatus !== "VERIFIED") {
    redirect("/doctor/verification");
  }

  const [appointmentsData, availabilityData] = await Promise.all([
    getDoctorAppointment("ALL"),
    getDoctorsAvailability(),
  ]);

  const slots =
    availabilityData.slots?.map((slot) => ({
      id: slot.id,
      startTime: slot.startTime.toISOString(),
      endTime: slot.endTime.toISOString(),
    })) || [];

  return (
    <DoctorDashboardView
      doctor={{
        id: user.id,
        name: user.name,
        email: user.email,
        imageUrl: user.imageUrl,
        specialty: user.specialty,
        experience: user.experience,
        description: user.description,
        credentialUrl: user.credentialUrl,
        creadits: user.creadits,
        verificationStatus: user.verificationStatus,
        transactions: user.transactions || [],
      }}
      appointments={appointmentsData.appointments || []}
      slots={slots}
    />
  );
};

export default DoctorDashboard;
