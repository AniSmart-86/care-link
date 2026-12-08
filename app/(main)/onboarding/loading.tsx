import React from "react";

export default function OnboardingLoading() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-sm">
      <div className="relative flex items-center justify-center">
        <span className="absolute h-20 w-20 rounded-2xl border border-emerald-500/30 animate-ping" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo-icon.svg"
          alt="Loading"
          className="relative h-14 w-14 animate-pulse block"
        />
      </div>
    </div>
  );
}
