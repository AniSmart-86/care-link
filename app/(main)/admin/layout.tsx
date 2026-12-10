import { isAdmin } from "@/actions/admin";
import { redirect } from "next/navigation";
import { ReactNode } from "react";

export const metadata = {
  title: "Admin Dashboard - NduLinka Platform Governance",
  description: "Platform management, doctor verification reviews, and clinical operations.",
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const adminAuthorized = await isAdmin();

  if (!adminAuthorized) {
    redirect("/onboarding");
  }

  return (
    <div className="min-h-screen bg-background pt-20 sm:pt-24 pb-16">
      {children}
    </div>
  );
}
