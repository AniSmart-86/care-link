"use client";

import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import {
  Calendar,
  Download,
  FileText,
  FlaskConical,
  HeartPulse,
  Lightbulb,
  Printer,
  Stethoscope,
  Trash2,
  User,
} from "lucide-react";
import { format } from "date-fns";
import { LabAnalysisResult, deleteLabReportAction } from "@/actions/lab-analyzer";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { formatNaira, type AppointmentRecord } from "@/lib/types";

interface PatientHealthHistoryProps {
  patient: {
    name: string | null;
    email: string;
    phone?: string | null;
  };
  appointments: AppointmentRecord[];
  labReports: LabAnalysisResult[];
}

export const PatientHealthHistory: React.FC<PatientHealthHistoryProps> = ({
  patient,
  appointments,
  labReports,
}) => {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDeleteLabReport = async (id?: string) => {
    if (!id) return;
    if (!window.confirm("Remove this lab report from your health history?")) return;
    setDeletingId(id);
    try {
      await deleteLabReportAction(id);
      toast.success("Lab report removed.");
      router.refresh();
    } catch {
      toast.error("Failed to remove lab report.");
    } finally {
      setDeletingId(null);
    }
  };

  // Generates a pristine, standalone light-theme medical report document and triggers Save as PDF / Print
  const handlePrintOrExportPdf = () => {
    const printWindow = window.open("", "_blank", "width=900,height=950");
    if (!printWindow) {
      window.print();
      return;
    }

    const generatedDate = format(new Date(), "MMMM d, yyyy 'at' h:mm a");

    const labHtml =
      labReports.length > 0
        ? labReports
            .map(
              (rep) => `
          <div class="section-box">
            <div class="box-header">
              <div>
                <strong>${escapeHtml(rep.title)}</strong>
                <div class="sub">${escapeHtml(rep.testType)} • ${
                rep.createdAt ? format(new Date(rep.createdAt), "MMM d, yyyy") : "Recent"
              }</div>
              </div>
              <span class="badge badge-${rep.urgency.toLowerCase()}">${escapeHtml(rep.urgency)}</span>
            </div>
            <p class="summary">${escapeHtml(rep.simpleSummary)}</p>
            ${
              rep.markers && rep.markers.length > 0
                ? `
              <table>
                <thead>
                  <tr>
                    <th>Biomarker</th>
                    <th>Measured Value</th>
                    <th>Reference Range</th>
                    <th>Status</th>
                    <th>Explanation</th>
                  </tr>
                </thead>
                <tbody>
                  ${rep.markers
                    .map(
                      (m) => `
                    <tr>
                      <td><strong>${escapeHtml(m.name)}</strong></td>
                      <td>${escapeHtml(m.value)}</td>
                      <td>${escapeHtml(m.referenceRange)}</td>
                      <td><strong>${escapeHtml(m.status)}</strong></td>
                      <td>${escapeHtml(m.simpleExplanation)}</td>
                    </tr>
                  `
                    )
                    .join("")}
                </tbody>
              </table>
            `
                : ""
            }
            ${
              rep.healthTips && rep.healthTips.length > 0
                ? `
              <div class="tips">
                <strong>Recommended Health Tips:</strong>
                <ul>
                  ${rep.healthTips.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}
                </ul>
              </div>
            `
                : ""
            }
          </div>
        `
            )
            .join("")
        : `<p class="empty">No AI lab test analyses recorded yet.</p>`;

    const consultHtml =
      appointments.length > 0
        ? `
        <table>
          <thead>
            <tr>
              <th>Date & Time</th>
              <th>Physician & Specialty</th>
              <th>Status</th>
              <th>Reported Concern</th>
              <th>Doctor Clinical Notes</th>
            </tr>
          </thead>
          <tbody>
            ${appointments
              .map(
                (apt) => `
              <tr>
                <td>${format(new Date(apt.startTime), "MMM d, yyyy")}<br/><span class="sub">${format(
                  new Date(apt.startTime),
                  "h:mm a"
                )}</span></td>
                <td><strong>Dr. ${escapeHtml(apt.doctor?.name || "Physician")}</strong><br/><span class="sub">${escapeHtml(
                  apt.doctor?.specialty || ""
                )}</span></td>
                <td>${escapeHtml(apt.status)}${
                  apt.refundStatus && apt.refundStatus !== "NONE"
                    ? `<br/><span class="sub">Refund: ${escapeHtml(apt.refundStatus)}</span>`
                    : ""
                }</td>
                <td>${escapeHtml(apt.patientDescription || "—")}</td>
                <td>${escapeHtml(apt.notes || "No clinical notes recorded.")}</td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      `
        : `<p class="empty">No consultations recorded yet.</p>`;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>NduLinka Patient Health History - ${escapeHtml(patient.name || "Patient")}</title>
          <style>
            * { box-sizing: border-box; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #fff; line-height: 1.5; }
            .doc-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
            .brand { font-size: 24px; font-weight: 800; color: #059669; margin: 0; }
            .doc-title { font-size: 13px; color: #475569; text-transform: uppercase; letter-spacing: 0.06em; margin-top: 4px; }
            .patient-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; margin-bottom: 24px; font-size: 12px; }
            .patient-grid label { display: block; color: #64748b; font-size: 10px; text-transform: uppercase; font-weight: 600; }
            .patient-grid strong { font-size: 13px; color: #0f172a; }
            h2 { font-size: 16px; color: #065f46; border-left: 4px solid #059669; padding-left: 10px; margin: 24px 0 12px; }
            .section-box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; margin-bottom: 16px; page-break-inside: avoid; }
            .box-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; }
            .sub { font-size: 11px; color: #64748b; }
            .summary { font-size: 12px; background: #f1f5f9; padding: 10px; border-radius: 6px; margin: 8px 0 12px; }
            table { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 8px; }
            th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; vertical-align: top; }
            th { background: #f1f5f9; color: #334155; font-weight: 700; text-transform: uppercase; font-size: 10px; }
            .badge { font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 99px; border: 1px solid #cbd5e1; }
            .badge-normal { background: #dcfce7; color: #166534; border-color: #86efac; }
            .badge-attention { background: #fef3c7; color: #92400e; border-color: #fcd34d; }
            .badge-urgent { background: #fee2e2; color: #991b1b; border-color: #fca5a5; }
            .tips { margin-top: 10px; font-size: 11px; background: #ecfdf5; padding: 10px; border-radius: 6px; border: 1px solid #a7f3d0; }
            .tips ul { margin: 4px 0 0 18px; padding: 0; }
            .empty { font-size: 12px; color: #64748b; font-style: italic; }
            .footer { margin-top: 32px; border-top: 1px solid #cbd5e1; padding-top: 10px; font-size: 10px; color: #64748b; text-align: center; }
            @media print { body { padding: 16px; } }
          </style>
        </head>
        <body>
          <div class="doc-header">
            <div>
              <h1 class="brand">NduLinka Medical Record</h1>
              <div class="doc-title">Official Patient Health & Laboratory History</div>
            </div>
            <div style="text-align: right; font-size: 11px; color: #475569;">
              <div><strong>Generated:</strong> ${generatedDate}</div>
              <div><strong>Confidential Clinical Summary</strong></div>
            </div>
          </div>

          <div class="patient-grid">
            <div><label>Patient Name</label><strong>${escapeHtml(patient.name || "Patient")}</strong></div>
            <div><label>Email</label><strong>${escapeHtml(patient.email)}</strong></div>
            <div><label>Phone</label><strong>${escapeHtml(patient.phone || "On File")}</strong></div>
          </div>

          <h2>1. Laboratory Test Analyses (${labReports.length})</h2>
          ${labHtml}

          <h2>2. Clinical Consultations & Doctor Notes (${appointments.length})</h2>
          ${consultHtml}

          <div class="footer">
            This document was compiled by the NduLinka Patient Health Portal. Please present this record to your attending physician during clinical visits.
          </div>

          <script>
            window.onload = function() {
              setTimeout(function() { window.print(); }, 250);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6 print-only-container">
      {/* Header & Print / PDF Controls */}
      <Card className="border-emerald-900/30 bg-muted/20 print-card">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-800/40 text-emerald-400 no-print">
                <FileText className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-lg sm:text-xl font-bold text-white">
                  Personal Health History
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm text-muted-foreground">
                  Comprehensive timeline of your AI lab analyses, doctor consultations, and clinical notes.
                </CardDescription>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 no-print">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handlePrintOrExportPdf}
                className="border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40 text-xs h-9"
              >
                <Printer className="h-4 w-4 mr-1.5" />
                Print Record
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handlePrintOrExportPdf}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-9 font-semibold"
              >
                <Download className="h-4 w-4 mr-1.5" />
                Export as PDF
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs p-3.5 rounded-xl bg-background/60 border border-emerald-900/30">
            <div className="flex items-center gap-2.5">
              <User className="h-4 w-4 text-emerald-400 shrink-0" />
              <div>
                <p className="text-muted-foreground text-[10px] uppercase">Patient Name</p>
                <p className="font-semibold text-white">{patient.name || "Patient"}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <FlaskConical className="h-4 w-4 text-emerald-400 shrink-0" />
              <div>
                <p className="text-muted-foreground text-[10px] uppercase">Lab Reports</p>
                <p className="font-semibold text-white">{labReports.length} Analyzed</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Stethoscope className="h-4 w-4 text-emerald-400 shrink-0" />
              <div>
                <p className="text-muted-foreground text-[10px] uppercase">Consultations</p>
                <p className="font-semibold text-white">{appointments.length} Total Visits</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lab Test Reports Archive */}
      <div className="space-y-4">
        <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
          <FlaskConical className="h-5 w-5 text-emerald-400" />
          Laboratory Test Archive ({labReports.length})
        </h3>

        {labReports.length === 0 ? (
          <Card className="border-emerald-900/20 bg-muted/10 p-6 text-center text-xs text-muted-foreground">
            No lab reports analyzed yet. Use the Lab Analyzer tab to snap or upload your test results.
          </Card>
        ) : (
          <div className="space-y-4">
            {labReports.map((report, index) => (
              <Card key={report.id || index} className="border-emerald-900/30 bg-muted/20 print-card">
                <CardHeader className="pb-3 border-b border-emerald-900/20">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-base font-bold text-white">{report.title}</CardTitle>
                        <Badge
                          variant="outline"
                          className={`text-[10px] ${
                            report.urgency === "URGENT"
                              ? "border-red-700/50 text-red-400"
                              : report.urgency === "ATTENTION"
                              ? "border-amber-700/50 text-amber-400"
                              : "border-emerald-700/50 text-emerald-400"
                          }`}
                        >
                          {report.urgency}
                        </Badge>
                      </div>
                      <CardDescription className="text-xs text-muted-foreground mt-0.5">
                        {report.testType} •{" "}
                        {report.createdAt
                          ? format(new Date(report.createdAt), "MMM d, yyyy 'at' h:mm a")
                          : "Saved"}
                      </CardDescription>
                    </div>

                    {report.id && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={deletingId === report.id}
                        onClick={() => handleDeleteLabReport(report.id)}
                        className="h-8 w-8 text-muted-foreground hover:text-red-400 no-print"
                        title="Delete Report"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="pt-4 space-y-4 text-xs sm:text-sm">
                  <p className="text-gray-200 leading-relaxed bg-background/50 p-3 rounded-lg border border-muted/30">
                    <HeartPulse className="h-4 w-4 text-emerald-400 inline mr-1.5 mb-0.5" />
                    {report.simpleSummary}
                  </p>

                  {report.markers && report.markers.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-emerald-900/30 bg-muted/40 text-muted-foreground text-[10px] uppercase">
                            <th className="py-2 px-3">Marker</th>
                            <th className="py-2 px-3">Value</th>
                            <th className="py-2 px-3">Normal Range</th>
                            <th className="py-2 px-3">Status</th>
                            <th className="py-2 px-3">Plain-English Note</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-emerald-900/20">
                          {report.markers.map((m, i) => (
                            <tr key={i}>
                              <td className="py-2 px-3 font-semibold text-white whitespace-nowrap">{m.name}</td>
                              <td className="py-2 px-3 font-mono text-white whitespace-nowrap">{m.value}</td>
                              <td className="py-2 px-3 text-muted-foreground whitespace-nowrap">{m.referenceRange}</td>
                              <td className="py-2 px-3 whitespace-nowrap">
                                <Badge variant="outline" className="text-[10px]">
                                  {m.status}
                                </Badge>
                              </td>
                              <td className="py-2 px-3 text-gray-300">{m.simpleExplanation}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {report.healthTips && report.healthTips.length > 0 && (
                    <div className="p-3 rounded-lg bg-emerald-950/20 border border-emerald-900/30 text-xs space-y-1">
                      <p className="font-semibold text-emerald-400 flex items-center gap-1.5">
                        <Lightbulb className="h-3.5 w-3.5" /> Health Recommendations:
                      </p>
                      <ul className="list-disc pl-5 space-y-1 text-gray-300">
                        {report.healthTips.map((tip, tIdx) => (
                          <li key={tIdx}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Clinical Consultations & Doctor Notes Table */}
      <div className="space-y-4">
        <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
          <Calendar className="h-5 w-5 text-emerald-400" />
          Consultations & Clinical Notes ({appointments.length})
        </h3>

        <Card className="border-emerald-900/30 bg-muted/20 overflow-hidden print-card">
          {appointments.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              No consultation records on file yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-emerald-900/30 bg-muted/40 text-muted-foreground text-[10px] uppercase">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Physician</th>
                    <th className="py-3 px-4">Status & Fee</th>
                    <th className="py-3 px-4">Patient Concern</th>
                    <th className="py-3 px-4">Doctor Clinical Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-900/20">
                  {appointments.map((apt) => (
                    <tr key={apt.id} className="align-top hover:bg-muted/20">
                      <td className="py-3 px-4 whitespace-nowrap text-gray-300">
                        <p className="font-medium text-white">
                          {format(new Date(apt.startTime), "MMM d, yyyy")}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {format(new Date(apt.startTime), "h:mm a")}
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-semibold text-white">Dr. {apt.doctor?.name}</p>
                        <p className="text-[11px] text-emerald-400">{apt.doctor?.specialty}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap space-y-1">
                        <Badge variant="outline" className="text-[10px] block w-fit">
                          {apt.status}
                        </Badge>
                        {apt.amountPaid && (
                          <span className="text-[10px] text-muted-foreground block">
                            {formatNaira(apt.amountPaid)}
                          </span>
                        )}
                        {apt.refundStatus && apt.refundStatus !== "NONE" && (
                          <Badge
                            variant="outline"
                            className={`text-[10px] block w-fit ${
                              apt.refundStatus === "PAID"
                                ? "text-emerald-400 border-emerald-700/40"
                                : "text-amber-400 border-amber-700/40"
                            }`}
                          >
                            Refund: {apt.refundStatus}
                          </Badge>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-300 max-w-xs">
                        {apt.patientDescription || "—"}
                      </td>
                      <td className="py-3 px-4 text-gray-200 max-w-sm whitespace-pre-line">
                        {apt.notes || <span className="italic text-muted-foreground">No notes added</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export default PatientHealthHistory;
