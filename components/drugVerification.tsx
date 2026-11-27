"use client";

import React, { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { AlertCircle, CheckCircle2, ChevronRight, Coins, History, Loader2, Pill, Search, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { DrugVerificationResult, verifyDrugByNafdac } from "@/actions/drugsverification";
import useFetch from "@/hooks/useFetch";

interface DrugVerificationProps {
  userCredits?: number;
  onVerificationSuccess?: (remainingCredits: number) => void;
}

const SAMPLE_DRUGS = [
  { label: "Coartem 80/480", nafdac: "06-4986", type: "Antimalarial" },
  { label: "Emzor Paracetamol", nafdac: "04-2195", type: "Analgesic" },
  { label: "Amoxil 500", nafdac: "04-5821", type: "Antibiotic" },
  { label: "Augmentin 625", nafdac: "04-1189", type: "Antibacterial" },
  { label: "Lonart Forte", nafdac: "04-9876", type: "Antimalarial" },
];

export const DrugVerification: React.FC<DrugVerificationProps> = ({
  userCredits = 0,
  onVerificationSuccess,
}) => {
  const [nafdacNumber, setNafdacNumber] = useState("");
  const [verificationResult, setVerificationResult] = useState<DrugVerificationResult | null>(null);
  const [history, setHistory] = useState<DrugVerificationResult[]>([]);

  const { loading, fn: runVerification } = useFetch(verifyDrugByNafdac);

  const handleVerify = async (e?: React.FormEvent, customCode?: string) => {
    if (e) e.preventDefault();
    const codeToVerify = (customCode || nafdacNumber).trim();

    if (!codeToVerify) {
      toast.error("Please enter a NAFDAC registration number.");
      return;
    }

    if (userCredits < 1) {
      toast.error("Insufficient credits. You need at least 1 credit to verify medication.");
      return;
    }

    try {
      const res = await runVerification(codeToVerify);
      if (res && res.success && res.data) {
        setVerificationResult(res.data);
        setHistory((prev) => [res.data, ...prev.filter((h) => h.nafdacNumber !== res.data.nafdacNumber)].slice(0, 5));
        
        if (res.data.status === "VERIFIED") {
          toast.success(`Verified: ${res.data.brandName} is genuine.`);
        } else {
          toast.error("Warning: Medication not found or failed authenticity check!");
        }

        if (onVerificationSuccess && typeof res.remainingCredits === "number") {
          onVerificationSuccess(res.remainingCredits);
        }
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to verify medication");
    }
  };

  const handleSelectSample = (nafdac: string) => {
    setNafdacNumber(nafdac);
    handleVerify(undefined, nafdac);
  };

  return (
    <div className="space-y-6">
      {/* Search Header Card */}
      <Card className="border-emerald-900/30 bg-muted/20 backdrop-blur-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-800/40 text-emerald-400">
                <Pill className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold text-white flex items-center gap-2">
                  NAFDAC Medication Verification
                  <Badge variant="outline" className="bg-emerald-900/30 text-emerald-400 border-emerald-700/30 text-xs">
                    Official Registry
                  </Badge>
                </CardTitle>
                <CardDescription className="text-muted-foreground text-xs sm:text-sm">
                  Verify authentic registration numbers and guard against dangerous counterfeit medications.
                </CardDescription>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center px-3 py-1.5 rounded-lg bg-emerald-950/40 border border-emerald-800/40 text-xs text-emerald-300">
              <Coins className="h-4 w-4 text-emerald-400" />
              <span>Cost: <strong>1 credit</strong> per search</span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={handleVerify} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Enter NAFDAC Reg. No. (e.g., 06-4986, 04-2195)"
                value={nafdacNumber}
                onChange={(e) => setNafdacNumber(e.target.value)}
                className="pl-10 h-11 bg-background/80 border-emerald-900/40 focus-visible:ring-emerald-500 uppercase tracking-wide font-mono"
              />
            </div>

            <Button
              type="submit"
              disabled={loading || !nafdacNumber.trim()}
              className="h-11 px-6 bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-md shadow-emerald-950/40"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4 mr-2" />
                  Verify Medication
                </>
              )}
            </Button>
          </form>

          {/* Quick Sample Chips */}
          <div className="pt-2">
            <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-emerald-400" /> Quick verify authentic test medicines:
            </p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_DRUGS.map((drug) => (
                <button
                  key={drug.nafdac}
                  type="button"
                  onClick={() => handleSelectSample(drug.nafdac)}
                  className="px-2.5 py-1 text-xs rounded-md bg-muted/40 hover:bg-emerald-950/60 border border-emerald-900/30 hover:border-emerald-700/50 text-gray-300 hover:text-emerald-300 transition-all flex items-center gap-1.5"
                >
                  <span className="font-medium">{drug.label}</span>
                  <span className="text-[10px] text-muted-foreground font-mono">({drug.nafdac})</span>
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Verification Result Display */}
      {verificationResult && (
        <Card
          className={`border-2 transition-all shadow-xl ${
            verificationResult.status === "VERIFIED"
              ? "border-emerald-600/50 bg-gradient-to-br from-muted/30 via-emerald-950/20 to-muted/30"
              : "border-red-600/50 bg-gradient-to-br from-muted/30 via-red-950/20 to-muted/30"
          }`}
        >
          <CardHeader className="pb-3 border-b border-muted/30">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`p-3 rounded-full ${
                    verificationResult.status === "VERIFIED"
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      : "bg-red-500/20 text-red-400 border border-red-500/30"
                  }`}
                >
                  {verificationResult.status === "VERIFIED" ? (
                    <CheckCircle2 className="h-7 w-7" />
                  ) : (
                    <ShieldAlert className="h-7 w-7" />
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-bold text-white">{verificationResult.brandName}</h3>
                    <Badge
                      className={`text-xs uppercase font-semibold ${
                        verificationResult.status === "VERIFIED"
                          ? "bg-emerald-600 text-white hover:bg-emerald-600"
                          : "bg-red-600 text-white hover:bg-red-600"
                      }`}
                    >
                      {verificationResult.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{verificationResult.genericName}</p>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs text-muted-foreground font-mono">NAFDAC Reg No.</p>
                <p className="text-base font-bold text-white font-mono">{verificationResult.nafdacNumber}</p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div className="p-3 rounded-lg bg-background/50 border border-muted/30">
                <p className="text-xs text-muted-foreground mb-1">Manufacturer</p>
                <p className="font-medium text-white">{verificationResult.manufacturer}</p>
              </div>

              <div className="p-3 rounded-lg bg-background/50 border border-muted/30">
                <p className="text-xs text-muted-foreground mb-1">Dosage Form & Strength</p>
                <p className="font-medium text-white">
                  {verificationResult.dosageForm} • {verificationResult.strength}
                </p>
              </div>

              <div className="p-3 rounded-lg bg-background/50 border border-muted/30">
                <p className="text-xs text-muted-foreground mb-1">Active Formulation</p>
                <p className="font-medium text-white">
                  {verificationResult.activeIngredients.join(", ")}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-background/40 border border-muted/30">
              <p className="text-xs font-semibold text-gray-300 mb-1 flex items-center gap-1.5">
                <ChevronRight className="h-3.5 w-3.5 text-emerald-400" />
                Clinical Indication:
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {verificationResult.indication}
              </p>
            </div>

            {verificationResult.warning && (
              <div
                className={`p-3.5 rounded-lg border flex items-start gap-3 ${
                  verificationResult.status === "VERIFIED"
                    ? "bg-amber-950/20 border-amber-800/40 text-amber-300 text-xs"
                    : "bg-red-950/40 border-red-800/50 text-red-300 text-xs"
                }`}
              >
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <p className="leading-relaxed">{verificationResult.warning}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* History of Verifications */}
      {history.length > 1 && (
        <Card className="border-emerald-900/20 bg-muted/10">
          <CardHeader className="py-3 px-4">
            <CardTitle className="text-sm font-semibold text-gray-300 flex items-center gap-2">
              <History className="h-4 w-4 text-emerald-400" />
              Recent Verifications in this Session
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3 space-y-2">
            {history.slice(1).map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2.5 rounded-lg bg-muted/20 border border-muted/30 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      item.status === "VERIFIED" ? "bg-emerald-400" : "bg-red-400"
                    }`}
                  />
                  <span className="font-medium text-white">{item.brandName}</span>
                  <span className="font-mono text-muted-foreground">({item.nafdacNumber})</span>
                </div>
                <Badge
                  variant="outline"
                  className={`text-[10px] ${
                    item.status === "VERIFIED"
                      ? "text-emerald-400 border-emerald-800/40"
                      : "text-red-400 border-red-800/40"
                  }`}
                >
                  {item.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default DrugVerification;
