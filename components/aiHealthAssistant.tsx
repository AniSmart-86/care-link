"use client";

import React, { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import {
  ArrowRight,
  Bot,
  Calendar,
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
      text: "Hello! I am NduLink's AI Clinical Health Assistant. Describe your symptoms or how you are feeling in plain words. I'll help assess potential conditions and recommend the best medical specialist for you.",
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

    const userMessage: ChatMessage = {
      id: "user-" + Date.now(),
      sender: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await recommendSpecialtyAI(query);

      if (response && response.success && response.data) {
        const aiMessage: ChatMessage = {
          id: "ai-" + Date.now(),
          sender: "ndulinka-ai",
          text: response.message,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          analysis: response.data,
        };
        setMessages((prev) => [...prev, aiMessage]);
      } else {
        const fallbackMessage: ChatMessage = {
          id: "ai-" + Date.now(),
          sender: "ndulinka-ai",
          text: response?.message || "I had trouble analyzing those symptoms. Please try describing them in a slightly different way or visit our Find Doctors page.",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };
        setMessages((prev) => [...prev, fallbackMessage]);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "An error occurred during symptom assessment");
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
    <div className="space-y-4">
      <Card className="border-emerald-900/30 bg-muted/20 backdrop-blur-sm flex flex-col h-175 max-h-[80vh]">
        {/* Chat Header */}
        <CardHeader className="py-4 px-6 border-b border-emerald-900/30 bg-muted/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-800/40 text-emerald-400">
                  <Bot className="h-5 w-5" />
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-background animate-pulse" />
              </div>
              <div>
                <CardTitle className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  NduLinka AI Health Assistant
                  <Badge variant="outline" className="bg-emerald-900/40 text-emerald-400 border-emerald-700/30 text-[10px]">
                    Clinical AI
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Smart symptom triage, conditions insight & specialist matching
                </CardDescription>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              asChild
              className="hidden sm:inline-flex border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40 hover:text-white text-xs"
            >
              <Link href="/doctors">
                <Stethoscope className="h-3.5 w-3.5 mr-1.5" />
                Browse All Doctors
              </Link>
            </Button>
          </div>
        </CardHeader>

        {/* Chat Conversation Body */}
        <CardContent className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-[88%] sm:max-w-[80%] ${
                msg.sender === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-semibold ${
                  msg.sender === "user"
                    ? "bg-emerald-600 text-white"
                    : "bg-emerald-950/80 border border-emerald-700/50 text-emerald-400"
                }`}
              >
                {msg.sender === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </div>

              {/* Message Content */}
              <div className="space-y-2">
                <div
                  className={`p-3.5 sm:p-4 rounded-2xl text-sm leading-relaxed ${
                    msg.sender === "user"
                      ? "bg-emerald-600 text-white rounded-tr-none shadow-md"
                      : "bg-muted/40 border border-emerald-900/30 text-gray-200 rounded-tl-none shadow-sm"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>

                {/* Structured Analysis Card if AI returned analysis */}
                {msg.analysis && (
                  <div className="p-4 rounded-xl border border-emerald-700/40 bg-linear-to-br from-emerald-950/40 via-muted/40 to-emerald-950/20 space-y-3.5 shadow-lg">
                    {/* Header badge */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-900/30 pb-2.5">
                      <div className="flex items-center gap-2">
                        <HeartPulse className="h-4 w-4 text-emerald-400" />
                        <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                          Recommended Specialty
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-semibold uppercase ${
                            msg.analysis.urgency === "URGENT"
                              ? "bg-red-950/40 border-red-700/50 text-red-300"
                              : msg.analysis.urgency === "MODERATE"
                              ? "bg-amber-950/40 border-amber-700/50 text-amber-300"
                              : "bg-emerald-950/40 border-emerald-700/50 text-emerald-300"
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

                    {/* Possible Conditions */}
                    {msg.analysis.possibleConditions && msg.analysis.possibleConditions.length > 0 && (
                      <div>
                        <p className="text-[11px] font-medium text-muted-foreground uppercase mb-1">
                          Possible Considerations:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.analysis.possibleConditions.map((cond, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded-md bg-muted/60 border border-muted/50 text-xs text-gray-300"
                            >
                              {cond}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Recommended Actions */}
                    {msg.analysis.recommendedActions && msg.analysis.recommendedActions.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-[11px] font-medium text-muted-foreground uppercase">
                          Next Steps & Care Advice:
                        </p>
                        <ul className="space-y-1">
                          {msg.analysis.recommendedActions.map((act, i) => (
                            <li key={i} className="text-xs text-gray-300 flex items-start gap-1.5">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 mt-0.5 shrink-0" />
                              <span>{act}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Fallback note when specialty isn't matched in DB */}
                    {msg.analysis.fallbackNote && (
                      <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-800/40 text-xs text-amber-200">
                        {msg.analysis.fallbackNote}
                      </div>
                    )}

                    {/* Direct Booking CTA */}
                    <div className="pt-2 border-t border-emerald-900/30 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
                      {msg.analysis.recommendedDoctor ? (
                        <Button
                          asChild
                          size="sm"
                          className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-md shadow-emerald-950/40"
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
                          className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-md shadow-emerald-950/40"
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
                        className="w-full sm:w-auto border-emerald-800/40 text-emerald-400 hover:bg-emerald-950/40 text-xs"
                      >
                        <Link href="/doctors">
                          All Verified Doctors
                        </Link>
                      </Button>
                    </div>

                    {/* Disclaimer */}
                    <p className="text-[10px] text-muted-foreground border-t border-emerald-900/20 pt-1.5">
                      ⚠️ {msg.analysis.disclaimer}
                    </p>
                  </div>
                )}

                <span
                  className={`text-[10px] text-muted-foreground block ${
                    msg.sender === "user" ? "text-right" : "text-left"
                  }`}
                >
                  {msg.timestamp}
                </span>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 max-w-[80%] mr-auto">
              <div className="w-8 h-8 rounded-full bg-emerald-950/80 border border-emerald-700/50 text-emerald-400 flex items-center justify-center">
                <Bot className="h-4 w-4" />
              </div>
              <div className="p-3.5 rounded-2xl rounded-tl-none bg-muted/40 border border-emerald-900/30 flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                <span>Analyzing symptoms & matching specialty...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </CardContent>

        {/* Quick Suggestion Chips */}
        <div className="px-4 py-2 bg-muted/20 border-t border-muted/30">
          <p className="text-[11px] text-muted-foreground mb-1.5 flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-emerald-400" /> Quick examples to test:
          </p>
          <div className="flex gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-none">
            {QUICK_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={loading}
                onClick={() => handleSubmit(prompt)}
                className="whitespace-nowrap px-2.5 py-1 rounded-full bg-muted/40 hover:bg-emerald-950/60 border border-emerald-900/30 hover:border-emerald-700/40 text-gray-300 hover:text-emerald-300 transition-colors text-[11px]"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Input Bar */}
        <div className="p-3 sm:p-4 bg-muted/30 border-t border-emerald-900/30">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
            className="flex items-end gap-2"
          >
            <Textarea
              placeholder="Describe your symptoms (e.g. 'I have had a high fever and headache for 2 days')..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={2}
              className="resize-none min-h-12.5 max-h-30 bg-background/80 border-emerald-900/40 focus-visible:ring-emerald-500 text-sm"
            />
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              className="h-12.5 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-md shadow-emerald-950/40 shrink-0"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
          <p className="text-[10px] text-muted-foreground mt-1.5 text-center">
            Press Enter to send. For life-threatening emergencies, call your local emergency service immediately.
          </p>
        </div>
      </Card>
    </div>
  );
};

export default AiHealthAssistant;
