
"use client";

import React, { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Badge } from "./ui/badge";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  FileText,
  History,
  Loader2,
  Pill,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import type {
  DrugVerificationResult,
  DrugVerificationApiResponse,
} from "@/lib/nafdac";

export const DrugVerification: React.FC = () => {
  const [nafdacNumber, setNafdacNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [verificationResult, setVerificationResult] =
    useState<DrugVerificationResult | null>(null);
  const [history, setHistory] = useState<DrugVerificationResult[]>([]);

  const handleVerify = async (
    e?: React.FormEvent,
    customCode?: string
  ) => {
    if (e) e.preventDefault();
    if (loading) return;

    const codeToVerify = (customCode || nafdacNumber).trim();

    if (!codeToVerify) {
      toast.error("Please enter a NAFDAC registration number.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/drugs/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nafdacNumber: codeToVerify,
        }),
      });

      
const responseText = await response.text();

let res: DrugVerificationApiResponse;

try {
  res = JSON.parse(responseText) as DrugVerificationApiResponse;

 
} catch {


  toast.error(
    `Server returned an invalid response (${response.status}).`
  );

  return;
}

if (!response.ok || !res.success || !res.data) {
  toast.error(
    res.message || `Verification failed (${response.status}).`
  );
  return;
}

      const verifiedData = res.data;

      setVerificationResult(verifiedData);

      setHistory((prev) =>
        [
          verifiedData,
          ...prev.filter(
            (item) =>
              item.nafdacNumber.toUpperCase() !==
              verifiedData.nafdacNumber.toUpperCase()
          ),
        ].slice(0, 5)
      );

      switch (verifiedData.status) {
        case "VERIFIED":
          toast.success(
            `Active NAFDAC registration found for ${verifiedData.brandName}.`
          );
          break;

        case "EXPIRED":
          toast.warning(
            "A matching registration was found, but it is expired."
          );
          break;

        case "WITHDRAWN":
          toast.error(
            "A matching registration was found, but it has been withdrawn."
          );
          break;

        case "UNKNOWN":
          toast.warning(
            "A matching record was found, but its active status could not be confirmed."
          );
          break;

        case "NOT_FOUND":
          toast.warning(
            "No exact registration-number match was found."
          );
          break;

        case "UNAVAILABLE":
          toast.error(
            "The verification service is currently unavailable."
          );
          break;
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to verify medication."
      );
    } finally {
      setLoading(false);
    }
  };

  const getStatusLabel = (status: DrugVerificationResult["status"]) => {
    switch (status) {
      case "VERIFIED":
        return "ACTIVE REGISTRATION";
      case "EXPIRED":
        return "EXPIRED REGISTRATION";
      case "WITHDRAWN":
        return "WITHDRAWN";
      case "UNKNOWN":
        return "STATUS UNCONFIRMED";
      case "NOT_FOUND":
        return "NO EXACT MATCH FOUND";
      case "UNAVAILABLE":
        return "VERIFICATION UNAVAILABLE";
      default:
        return status;
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-emerald-900/30 bg-muted/20 backdrop-blur-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-800/40 text-emerald-400">
                <Pill className="h-6 w-6" />
              </div>

              <div>
                <CardTitle className="text-lg sm:text-xl font-bold text-white flex flex-wrap items-center gap-2">
                  NAFDAC Medication Verification

              
                </CardTitle>

                <CardDescription className="text-muted-foreground text-xs sm:text-sm">
                  Check the NAFDAC Greenbook for a registration
                  record. A matching number alone cannot
                  authenticate a physical pack or batch.
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <form
            onSubmit={handleVerify}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />

              <Input
                placeholder="Enter NAFDAC No B4-4986)"
                value={nafdacNumber}
                onChange={(e) => setNafdacNumber(e.target.value)}
                className="pl-10 h-11 bg-background/80 border-emerald-900/40 focus-visible:ring-emerald-500 uppercase tracking-wide font-mono text-sm"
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
        </CardContent>
      </Card>

      {verificationResult && (
        <Card
          className={`border-2 transition-all shadow-xl ${
            verificationResult.status === "VERIFIED"
              ? "border-emerald-600/50 bg-linear-to-br from-muted/30 via-emerald-950/20 to-muted/30"
              : "border-red-600/50 bg-linear-to-br from-muted/30 via-red-950/20 to-muted/30"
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
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg sm:text-xl font-bold text-white">
                      {verificationResult.brandName}
                    </h3>

                    <Badge
                      className={`text-xs uppercase font-semibold ${
                        verificationResult.status === "VERIFIED"
                          ? "bg-emerald-600 text-white"
                          : "bg-red-600 text-white"
                      }`}
                    >
                      {getStatusLabel(verificationResult.status)}
                    </Badge>
                  </div>

                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {verificationResult.genericName}
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs text-muted-foreground font-mono">
                  NAFDAC Reg No.
                </p>

                <p className="text-base font-bold text-white font-mono">
                  {verificationResult.nafdacNumber}
                </p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs sm:text-sm">
              <div className="p-3 rounded-lg bg-background/50 border border-muted/30">
                <p className="text-xs text-muted-foreground mb-1">
                  Manufacturer / Applicant
                </p>

                <p className="font-medium text-white">
                  {verificationResult.manufacturer || "Not available"}
                </p>
              </div>

              <div className="p-3 rounded-lg bg-background/50 border border-muted/30">
                <p className="text-xs text-muted-foreground mb-1">
                  Dosage Form &amp; Strength
                </p>

                <p className="font-medium text-white">
                  {verificationResult.dosageForm || "Not available"}
                  {" • "}
                  {verificationResult.strength || "Not available"}
                </p>
              </div>

              <div className="p-3 rounded-lg bg-background/50 border border-muted/30">
                <p className="text-xs text-muted-foreground mb-1">
                  Active Formulation
                </p>

                <p className="font-medium text-white">
                  {verificationResult.activeIngredients.length > 0
                    ? verificationResult.activeIngredients.join(", ")
                    : verificationResult.genericName || "Not available"}
                </p>
              </div>
            </div>

            {(verificationResult.expiryDate ||
              verificationResult.detailUrl ||
              verificationResult.smpcUrl) && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                {verificationResult.expiryDate && (
                  <span>
                    Registration Expiry:{" "}
                    <strong className="text-white">
                      {verificationResult.expiryDate}
                    </strong>
                  </span>
                )}

                <div className="flex flex-wrap items-center gap-3">
               

                  {verificationResult.smpcUrl && (
                    <a
                      href={verificationResult.smpcUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                    >
                      <FileText className="h-3 w-3" />
                      SmPC Leaflet (PDF)
                    </a>
                  )}
                </div>
              </div>
            )}

            <div className="p-3.5 rounded-lg bg-background/40 border border-muted/30">
              <p className="text-xs font-semibold text-gray-300 mb-1 flex items-center gap-1.5">
                <ChevronRight className="h-3.5 w-3.5 text-emerald-400" />
                NAFDAC Registry Details:
              </p>

              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {verificationResult.registryDetails}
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
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />

                <p className="leading-relaxed">
                  {verificationResult.warning}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {history.length > 1 && (
        <Card className="border-emerald-900/20 bg-muted/10">
          <CardHeader className="py-3 px-4">
            <CardTitle className="text-sm font-semibold text-gray-300 flex items-center gap-2">
              <History className="h-4 w-4 text-emerald-400" />
              Recent Verifications
            </CardTitle>
          </CardHeader>

          <CardContent className="px-4 pb-3 space-y-2">
            {history.slice(1).map((item, idx) => (
              <div
                key={`${item.nafdacNumber}-${idx}`}
                className="flex items-center justify-between p-2.5 rounded-lg bg-muted/20 border border-muted/30 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      item.status === "VERIFIED"
                        ? "bg-emerald-400"
                        : "bg-red-400"
                    }`}
                  />

                  <span className="font-medium text-white">
                    {item.brandName}
                  </span>

                  <span className="font-mono text-muted-foreground">
                    ({item.nafdacNumber})
                  </span>
                </div>

                <Badge
                  variant="outline"
                  className={`text-[10px] ${
                    item.status === "VERIFIED"
                      ? "text-emerald-400 border-emerald-800/40"
                      : "text-red-400 border-red-800/40"
                  }`}
                >
                  {getStatusLabel(item.status)}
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