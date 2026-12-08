"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  FileText,
  FlaskConical,
  Pill,
  Sparkles,
  Stethoscope,
  Video,
} from "lucide-react";
import Link from "next/link";
import { consultationBenefits, faqs, features, testimonials } from "@/lib/data";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

import { useState } from "react";

export default function Home() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="bg-background min-h-screen">
      {/* Hero Section — Focused on AI Lab Test Analyzer */}
      <section className="relative overflow-hidden pt-24 pb-16 md:pt-36 md:pb-28">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top, var(--tw-gradient-stops))] from-emerald-900/20 via-background to-background pointer-events-none" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-center">
            <div className="space-y-6">
              <Badge
                variant={"outline"}
                className="bg-emerald-900/30 border-emerald-700/30 px-4 py-1.5 text-emerald-400 text-xs sm:text-sm font-medium inline-flex items-center gap-2"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                AI-Powered Lab Test Analyzer & Telehealth
              </Badge>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-tight tracking-tight">
                Understand Your{" "}
                <span className="gradient-title">Lab Test Results</span> Instantly.
              </h1>

              <p className="text-muted-foreground text-base md:text-xl max-w-lg leading-relaxed">
                Snap a photo or upload your medical lab report to get clear, simple explanations and actionable health tips in seconds — plus printable PDF health histories and direct video access to verified specialists.
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
                <Button
                  asChild
                  size={"lg"}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-950/50 px-6"
                >
                  <Link href={"/patient?tab=lab-analyzer"}>
                    <Camera className="mr-2 h-4 w-4" />
                    Analyze Lab Result
                  </Link>
                </Button>

                <Button
                  asChild
                  size={"lg"}
                  variant={"outline"}
                  className="border-emerald-700/40 hover:bg-emerald-950/30 hover:text-white text-emerald-400 bg-transparent"
                >
                  <Link href="/doctors">
                    Find Doctors <Stethoscope className="ml-2 h-4 w-4" />
                  </Link>
                </Button>

                <Button
                  asChild
                  size={"lg"}
                  variant={"ghost"}
                  className="text-muted-foreground hover:text-white hover:bg-muted/30"
                >
                  <Link href="/sign-up">
                    Create Free Account <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>

              <div className="pt-4 border-t border-emerald-900/30 flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-400" /> Snap or Upload Lab Reports
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-400" /> Printable PDF Health History
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-400" /> Verified Specialists
                </span>
              </div>
            </div>

            {/* Hero Visual: Interactive AI Lab Test Analyzer Preview */}
            <div className="relative rounded-2xl border border-emerald-800/40 bg-linear-to-br from-muted/50 via-emerald-950/20 to-background p-5 sm:p-7 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-emerald-900/40 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-700/40 text-emerald-400">
                    <FlaskConical className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-white">Lab Result Breakdown</h3>
                    <p className="text-[11px] text-emerald-400">Plain-English Clinical Translation</p>
                  </div>
                </div>
                <Badge className="bg-emerald-600/20 text-emerald-400 border border-emerald-700/40 text-[10px]">
                  Instant AI Insight
                </Badge>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-background/70 border border-emerald-900/30 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-white">Hemoglobin (Oxygen Carrier)</p>
                    <p className="text-[11px] text-muted-foreground">Normal Range: 12.0 - 16.5 g/dL</p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-sm text-white block">13.8 g/dL</span>
                    <Badge variant="outline" className="text-[10px] border-emerald-700/50 text-emerald-400">NORMAL</Badge>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-background/70 border border-amber-900/40 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-white">Fasting Blood Sugar</p>
                    <p className="text-[11px] text-muted-foreground">Normal Range: 70 - 99 mg/dL</p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-sm text-amber-300 block">118 mg/dL</span>
                    <Badge variant="outline" className="text-[10px] border-amber-700/50 text-amber-400">BORDERLINE</Badge>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-800/40 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Simple Summary & Tip</p>
                  <p className="text-xs text-gray-200 leading-relaxed">
                    Your blood oxygen levels are healthy! Your fasting blood sugar is mildly elevated — reducing refined sweets and walking 30 minutes daily can help bring it back to optimal levels.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-2">
                <div className="bg-background/90 border border-emerald-700/40 px-3 py-1.5 rounded-full flex items-center gap-1.5 text-[11px] text-emerald-300 font-medium">
                  <Camera className="h-3.5 w-3.5 text-emerald-400" /> Camera Snap
                </div>
                <div className="bg-background/90 border border-emerald-700/40 px-3 py-1.5 rounded-full flex items-center gap-1.5 text-[11px] text-emerald-300 font-medium">
                  <FileText className="h-3.5 w-3.5 text-emerald-400" /> Export PDF History
                </div>
                <div className="bg-background/90 border border-emerald-700/40 px-3 py-1.5 rounded-full flex items-center gap-1.5 text-[11px] text-emerald-300 font-medium">
                  <Video className="h-3.5 w-3.5 text-emerald-400" /> Video Consultations
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Lab Test Analyzer Spotlight Steps */}
      <section className="py-14 md:py-20 bg-emerald-950/15 border-y border-emerald-900/20">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center mb-10 max-w-2xl mx-auto">
            <Badge variant="outline" className="bg-emerald-900/30 border-emerald-700/30 text-emerald-400 mb-3">
              How Our Lab Analyzer Works
            </Badge>
            <h2 className="text-2xl sm:text-4xl font-bold text-white mb-3">
              From Lab Slip to Clear Answers in 3 Simple Steps
            </h2>
            <p className="text-muted-foreground text-sm md:text-base">
              Stop guessing what complex medical numbers mean. Turn confusing test reports into clear insights.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-emerald-900/30 bg-muted/20">
              <CardHeader className="pb-2">
                <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-800/40 w-fit text-emerald-400 mb-3">
                  <Camera className="h-6 w-6" />
                </div>
                <CardTitle className="text-lg font-bold text-white">1. Snap or Upload</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Use your phone camera to snap a photo of your lab result or upload an image directly from your device.
                </p>
              </CardContent>
            </Card>

            <Card className="border-emerald-900/30 bg-muted/20">
              <CardHeader className="pb-2">
                <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-800/40 w-fit text-emerald-400 mb-3">
                  <Sparkles className="h-6 w-6" />
                </div>
                <CardTitle className="text-lg font-bold text-white">2. Simple Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Our health AI reads each marker, compares it against reference ranges, and explains what it means in plain words.
                </p>
              </CardContent>
            </Card>

            <Card className="border-emerald-900/30 bg-muted/20">
              <CardHeader className="pb-2">
                <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-800/40 w-fit text-emerald-400 mb-3">
                  <FileText className="h-6 w-6" />
                </div>
                <CardTitle className="text-lg font-bold text-white">3. Health Tips & PDF Record</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Get tailored daily wellness advice, save results to your Health History, and print or export as PDF for your doctor.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="py-16 md:py-20 bg-muted/20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 max-w-3xl mx-auto">
            <Badge variant="outline" className="bg-emerald-900/30 border-emerald-700/30 text-emerald-400 mb-3">
              Complete Healthcare Suite
            </Badge>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">
              Everything You Need For Your Health
            </h2>
            <p className="text-muted-foreground text-sm md:text-lg">
              Ndulinka combines intelligent lab analysis, documented health histories, medication safety checks, and verified doctor consultations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((item, index) => (
              <Card key={index} className="border-emerald-900/30 bg-muted/20 hover:border-emerald-700/50 transition-all duration-300">
                <CardHeader className="pb-2">
                  <div className="bg-emerald-950/60 border border-emerald-800/40 p-3 rounded-xl w-fit mb-4">
                    {item.icon}
                  </div>
                  <CardTitle className="text-lg sm:text-xl font-semibold text-white">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">{item.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Transparent Care Overview */}
      <section className="py-16 md:py-20 bg-muted/10 border-t border-emerald-900/20">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-4xl font-bold text-white mb-3">How Consultations Work</h2>
            <p className="text-muted-foreground text-sm md:text-base">
              Simple, transparent pay-per-visit pricing with zero subscriptions.
            </p>
          </div>

          <Card className="mt-8 border-emerald-800/40 bg-emerald-950/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-base md:text-lg font-bold text-white flex items-center">
                <AlertCircle className="h-5 w-5 mr-2 text-emerald-400 shrink-0" />
                Patient-First Care & Transparency
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {consultationBenefits.map((item, index) => (
                  <li key={index} className="flex items-start">
                    <div className="mr-3 p-1 bg-emerald-900/40 rounded-full mt-0.5">
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    </div>
                    <p className="text-muted-foreground text-xs sm:text-sm" dangerouslySetInnerHTML={{ __html: item }} />
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 md:py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 max-w-2xl mx-auto">
            <Badge variant={"outline"} className="bg-emerald-900/30 border-emerald-700/30 px-4 py-1.5 mb-3 text-emerald-400 text-xs sm:text-sm font-medium">
              Success Stories
            </Badge>
            <h2 className="text-2xl sm:text-4xl font-bold text-white mb-4">
              What Our Users Say
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((item, index) => (
              <Card key={index} className="border-emerald-900/30 bg-muted/20">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-11 h-11 rounded-full bg-emerald-900/30 flex items-center justify-center text-base font-bold text-emerald-400">
                      <span>{item.initials}</span>
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-semibold text-white">{item.name}</h3>
                      <p className="text-muted-foreground text-xs">{item.role}</p>
                    </div>
                  </div>
                  <p className="text-muted-foreground text-xs sm:text-sm italic">&ldquo;{item.testimonial}&rdquo;</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-16 md:py-20 bg-muted/20 border-t border-emerald-900/20">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-4xl font-bold text-white mb-3">Frequently Asked Questions</h2>
            <p className="text-muted-foreground text-sm">Clear answers about lab test analysis, health records, and consultations.</p>
          </div>

          <div className="space-y-3">
            {faqs.map((item, index) => (
              <div key={index} className="border border-emerald-900/30 bg-muted/20 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleFaq(index)}
                  className="w-full flex items-center justify-between p-4 text-left font-medium text-gray-200 hover:text-white hover:bg-muted/30 transition-colors"
                >
                  <span className="text-sm md:text-base">{item.question}</span>
                  <ChevronDown className={`w-5 h-5 text-emerald-400 transition-transform duration-200 shrink-0 ${openIndex === index ? "rotate-180" : ""}`} />
                </button>
                {openIndex === index && (
                  <div className="p-4 pt-0 text-muted-foreground text-xs sm:text-sm border-t border-emerald-900/20 bg-muted/10">
                    {item.answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
