import {
  getAdminPlatformStats,
  getAllAppointmentsAdmin,
  getAllPatientsAdmin,
  getAllWithdrawalsAdmin,
  getPendingDoctors,
  getVerifiedDoctors,
} from "@/actions/admin";
import React from "react";
import AdminDashboardView from "./_components/adminDashboardView";

export default async function AdminPage() {
  const [
    stats,
    pendingDoctorsData,
    verifiedDoctorsData,
    patientsData,
    appointmentsData,
    withdrawalsData,
  ] = await Promise.all([
    getAdminPlatformStats(),
    getPendingDoctors(),
    getVerifiedDoctors(),
    getAllPatientsAdmin(),
    getAllAppointmentsAdmin(),
    getAllWithdrawalsAdmin(),
  ]);

  return (
    <AdminDashboardView
      stats={stats}
      pendingDoctors={pendingDoctorsData.doctors || []}
      verifiedDoctors={verifiedDoctorsData.doctors || []}
      patients={patientsData.patients || []}
      appointments={appointmentsData.appointments || []}
      withdrawals={withdrawalsData.withdrawals || []}
    />
  );
}
