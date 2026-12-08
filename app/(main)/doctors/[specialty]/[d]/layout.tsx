import { getDoctorById } from "@/actions/appointments";
import PageHeader from "@/components/page.header";
import { redirect } from "next/navigation";
import { ReactNode } from "react";

type Props = {
  children: ReactNode;
  params: Promise<{ specialty: string; d: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { d } = await params;
  try {
    const { doctor } = await getDoctorById(d);
    if (!doctor) {
      return { title: "Doctor not found - NduLinka" };
    }
    return {
      title: `Dr. ${doctor.name} - NduLinka`,
      description: `Book with Dr. ${doctor.name}, ${doctor.specialty}`,
    };
  } catch {
    return { title: "Doctor Profile - NduLinka" };
  }
}

export default async function DoctorProfileLayout({ children, params }: Props) {
  const { d } = await params;
  let doctor: Awaited<ReturnType<typeof getDoctorById>>["doctor"] | null = null;

  try {
    const res = await getDoctorById(d);
    doctor = res.doctor;
  } catch {
    redirect("/doctors");
  }

  if (!doctor) redirect("/doctors");

  return (
    <div className="container mx-auto px-4 pt-20 pb-12 max-w-6xl">
      <PageHeader
        title={`Dr. ${doctor.name}`}
        backLink={`/doctors/${doctor.specialty}`}
        backLabel={`Back to ${doctor.specialty}`}
      />
      {children}
    </div>
  );
}
