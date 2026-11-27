import { getAdminPlatformStats, getPendingDoctors, getVerifiedDoctors } from "@/actions/admin";
import React from "react";
import AdminDashboardView from "./_components/adminDashboardView";

export default async function AdminPage() {
  const [stats, pendingDoctorsData, verifiedDoctorsData] = await Promise.all([
    getAdminPlatformStats(),
    getPendingDoctors(),
    getVerifiedDoctors(),
  ]);

  return (
    <AdminDashboardView
      stats={stats}
      pendingDoctors={pendingDoctorsData.doctors || []}
      verifiedDoctors={verifiedDoctorsData.doctors || []}
    />
  );
}
