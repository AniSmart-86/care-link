import { getCurrentUser } from "@/actions/user";
import { getPatientAppointments } from "@/actions/patient";
import { redirect } from "next/navigation";
import PatientDashboardView from "./_components/patientDashboardView";

export default async function PatientPage() {
  const user = await getCurrentUser();

  if (!user || user.role === "UNASSIGNED") {
    redirect("/onboarding");
  }

  if (user.role === "DOCTOR") {
    redirect("/doctor");
  }

  if (user.role === "ADMIN") {
    redirect("/admin");
  }

  const { appointments, error } = await getPatientAppointments();

  return (
    <PatientDashboardView
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        imageUrl: user.imageUrl,
        creadits: user.creadits,
        transactions: user.transactions || [],
      }}
      appointments={appointments || []}
    />
  );
}
