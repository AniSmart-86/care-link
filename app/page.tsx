"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertCircle, ArrowRight, Bot, Check, ChevronDown, Pill, ShieldCheck, Sparkles, Stethoscope, Video } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { creditBenefits, faqs, features, testimonials } from "@/lib/data";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import Pricing from "@/components/pricing";
import { useState } from "react";

export default function Home() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="bg-background min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-28 pb-20 md:pt-36 md:pb-28">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-900/20 via-background to-background pointer-events-none" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <Badge
                variant={"outline"}
                className="bg-emerald-900/30 border-emerald-700/30 px-4 py-1.5 text-emerald-400 text-sm font-medium inline-flex items-center gap-2"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Healthcare Made Simple & Intelligent
              </Badge>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-tight tracking-tight">
                Connect With Verified Doctors,{" "}
                <span className="gradient-title">Anytime, Anywhere.</span>
              </h1>

              <p className="text-muted-foreground text-lg md:text-xl max-w-lg leading-relaxed">
                Book consultations, join HD video calls, check symptoms with our AI assistant, and verify genuine medications with NAFDAC validation — all in one modern platform.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Button asChild size={"lg"} className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-950/50 px-6">
                  <Link href={"/onboarding"}>
                    Get Started Free <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>

                <Button asChild size={"lg"} variant={"outline"} className="border-emerald-700/40 hover:bg-emerald-950/30 hover:text-white text-emerald-400 bg-transparent">
                  <Link href="/doctors">
                    Find Doctors <Stethoscope className="ml-2 h-4 w-4" />
                  </Link>
                </Button>

                <Button asChild size={"lg"} variant={"ghost"} className="text-muted-foreground hover:text-white hover:bg-muted/30">
                  <Link href="/patient">
                    Patient Portal <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>

              {/* Quick perks preview */}
              <div className="pt-4 border-t border-emerald-900/30 flex flex-wrap items-center gap-6 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-400" /> 2 Free Welcome Credits
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-400" /> Verified Medical Doctors
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-400" /> Encrypted Telehealth
                </span>
              </div>
            </div>

            <div className="relative h-[380px] sm:h-[450px] lg:h-[520px] rounded-2xl overflow-hidden border border-emerald-900/30 shadow-2xl bg-muted/20">
              <Image
                src={"/assets/images/onboarding-img.png"}
                alt="DocLink Healthcare Platform"
                fill
                priority
                className="object-cover rounded-2xl"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent pointer-events-none" />
              
              {/* Floating feature pills on image */}
              <div className="absolute bottom-6 left-6 right-6 flex flex-wrap gap-2">
                <div className="bg-background/90 backdrop-blur-md border border-emerald-700/40 px-3.5 py-1.5 rounded-full flex items-center gap-2 text-xs text-emerald-300 font-medium shadow-md">
                  <Bot className="h-3.5 w-3.5 text-emerald-400" /> AI Symptom Checker
                </div>
                <div className="bg-background/90 backdrop-blur-md border border-emerald-700/40 px-3.5 py-1.5 rounded-full flex items-center gap-2 text-xs text-emerald-300 font-medium shadow-md">
                  <Pill className="h-3.5 w-3.5 text-emerald-400" /> NAFDAC Drug Verification
                </div>
                <div className="bg-background/90 backdrop-blur-md border border-emerald-700/40 px-3.5 py-1.5 rounded-full flex items-center gap-2 text-xs text-emerald-300 font-medium shadow-md">
                  <Video className="h-3.5 w-3.5 text-emerald-400" /> Real-time Video Call
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="py-20 bg-muted/30 border-y border-emerald-900/20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-14 max-w-3xl mx-auto">
            <Badge variant="outline" className="bg-emerald-900/30 border-emerald-700/30 text-emerald-400 mb-3">
              Platform Features
            </Badge>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4">
              Everything You Need For Your Health
            </h2>
            <p className="text-muted-foreground text-base md:text-lg">
              DocLink bridges the gap between patients and medical experts with cutting-edge technology, instant drug verification, and intelligent AI tools.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((item, index) => (
              <Card key={index} className="border-emerald-900/30 bg-muted/20 hover:border-emerald-700/50 hover:bg-muted/40 transition-all duration-300 group">
                <CardHeader className="pb-2">
                  <div className="bg-emerald-950/60 border border-emerald-800/40 p-3 rounded-xl w-fit mb-4 group-hover:scale-105 transition-transform duration-200">
                    {item.icon}
                  </div>
                  <CardTitle className="text-xl font-semibold text-white">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-sm leading-relaxed">{item.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Patient Features Spotlight */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            {/* Feature 1: AI Health Assistant */}
            <Card className="bg-gradient-to-br from-muted/40 to-emerald-950/20 border-emerald-900/30 p-6 md:p-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Bot className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">AI Health Assistant</h3>
                  <p className="text-xs text-emerald-400">Integrated directly into your Patient Dashboard</p>
                </div>
              </div>
              <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                Tell our AI how you're feeling. Receive compassionate analysis, guidance on what conditions may match, and an instant referral to the exact medical specialty you need.
              </p>
              <Button asChild variant="outline" className="border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40 hover:text-white">
                <Link href="/patient?tab=ai-checker">
                  Try AI Health Assistant <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </Card>

            {/* Feature 2: NAFDAC Drug Verification */}
            <Card className="bg-gradient-to-br from-muted/40 to-emerald-950/20 border-emerald-900/30 p-6 md:p-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Pill className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">NAFDAC Drug Verification</h3>
                  <p className="text-xs text-emerald-400">Available in your Patient Dashboard</p>
                </div>
              </div>
              <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                Protect yourself and your family against counterfeit drugs. Look up official NAFDAC registration codes in real-time to inspect manufacturer authenticity and dosage safety.
              </p>
              <Button asChild variant="outline" className="border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40 hover:text-white">
                <Link href="/patient?tab=drug-verification">
                  Verify Your Medication <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </Card>
          </div>
        </div>
      </section>

      {/* Subscription Plans */}
      <section className="py-20 bg-muted/20 border-t border-emerald-900/20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 max-w-2xl mx-auto">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4">Subscription Plans</h2>
            <p className="text-muted-foreground text-base md:text-lg">
              Choose a flexible credit plan that fits your personal or family healthcare requirements.
            </p>
          </div>

          <div>
            <Pricing />
            <Card className="mt-12 border-amber-800/40 hover:border-amber-700/60 bg-amber-950/20 transition-all">
              <CardHeader className="pb-2">
                <CardTitle className="text-base md:text-xl font-bold text-white flex items-center">
                  <AlertCircle className="h-5 w-5 mr-2 text-amber-400 flex-shrink-0" />
                  How Our Transparent Credit System Works
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {creditBenefits.map((item, index) => (
                    <li key={index} className="flex items-start">
                      <div className="mr-3 p-1.5 bg-emerald-900/30 rounded-full mt-0.5">
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      </div>
                      <p className="text-muted-foreground text-sm" dangerouslySetInnerHTML={{ __html: item }} />
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 max-w-2xl mx-auto">
            <Badge variant={"outline"} className="bg-emerald-900/30 border-emerald-700/30 px-4 py-1.5 mb-3 text-emerald-400 text-sm font-medium">
              Success Stories
            </Badge>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4">
              What Our Users Say
            </h2>
            <p className="text-muted-foreground text-base md:text-lg">
              Hear from satisfied patients and certified doctors who rely on DocLink every day.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.map((item, index) => (
              <Card key={index} className="border-emerald-900/30 bg-muted/20 hover:border-emerald-800/40 transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-full bg-emerald-900/30 flex items-center justify-center text-lg font-bold text-emerald-400">
                      <span>{item.initials}</span>
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-white">{item.name}</h3>
                      <p className="text-muted-foreground text-xs">{item.role}</p>
                    </div>
                  </div>
                  <p className="text-muted-foreground text-sm italic">&ldquo;{item.testimonial}&rdquo;</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-20 bg-muted/30 border-t border-emerald-900/20">
        <div className="container mx-auto px-4">
          <Card className="bg-gradient-to-r from-emerald-950/60 via-muted/40 to-emerald-950/60 border-emerald-800/40">
            <CardContent className="p-8 md:p-14 text-center max-w-3xl mx-auto">
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4">
                Ready to Experience Better Healthcare?
              </h2>
              <p className="text-muted-foreground text-base md:text-lg mb-8 max-w-xl mx-auto">
                Join thousands of patients and certified doctors on DocLink. Access consultations, verified medications, and AI support in minutes.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Button asChild size={"lg"} className="bg-emerald-600 hover:bg-emerald-700 text-white w-full sm:w-auto px-8">
                  <Link href="/sign-up">
                    Get Started Free
                  </Link>
                </Button>

                <Button asChild size={"lg"} variant={"outline"} className="border-emerald-700/40 hover:bg-muted/80 hover:text-white text-emerald-400 bg-transparent w-full sm:w-auto">
                  <Link href="/pricing">
                    View Pricing Plans
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-20">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">Frequently Asked Questions</h2>
            <p className="text-muted-foreground text-sm md:text-base">Find answers to common questions about using DocLink.</p>
          </div>

          <div className="space-y-4">
            {faqs.map((item, index) => (
              <div key={index} className="border border-emerald-900/30 bg-muted/20 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleFaq(index)}
                  className="w-full flex items-center justify-between p-4 text-left font-medium text-gray-200 hover:text-white hover:bg-muted/30 transition-colors"
                >
                  <span className="text-sm md:text-base">{item.question}</span>
                  <ChevronDown className={`w-5 h-5 text-emerald-400 transition-transform duration-200 ${openIndex === index ? "rotate-180" : ""}`} />
                </button>
                {openIndex === index && (
                  <div className="p-4 pt-0 text-muted-foreground text-sm border-t border-emerald-900/20 bg-muted/10">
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
