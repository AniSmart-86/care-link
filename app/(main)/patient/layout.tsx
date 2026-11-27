import { ReactNode } from "react";

export const metadata = {
  title: "Patient Dashboard - DocLink Telehealth",
  description: "Manage your consultations, check symptoms with AI, verify medications, and monitor your credits.",
};

export default function PatientLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background pt-20 pb-16">
      {children}
    </div>
  );
}
