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
  Sparkles,
  Stethoscope,
  User,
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
    <div className="w-full">
      <Card className="border border-emerald-500/30 bg-slate-950 shadow-2xl rounded-2xl overflow-hidden flex flex-col h-[75vh] min-h-[540px] max-h-[820px]">
        {/* Social Chat Header */}
        <CardHeader className="py-3.5 px-4 sm:px-6 border-b border-slate-800 bg-slate-900/95 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-linear-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white shadow-md shadow-emerald-950/60">
                  <Bot className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 rounded-full border-2 border-slate-900" />
              </div>
              <div className="min-w-0">
                <CardTitle className="text-sm sm:text-base font-bold text-white flex items-center gap-2 truncate">
                  NduLinka AI Assistant
                  <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold px-2 py-0">
                    Groq AI
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs text-emerald-400/90 flex items-center gap-1.5 truncate">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Active now • Symptom triage &amp; specialist matching
                </CardDescription>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              asChild
              className="shrink-0 border-emerald-500/40 bg-emerald-950/50 text-emerald-300 hover:bg-emerald-900/60 hover:text-white text-xs h-9"
            >
              <Link href="/doctors">
                <Stethoscope className="h-3.5 w-3.5 sm:mr-1.5" />
                <span className="hidden sm:inline">Browse Doctors</span>
              </Link>
            </Button>
          </div>
        </CardHeader>

        {/* Social Chat Feed */}
        <CardContent className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 bg-slate-900/75">
          {/* Date pill */}
          <div className="flex justify-center">
            <span className="px-3 py-1 rounded-full bg-slate-800/90 border border-slate-700/70 text-[11px] font-medium text-slate-300">
              Today • Private Clinical Chat
            </span>
          </div>

          {messages.map((msg) => {
            const isUser = msg.sender === "user";
            return (
              <div
                key={msg.id}
                className={`flex items-end gap-2.5 max-w-[92%] sm:max-w-[80%] ${
                  isUser ? "ml-auto flex-row-reverse" : "mr-auto"
                }`}
              >
                {/* Avatar */}
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-semibold shadow-sm ${
                    isUser
                      ? "bg-emerald-600 text-white"
                      : msg.isError
                      ? "bg-red-950 border border-red-600/60 text-red-400"
                      : "bg-slate-800 border border-emerald-500/40 text-emerald-400"
                  }`}
                >
                  {isUser ? (
                    <User className="h-4 w-4" />
                  ) : msg.isError ? (
                    <AlertCircle className="h-4 w-4" />
                  ) : (
                    <Bot className="h-4 w-4" />
                  )}
                </div>

                {/* Bubble + Structured Card */}
                <div className={`space-y-2 min-w-0 ${isUser ? "items-end" : "items-start"} flex flex-col`}>
                  {!isUser && (
                    <span className="text-[11px] font-medium text-slate-400 px-1">
                      NduLinka AI
                    </span>
                  )}

                  <div
                    className={`px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-md ${
                      isUser
                        ? "bg-emerald-600 text-white rounded-br-xs"
                        : msg.isError
                        ? "bg-red-950/70 border border-red-600/50 text-red-100 rounded-bl-xs"
                        : "bg-slate-800 border border-slate-700/90 text-slate-100 rounded-bl-xs"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                    <div
                      className={`flex items-center gap-1 mt-1.5 text-[10px] ${
                        isUser ? "justify-end text-emerald-100/80" : "justify-start text-slate-400"
                      }`}
                    >
                      <span>{msg.timestamp}</span>
                      {isUser && <CheckCheck className="h-3 w-3 text-emerald-100" />}
                    </div>
                  </div>

                  {/* Structured Analysis Card */}
                  {msg.analysis && (
                    <div className="w-full p-4 rounded-2xl border border-emerald-500/35 bg-slate-800/95 space-y-3.5 shadow-xl">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 pb-2.5">
                        <div className="flex items-center gap-2">
                          <HeartPulse className="h-4 w-4 text-emerald-400" />
                          <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                            Recommended Specialty
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-semibold uppercase ${
                              msg.analysis.urgency === "URGENT"
                                ? "bg-red-950/60 border-red-500/60 text-red-200"
                                : msg.analysis.urgency === "MODERATE"
                                ? "bg-amber-950/60 border-amber-500/60 text-amber-200"
                                : "bg-emerald-950/60 border-emerald-500/60 text-emerald-200"
                            }`}
                          >
                            {msg.analysis.urgency} Urgency
                          </Badge>
                          <Link href={msg.analysis.recommendedDoctor?.detailUrl || "/doctors"}>
                            <Badge className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition-colors">
                              {msg.analysis.specialty} →
                            </Badge>
                          </Link>
                        </div>
                      </div>

                      {msg.analysis.possibleConditions && msg.analysis.possibleConditions.length > 0 && (
                        <div>
                          <p className="text-[11px] font-semibold text-slate-300 uppercase mb-1.5">
                            Possible Considerations:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {msg.analysis.possibleConditions.map((cond, i) => (
                              <span
                                key={i}
                                className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs text-slate-200"
                              >
                                {cond}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {msg.analysis.recommendedActions && msg.analysis.recommendedActions.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-semibold text-slate-300 uppercase">
                            Next Steps &amp; Care Advice:
                          </p>
                          <ul className="space-y-1.5">
                            {msg.analysis.recommendedActions.map((act, i) => (
                              <li key={i} className="text-xs text-slate-200 flex items-start gap-2">
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 mt-0.5 shrink-0" />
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

                      <div className="pt-2 border-t border-slate-700 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
                        {msg.analysis.recommendedDoctor ? (
                          <Button
                            asChild
                            size="sm"
                            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-md"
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
                            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-md"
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
                          className="w-full sm:w-auto border-slate-600 text-slate-200 hover:bg-slate-700 text-xs"
                        >
                          <Link href="/doctors">All Verified Doctors</Link>
                        </Button>
                      </div>

                      <p className="text-[11px] text-slate-400 border-t border-slate-700/80 pt-2">
                        ⚠️ {msg.analysis.disclaimer}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-end gap-2.5 max-w-[80%] mr-auto">
              <div className="w-8 h-8 rounded-full bg-slate-800 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
                <Bot className="h-4 w-4" />
              </div>
              <div className="px-4 py-3 rounded-2xl rounded-bl-xs bg-slate-800 border border-slate-700/90 flex items-center gap-2 text-sm text-slate-200 shadow-md">
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce" />
                </div>
                <span className="text-xs text-slate-300 ml-1">NduLinka AI is typing...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </CardContent>

        {/* Quick Suggestion Chips */}
        <div className="px-4 py-2.5 bg-slate-950 border-t border-slate-800 shrink-0">
          <p className="text-[11px] font-medium text-slate-400 mb-1.5 flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-emerald-400" /> Quick symptoms:
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1 text-xs scrollbar-none">
            {QUICK_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={loading}
                onClick={() => handleSubmit(prompt)}
                className="whitespace-nowrap px-3 py-1.5 rounded-full bg-slate-800 hover:bg-emerald-900/70 border border-slate-700 hover:border-emerald-500/50 text-slate-200 hover:text-emerald-200 transition-colors text-xs font-medium"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Social Chat Composer */}
        <div className="p-3 sm:p-4 bg-slate-950 border-t border-slate-800 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
            className="flex items-end gap-2.5"
          >
            <Textarea
              placeholder="Message NduLinka AI... (e.g. 'I have had a high fever and headache for 2 days')"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              className="resize-none min-h-11 max-h-28 rounded-2xl bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-400 focus-visible:ring-emerald-500 text-sm px-4 py-2.5"
            />
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              className="h-11 w-11 sm:w-auto sm:px-5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-lg shadow-emerald-950/60 shrink-0"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline ml-2">Send</span>
                </>
              )}
            </Button>
          </form>
          <p className="text-[11px] text-slate-400 mt-1.5 text-center">
            Press Enter to send • Powered by Groq • For emergencies, call local emergency services immediately.
          </p>
        </div>
      </Card>
    </div>
  );
};

export default AiHealthAssistant;
