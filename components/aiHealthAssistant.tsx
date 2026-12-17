"use client";

import React, { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import {
  AlertCircle,
  ArrowRight,
  Bot,
  Calendar,
  CheckCheck,
  CheckCircle2,
  HeartPulse,
  Loader2,
  Send,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { recommendSpecialtyAI, SymptomAnalysisResult } from "@/actions/symptom-checker";

interface ChatMessage {
  id: string;
  sender: "user" | "ndulinka-ai";
  text: string;
  timestamp: string;
  analysis?: SymptomAnalysisResult;
  isError?: boolean;
}

const QUICK_PROMPTS = [
  "Chest tightness with rapid heart palpitations",
  "Throbbing migraine headache sensitive to light",
  "Itchy red skin rash across my arms and neck",
  "Severe stomach cramps and constant nausea",
  "Sharp knee and joint stiffness after exercise",
  "Child has a high fever and persistent dry cough",
];

export const AiHealthAssistant: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      sender: "ndulinka-ai",
      text: "Hello! I am NduLinka's AI Clinical Health Assistant. Describe your symptoms or how you are feeling in plain words, and I will help assess potential considerations and match you with the right specialist.",
      timestamp: "Just now",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSubmit = async (textToSubmit?: string) => {
    const query = (textToSubmit || input).trim();
    if (!query || loading) return;

    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const userMessage: ChatMessage = {
      id: "user-" + Date.now(),
      sender: "user",
      text: query,
      timestamp: nowTime,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await recommendSpecialtyAI(query);

      if (!response || !response.success || !response.data) {
        throw new Error(response?.message || "Failed to get a response from the Groq AI endpoint.");
      }

      const aiMessage: ChatMessage = {
        id: "ai-" + Date.now(),
        sender: "ndulinka-ai",
        text: response.message,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        analysis: response.data,
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "An error occurred while contacting the Groq AI endpoint.";
      toast.error(errorMsg);
      setMessages((prev) => [
        ...prev,
        {
          id: "err-" + Date.now(),
          sender: "ndulinka-ai",
          text: errorMsg,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="-mx-3 sm:mx-0">
      <Card className="w-full py-0 gap-0 min-h-0 border-y sm:border border-[#2a3942] bg-[#0b141a] shadow-2xl rounded-none sm:rounded-2xl overflow-hidden flex flex-col h-[calc(100dvh-10rem)] min-h-[500px] max-h-[820px] sm:h-[78vh] sm:min-h-[560px]">
        {/* WhatsApp Top App Bar */}
        <CardHeader className="py-2.5 px-3 sm:px-5 [.border-b]:pb-2.5 border-b border-[#2a3942] bg-[#202c33] shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <div className="w-10 h-10 rounded-full bg-linear-to-br from-[#00a884] to-[#005c4b] flex items-center justify-center text-white shadow-sm">
                  <Bot className="h-5 w-5" />
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#00a884] rounded-full border-2 border-[#202c33]" />
              </div>
              <div className="min-w-0">
                <CardTitle className="text-[15px] sm:text-base font-semibold text-[#e9edef] flex items-center gap-1.5 truncate">
                  <span className="truncate">NduLinka AI Assistant</span>
                  <ShieldCheck className="h-4 w-4 text-[#00a884] shrink-0" />
                </CardTitle>
                <CardDescription className="text-xs text-[#00a884] truncate">
                  {loading ? "typing..." : "online • symptom triage"}
                </CardDescription>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              asChild
              className="shrink-0 border-[#2a3942] bg-[#111b21] text-[#00a884] hover:bg-[#2a3942] hover:text-white text-xs h-8 px-2.5 sm:px-3 rounded-full"
            >
              <Link href="/doctors">
                <Stethoscope className="h-3.5 w-3.5 mr-1.5" />
                <span>Doctors</span>
              </Link>
            </Button>
          </div>
        </CardHeader>

        {/* WhatsApp Wallpaper Chat Feed */}
        <CardContent
          className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 sm:px-5 sm:py-4 space-y-2.5 bg-[#0b141a]"
          style={{
            backgroundImage:
              "radial-gradient(rgba(134, 150, 160, 0.12) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        >
          {/* WhatsApp Date Pill */}
          <div className="flex justify-center pt-1">
            <span className="px-3 py-1 rounded-lg bg-[#182229] text-[11px] font-medium text-[#8696a0] shadow-xs">
              Today
            </span>
          </div>

          {/* WhatsApp Encryption-style Clinical Notice */}
          <div className="flex justify-center pb-1">
            <p className="max-w-md text-center px-3 py-1.5 rounded-lg bg-[#182229]/95 text-[11px] text-[#ffd279]/90 leading-snug shadow-xs">
              Describe your symptoms and a specialty will be recommended
            </p>
          </div>

          {messages.map((msg) => {
            const isUser = msg.sender === "user";
            return (
              <div
                key={msg.id}
                className={`flex flex-col min-w-0 ${
                  isUser ? "items-end" : "items-start"
                }`}
              >
                {/* WhatsApp Chat Bubble */}
                <div
                  className={`relative px-3.5 py-2.5 text-[14.5px] sm:text-[15px] leading-relaxed shadow-sm wrap-break-word ${
                    isUser
                      ? "max-w-[88%] sm:max-w-[76%] bg-[#005c4b] text-[#e9edef] rounded-xl rounded-tr-none"
                      : msg.isError
                      ? "max-w-[94%] sm:max-w-[82%] bg-[#3b181c] border border-red-500/50 text-red-100 rounded-xl rounded-tl-none"
                      : "max-w-[94%] sm:max-w-[82%] bg-[#202c33] text-[#e9edef] rounded-xl rounded-tl-none"
                  }`}
                >
                  {msg.isError && (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-red-300 mb-1">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>Unable to reach AI endpoint</span>
                    </div>
                  )}

                  <p className="whitespace-pre-wrap wrap-break-word">{msg.text}</p>

                  {/* WhatsApp Inline Timestamp + Read Receipt */}
                  <div
                    className={`flex items-center justify-end gap-1 mt-1 text-[10.5px] select-none ${
                      isUser ? "text-[#a6d9cc]" : "text-[#8696a0]"
                    }`}
                  >
                    <span>{msg.timestamp}</span>
                    {isUser && <CheckCheck className="h-3.5 w-3.5 text-[#53bdeb]" />}
                  </div>
                </div>

                {/* WhatsApp Rich Card Attachment for Triage Analysis */}
                {msg.analysis && (
                  <div className="mt-1.5 w-full max-w-[96%] sm:max-w-[82%] min-w-0 p-3.5 sm:p-4 rounded-xl border border-[#2a3942] bg-[#182229] space-y-3.5 shadow-lg text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2a3942] pb-2.5">
                      <div className="flex items-center gap-2">
                        <HeartPulse className="h-4 w-4 text-[#00a884]" />
                        <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#00a884]">
                          Recommended Specialty
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-semibold uppercase ${
                            msg.analysis.urgency === "URGENT"
                              ? "bg-red-950/70 border-red-500/60 text-red-200"
                              : msg.analysis.urgency === "MODERATE"
                              ? "bg-amber-950/70 border-amber-500/60 text-amber-200"
                              : "bg-emerald-950/70 border-[#00a884]/60 text-emerald-200"
                          }`}
                        >
                          {msg.analysis.urgency} Urgency
                        </Badge>
                        <Link href={msg.analysis.recommendedDoctor?.detailUrl || "/doctors"}>
                          <Badge className="bg-[#00a884] hover:bg-[#06cf9c] text-[#111b21] text-xs font-bold cursor-pointer transition-colors">
                            {msg.analysis.specialty} →
                          </Badge>
                        </Link>
                      </div>
                    </div>

                    {msg.analysis.possibleConditions && msg.analysis.possibleConditions.length > 0 && (
                      <div>
                        <p className="text-[11px] font-semibold text-[#8696a0] uppercase mb-1.5">
                          Possible Considerations
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.analysis.possibleConditions.map((cond, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-1 rounded-full bg-[#202c33] border border-[#2a3942] text-xs text-[#e9edef]"
                            >
                              {cond}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {msg.analysis.recommendedActions && msg.analysis.recommendedActions.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold text-[#8696a0] uppercase">
                          Next Steps &amp; Care Advice
                        </p>
                        <ul className="space-y-1.5">
                          {msg.analysis.recommendedActions.map((act, i) => (
                            <li key={i} className="text-[13.5px] sm:text-sm text-[#e9edef] flex items-start gap-2">
                              <CheckCircle2 className="h-4 w-4 text-[#00a884] mt-0.5 shrink-0" />
                              <span>{act}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {msg.analysis.fallbackNote && (
                      <div className="p-2.5 rounded-lg bg-amber-950/50 border border-amber-600/40 text-xs text-amber-200">
                        {msg.analysis.fallbackNote}
                      </div>
                    )}

                    <div className="pt-2 border-t border-[#2a3942] flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
                      {msg.analysis.recommendedDoctor ? (
                        <Button
                          asChild
                          size="sm"
                          className="w-full sm:w-auto bg-[#00a884] hover:bg-[#06cf9c] text-[#111b21] font-bold shadow-sm"
                        >
                          <Link href={msg.analysis.recommendedDoctor.detailUrl}>
                            <Calendar className="h-3.5 w-3.5 mr-2" />
                            {msg.analysis.specialistAvailableInDb
                              ? `Book Dr. ${msg.analysis.recommendedDoctor.name || msg.analysis.specialty}`
                              : `Book General Physician: Dr. ${msg.analysis.recommendedDoctor.name || "Doctor"}`}
                            <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                          </Link>
                        </Button>
                      ) : (
                        <Button
                          asChild
                          size="sm"
                          className="w-full sm:w-auto bg-[#00a884] hover:bg-[#06cf9c] text-[#111b21] font-bold shadow-sm"
                        >
                          <Link href="/doctors">
                            <Calendar className="h-3.5 w-3.5 mr-2" />
                            Browse General Physicians &amp; Doctors
                            <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                          </Link>
                        </Button>
                      )}

                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="w-full sm:w-auto border-[#2a3942] bg-[#202c33] text-[#e9edef] hover:bg-[#2a3942] text-xs"
                      >
                        <Link href="/doctors">All Verified Doctors</Link>
                      </Button>
                    </div>

                    <p className="text-[11px] text-[#8696a0] border-t border-[#2a3942] pt-2">
                      ⚠️ {msg.analysis.disclaimer}
                    </p>
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="flex items-start">
              <div className="px-4 py-3 rounded-xl rounded-tl-none bg-[#202c33] flex items-center gap-2 shadow-sm">
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#8696a0] animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 rounded-full bg-[#8696a0] animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 rounded-full bg-[#8696a0] animate-bounce" />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </CardContent>

        {/* Quick Symptom Chips */}
        <div className="px-3 sm:px-4 py-2 bg-[#111b21] border-t border-[#2a3942] shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto overscroll-x-contain pb-0.5 text-xs scrollbar-none">
            <span className="text-[11px] font-semibold text-[#8696a0] whitespace-nowrap shrink-0">
              Try:
            </span>
            {QUICK_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={loading}
                onClick={() => handleSubmit(prompt)}
                className="whitespace-nowrap px-3 py-1 rounded-full bg-[#202c33] hover:bg-[#005c4b] border border-[#2a3942] hover:border-[#00a884] text-[#d1d7db] hover:text-white transition-colors text-xs font-medium"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* WhatsApp Bottom Composer */}
        <div className="px-2.5 py-2 sm:px-4 sm:py-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-[#202c33] border-t border-[#2a3942] shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
            className="flex items-end gap-2"
          >
            <Textarea
              placeholder="Type your symptoms..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              className="resize-none min-h-11 max-h-28 rounded-3xl bg-[#2a3942] border-0 text-[#e9edef] placeholder:text-[#8696a0] focus-visible:ring-1 focus-visible:ring-[#00a884] text-[15px] px-4 py-2.5"
            />
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="h-11 w-11 rounded-full bg-[#00a884] hover:bg-[#06cf9c] disabled:bg-[#2a3942] disabled:text-[#8696a0] text-[#111b21] font-semibold shadow-md shrink-0 p-0"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
};

export default AiHealthAssistant;
