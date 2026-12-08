import { redirect } from "next/navigation";
import React from "react";
import { getDoctorsAvailability } from "@/actions/availability";
import { getDoctorAppointment } from "@/actions/patient";
import { getCurrentUser } from "@/actions/user";
import DoctorDashboardView from "./_components/doctorDashboardView";

export const metadata = {
  title: "Doctor Dashboard - NduLinka Telehealth",
  description: "Consultations, fee settings, availability schedule, and payout withdrawals.",
};

const DoctorDashboard = async () => {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  if (user.role !== "DOCTOR") {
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
    availabilityData.slots?.map((slot: { id: string; startTime: Date; endTime: Date }) => ({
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
        consultationFee: user.consultationFee ?? 15000,
        totalEarnings: user.totalEarnings ?? 0,
        availableBalance: user.availableBalance ?? 0,
        verificationStatus: user.verificationStatus,
        transactions: user.transactions || [],
        withdrawals: user.withdrawals || [],
      }}
      appointments={appointmentsData.appointments || []}
      slots={slots}
    />
  );
};

export default DoctorDashboard;
