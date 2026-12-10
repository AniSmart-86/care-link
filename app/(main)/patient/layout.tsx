import { ReactNode } from "react";

export const metadata = {
  title: "Patient Dashboard - NduLinka Telehealth",
  description: "Analyze lab results, manage printable health histories, verify medications, and book consultations.",
};

export default function PatientLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background pt-20 sm:pt-24 pb-16">
      {children}
    </div>
  );
}
