import { Suspense } from "react";
import { getCurrentUser } from "@/actions/user";
import { getPatientAppointments } from "@/actions/patient";
import { getPatientLabReports } from "@/actions/lab-analyzer";
import { redirect } from "next/navigation";
import PatientDashboardView from "./_components/patientDashboardView";

export default async function PatientPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  if (user.role === "UNASSIGNED") {
    redirect("/onboarding");
  }

  if (user.role === "DOCTOR") {
    redirect("/doctor");
  }

  if (user.role === "ADMIN") {
    redirect("/admin");
  }

  const [{ appointments }, { reports }] = await Promise.all([
    getPatientAppointments(),
    getPatientLabReports(),
  ]);

  return (
    <Suspense fallback={null}>
      <PatientDashboardView
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          imageUrl: user.imageUrl,
          transactions: user.transactions || [],
        }}
        appointments={appointments || []}
        labReports={reports || []}
      />
    </Suspense>
  );
}
