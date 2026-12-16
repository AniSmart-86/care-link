"use client";

import React, { useState, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Camera,
  CheckCircle2,
  FileImage,
  FileText,
  FlaskConical,
  HeartPulse,
  Lightbulb,
  Loader2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { analyzeLabTestAction, LabAnalysisResult } from "@/actions/lab-analyzer";

interface LabTestAnalyzerProps {
  onAnalysisSaved?: (report: LabAnalysisResult) => void;
}

const SAMPLE_REPORTS = [
  {
    label: "Diabetes & Sugar Panel",
    title: "Fasting Blood Sugar & HbA1c Report",
    rawText: "Fasting Glucose: 142 mg/dL (Normal 70-99), HbA1c: 6.8% (Normal <5.7%), Hemoglobin: 13.8 g/dL",
  },
  {
    label: "Cholesterol & Heart Check",
    title: "Lipid Profile Screening",
    rawText: "Total Cholesterol: 228 mg/dL, WBC: 6.4, Hemoglobin: 14.1 g/dL",
  },
  {
    label: "Complete Blood Count & Malaria",
    title: "Fever & Blood Smear Panel",
    rawText: "Hemoglobin: 10.9 g/dL, WBC: 12.6, Malaria Parasite: Positive (+)",
  },
];

export const LabTestAnalyzer: React.FC<LabTestAnalyzerProps> = ({ onAnalysisSaved }) => {
  const [title, setTitle] = useState("");
  const [rawText, setRawText] = useState("");
  const [imagePreview, setImagePreview] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<LabAnalysisResult | null>(null);

  // Live Camera Modal state for desktop/mobile snap
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const snapInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileSelected = (file?: File) => {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      toast.error("Please upload a file smaller than 6MB.");
      return;
    }

    setFileName(file.name);
    if (!title) {
      setTitle(file.name.replace(/\.[^/.]+$/, ""));
    }

    if (file.type.startsWith("text/") || file.name.endsWith(".txt") || file.name.endsWith(".csv")) {
      const reader = new FileReader();
      reader.onload = () => {
        setRawText(String(reader.result || ""));
        toast.success("Lab text loaded from file!");
      };
      reader.readAsText(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(String(reader.result || ""));
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      toast.success(
        isPdf
          ? "Lab PDF attached and ready for AI analysis!"
          : "Lab image attached and ready for AI analysis!"
      );
    };
    reader.readAsDataURL(file);
  };

  const startLiveCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      // Fallback to native mobile camera file input
      snapInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch {
      // If webcam permission is unavailable or on mobile browser, fallback to capture input
      snapInputRef.current?.click();
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const capturePhotoFromVideo = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      setImagePreview(dataUrl);
      setFileName(`Lab-Snap-${new Date().toLocaleTimeString()}.jpg`);
      if (!title) setTitle("Snapped Lab Test Report");
      toast.success("Photo captured!");
    }
    stopCamera();
  };

  const handleAnalyze = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (analyzing) return;

    if (!imagePreview && !rawText.trim()) {
      toast.error("Snap or upload your lab test photo, or type your lab numbers first.");
      return;
    }

    setAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append("title", title.trim() || "Lab Test Result");
      formData.append("rawText", rawText.trim());
      if (imagePreview) {
        formData.append("imageBase64", imagePreview);
      }

      const res = await analyzeLabTestAction(formData);
      if (res.success && res.data) {
        setResult(res.data);
        toast.success("Lab report explained and saved to your Health History!");
        if (onAnalysisSaved) {
          onAnalysisSaved(res.data);
        }
      } else {
        toast.error("Analysis failed.");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error analyzing lab result.");
    } finally {
      setAnalyzing(false);
    }
  };

  const applySample = (sample: (typeof SAMPLE_REPORTS)[number]) => {
    setTitle(sample.title);
    setRawText(sample.rawText);
    setImagePreview("");
    setFileName("");
  };

  return (
    <div className="space-y-6">
      <Card className="border-emerald-900/30 bg-muted/20 backdrop-blur-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-800/40 text-emerald-400">
                <FlaskConical className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-lg sm:text-xl font-bold text-white flex flex-wrap items-center gap-2">
                  AI Lab Test Analyzer
                  <Badge variant="outline" className="bg-emerald-900/30 text-emerald-400 border-emerald-700/30 text-[10px]">
                    Plain-English Guide
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm text-muted-foreground">
                  Snap a photo or upload your lab slip to get clear, jargon-free explanations and wellness tips.
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Snap & Upload Action Row (Mobile-first) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              ref={snapInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*,.pdf,.txt,.csv"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />

            <Button
              type="button"
              onClick={startLiveCamera}
              variant="outline"
              className="h-14 border-emerald-700/50 bg-emerald-950/30 hover:bg-emerald-900/40 text-emerald-300 flex items-center justify-center gap-2.5 text-sm font-semibold"
            >
              <Camera className="h-5 w-5 text-emerald-400" />
              <span>Snap Lab Result</span>
            </Button>

            <Button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              variant="outline"
              className="h-14 border-emerald-900/40 bg-background/60 hover:bg-muted/40 text-gray-200 flex items-center justify-center gap-2.5 text-sm font-semibold"
            >
              <Upload className="h-5 w-5 text-emerald-400" />
              <span>Upload Photo / PDF</span>
            </Button>
          </div>

          {/* Live Webcam Modal */}
          {cameraOpen && (
            <div className="p-4 rounded-xl bg-black border border-emerald-700/50 space-y-3">
              <div className="flex items-center justify-between text-xs text-white">
                <span className="font-semibold flex items-center gap-1.5">
                  <Camera className="h-4 w-4 text-emerald-400" /> Position your lab sheet clearly inside the frame
                </span>
                <button type="button" onClick={stopCamera} className="text-muted-foreground hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full max-h-72 rounded-lg object-cover bg-slate-900"
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={stopCamera}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={capturePhotoFromVideo}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  Capture Photo
                </Button>
              </div>
            </div>
          )}

          {/* Attached File Preview */}
          {imagePreview && (
            <div className="relative p-3 rounded-xl bg-background/70 border border-emerald-800/40 flex items-center gap-3">
              {imagePreview.startsWith("data:application/pdf") ? (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg border border-emerald-900/40 bg-emerald-950/40 flex items-center justify-center text-emerald-400 shrink-0">
                  <FileText className="h-8 w-8" />
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imagePreview}
                  alt="Lab result preview"
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg object-cover border border-emerald-900/40 shrink-0"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-white truncate flex items-center gap-1.5">
                  {imagePreview.startsWith("data:application/pdf") ? (
                    <FileText className="h-4 w-4 text-emerald-400 shrink-0" />
                  ) : (
                    <FileImage className="h-4 w-4 text-emerald-400 shrink-0" />
                  )}
                  {fileName || "Attached Lab Report"}
                </p>
                <p className="text-[11px] text-emerald-400 mt-0.5">Ready for AI reading &amp; analysis</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  setImagePreview("");
                  setFileName("");
                }}
                className="text-red-400 hover:bg-red-950/40"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* Report Details & Optional Text Values Form */}
          <form onSubmit={handleAnalyze} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="labTitle" className="text-xs text-gray-300">
                Report Title (Optional)
              </Label>
              <Input
                id="labTitle"
                placeholder="e.g. Annual Health Screening, Blood Sugar Check..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="bg-background/80 border-emerald-900/40 text-sm h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="labNotes" className="text-xs text-gray-300">
                Paste Lab Values or Add Symptoms/Questions (Optional if image uploaded)
              </Label>
              <Textarea
                id="labNotes"
                rows={3}
                placeholder="Example: Fasting Glucose 142 mg/dL, HbA1c 6.8%, Total Cholesterol 225 mg/dL, Hemoglobin 13.5 g/dL..."
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                className="bg-background/80 border-emerald-900/40 text-xs sm:text-sm resize-none"
              />
            </div>

            {/* Quick Example Chips */}
            <div className="space-y-1.5">
              <p className="text-[11px] text-muted-foreground font-bold flex items-center gap-1">
                 Or try a sample lab panel:
              </p>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_REPORTS.map((sample, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => applySample(sample)}
                    className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 border border-emerald-900/30 text-[11px] text-white  transition-colors"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            <Button
              type="submit"
              disabled={analyzing || (!imagePreview && !rawText.trim())}
              className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-md shadow-emerald-950/40"
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Reading & Translating Lab Results...
                </>
              ) : (
                <>
                  <FlaskConical className="h-4 w-4 mr-2" />
                  Explain My Lab Results
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* AI Interpretation Result */}
      {result && (
        <Card className="border-2 border-emerald-600/40 bg-linear-to-br from-muted/30 via-emerald-950/20 to-muted/30 shadow-2xl">
          <CardHeader className="border-b border-emerald-900/30 pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-lg sm:text-xl font-bold text-white">{result.title}</CardTitle>
                  <Badge
                    className={`text-[10px] uppercase ${
                      result.urgency === "URGENT"
                        ? "bg-red-600 text-white"
                        : result.urgency === "ATTENTION"
                        ? "bg-amber-600 text-white"
                        : "bg-emerald-600 text-white"
                    }`}
                  >
                    {result.urgency === "NORMAL"
                      ? "Looks Healthy"
                      : result.urgency === "ATTENTION"
                      ? "Follow-up Suggested"
                      : "Urgent Review"}
                  </Badge>
                </div>
                <CardDescription className="text-xs text-emerald-400 mt-0.5">
                  {result.testType} • Automatically saved to your Health History
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-5 space-y-6">
            {/* Plain English Summary */}
            <div className="p-4 rounded-xl bg-background/70 border border-emerald-900/40 space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <HeartPulse className="h-4 w-4" />
                Simple Summary
              </h4>
              <p className="text-xs sm:text-sm text-gray-200 leading-relaxed">{result.simpleSummary}</p>
            </div>

            {/* Individual Lab Markers */}
            {result.markers && result.markers.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-300">
                  Test Markers Explained
                </h4>
                <div className="grid grid-cols-1 gap-3">
                  {result.markers.map((m, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-background/60 border border-muted/40 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-white text-sm">{m.name}</p>
                          <p className="text-[11px] text-muted-foreground">Normal Range: {m.referenceRange}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-sm text-white">{m.value}</span>
                          <Badge
                            variant="outline"
                            className={`text-[10px] ${
                              m.status === "NORMAL"
                                ? "bg-emerald-950/60 border-emerald-700/40 text-emerald-400"
                                : m.status === "BORDERLINE"
                                ? "bg-amber-950/60 border-amber-700/40 text-amber-300"
                                : "bg-red-950/60 border-red-700/40 text-red-300"
                            }`}
                          >
                            {m.status}
                          </Badge>
                        </div>
                      </div>
                      <p className="text-xs text-gray-300 leading-relaxed">{m.simpleExplanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Health Tips */}
            {result.healthTips && result.healthTips.length > 0 && (
              <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-800/40 space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                  <Lightbulb className="h-4 w-4 text-emerald-400" />
                  Recommended Health Tips
                </h4>
                <ul className="space-y-2">
                  {result.healthTips.map((tip, i) => (
                    <li key={i} className="text-xs sm:text-sm text-gray-200 flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Doctor Consultation CTA */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-emerald-900/30">
              <Button asChild className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
                <Link href={result.recommendedDoctor?.detailUrl || "/doctors"}>
                  <Calendar className="h-4 w-4 mr-2" />
                  {result.recommendedDoctor
                    ? result.specialistAvailableInDb
                      ? `Consult Dr. ${result.recommendedDoctor.name || result.recommendedSpecialty}`
                      : `Consult General Physician: Dr. ${result.recommendedDoctor.name || "Doctor"}`
                    : "Book Consultation"}
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Link>
              </Button>
              <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                {result.disclaimer}
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default LabTestAnalyzer;
