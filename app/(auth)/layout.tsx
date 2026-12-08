import React, { ReactNode } from "react";
import BrandLogo from "@/components/brandLogo";

const AuthLayout = ({ children }: { children: ReactNode }) => {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center px-4 py-20 sm:py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-900/15 via-background to-background pointer-events-none" />
      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="flex flex-col items-center justify-center text-center">
          <BrandLogo href="/" size="lg" />
        </div>
        {children}
      </div>
    </div>
  );
};

export default AuthLayout;
