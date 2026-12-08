import Pricing from "@/components/pricing";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import React from "react";

const PricingPage = () => {
  return (
    <div className="container mx-auto px-4 py-24 max-w-5xl">
      <div className="flex justify-start mb-6">
        <Link
          href={"/"}
          className="flex items-center text-sm text-muted-foreground hover:text-white transition-colors duration-300"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Link>
      </div>

      <div className="text-center mb-10 max-w-2xl mx-auto">
        <Badge
          variant="outline"
          className="bg-emerald-900/30 border-emerald-700/30 px-4 py-1.5 mb-4 text-emerald-400 text-xs font-medium"
        >
          No Subscriptions • Pay Per Visit
        </Badge>
        <h1 className="text-3xl md:text-5xl font-bold text-white mb-4">
          Transparent Consultation Pricing
        </h1>
        <p className="text-muted-foreground text-base md:text-lg">
          No hidden monthly fees. Choose a certified specialist, see their consultation rate upfront, and confirm your booking securely.
        </p>
      </div>

      <Pricing />
    </div>
  );
};

export default PricingPage;
