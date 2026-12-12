"use client";

import React, { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Grid,
  Layout,
  Loader2,
  Maximize,
  Mic,
  MicOff,
  Minimize,
  PhoneOff,
  Save,
  ShieldCheck,
  Stethoscope,
  User,
  Video as VideoIcon,
  VideoOff,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { addAppointmentNotes } from "@/actions/patient";
import { getAppointmentDetails } from "@/actions/appointments";
import type { AppointmentRecord } from "@/lib/types";

interface OpenTokPublisher {
  publishVideo: (enabled: boolean) => void;
  publishAudio: (enabled: boolean) => void;
  destroy: () => void;
}

interface OpenTokSession {
  on: (event: string, cb: (payload: { stream?: unknown }) => void) => void;
  subscribe: (
    stream: unknown,
    targetElement: string,
    properties: Record<string, unknown>,
    cb: (error?: Error | null) => void
  ) => void;
  publish: (publisher: OpenTokPublisher, cb: (error?: Error | null) => void) => void;
  connect: (token: string, cb: (error?: Error | null) => void) => void;
  disconnect: () => void;
}

interface OpenTokGlobal {
  initSession: (appId: string, sessionId: string) => OpenTokSession;
  initPublisher: (
    targetElement: string,
    properties: Record<string, unknown>,
    cb: (error?: Error | null) => void
  ) => OpenTokPublisher;
}

declare global {
  interface Window {
    OT?: OpenTokGlobal;
  }
}

interface VideoCallProps {
  sessionId: string;
  token: string;
  appointmentId?: string;
}

export const VideoCall: React.FC<VideoCallProps> = ({
  sessionId,
  token,
  appointmentId,
}) => {
  const router = useRouter();
  const appId = process.env.NEXT_PUBLIC_VONAGE_APPLICATION_ID;

  // Video session states
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [remoteParticipantJoined, setRemoteParticipantJoined] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);

  // UI modes & drawer states
  const [layoutMode, setLayoutMode] = useState<"pip" | "grid">("pip");
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showEndCallDialog, setShowEndCallDialog] = useState(false);
  const [callEnded, setCallEnded] = useState(false);

  // Appointment & Call timer
  const [callDuration, setCallDuration] = useState(0);
  const [appointmentInfo, setAppointmentInfo] = useState<AppointmentRecord | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string>("PATIENT");
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  const sessionRef = useRef<OpenTokSession | null>(null);
  const publisherRef = useRef<OpenTokPublisher | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Fetch appointment metadata if appointmentId is passed
  useEffect(() => {
    if (appointmentId) {
      getAppointmentDetails(appointmentId)
        .then((res) => {
          if (res?.success && res.appointment) {
            setAppointmentInfo(res.appointment);
            setCurrentUserRole(res.currentUserRole);
            setClinicalNotes(res.appointment.notes || "");
          }
        })
        .catch((err) => {
          console.warn("Could not fetch appointment details:", err.message);
        });
    }
  }, [appointmentId]);

  // Call duration counter
  useEffect(() => {
    if (isConnected) {
      timerIntervalRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [isConnected]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleScriptLoad = () => {
    if (!window.OT) {
      const message = "Video communication engine did not initialize. Please refresh and try again.";
      setConnectionError(message);
      toast.error(message);
      setIsLoading(false);
      return;
    }
    initializeSession();
  };

  const initializeSession = () => {
    if (!sessionId || !token || !appId || !window.OT) {
      const message = "Video credentials are missing. Check the appointment link and Vonage configuration.";
      setConnectionError(message);
      toast.error(message);
      setIsLoading(false);
      return;
    }

    try {
      setConnectionError(null);
      const session = window.OT.initSession(appId, sessionId);
      sessionRef.current = session;

      session.on("streamCreated", (event) => {
        setRemoteParticipantJoined(true);
        session.subscribe(
          event.stream,
          "subscriber",
          {
            insertMode: "replace",
            width: "100%",
            height: "100%",
          },
          (error) => {
            if (error) {
              console.error("Subscriber error", error);
              toast.error("Error connecting to remote video stream");
            }
          }
        );
      });

      session.on("streamDestroyed", () => {
        setRemoteParticipantJoined(false);
        toast.info("The other participant has left the room");
      });

      session.on("sessionConnected", () => {
        setIsConnected(true);
        setIsLoading(false);
        setConnectionError(null);

        if (!window.OT) return;
        const publisher = window.OT.initPublisher(
          "publisher",
          {
            insertMode: "replace",
            width: "100%",
            height: "100%",
            publishAudio: isAudioEnabled,
            publishVideo: isVideoEnabled,
          },
          (error) => {
            if (error) {
              console.error("Publisher error:", error);
              const message = error.message
                ? `Unable to access camera or microphone: ${error.message}`
                : "Unable to access camera or microphone. Check your browser permissions.";
              setConnectionError(message);
              toast.error(message);
            } else if (sessionRef.current && publisherRef.current) {
              sessionRef.current.publish(publisherRef.current, (pubErr) => {
                if (pubErr) {
                  console.error("Publishing error:", pubErr);
                  const message = pubErr.message || "Unable to publish your audio and video.";
                  setConnectionError(message);
                  toast.error(message);
                }
              });
            }
          }
        );
        publisherRef.current = publisher;
      });

      session.on("sessionDisconnected", () => {
        setIsConnected(false);
      });

      session.connect(token, (error) => {
        if (error) {
          console.error("Connection error:", error);
          const message = error.message
            ? `Failed to connect to the consultation session: ${error.message}`
            : "Failed to connect to the consultation session. Check your internet connection and try again.";
          setConnectionError(message);
          toast.error(message);
          setIsLoading(false);
        }
      });
    } catch (err: unknown) {
      console.error("Session init failed:", err);
      const message =
        "Failed to initialize video call: " +
        (err instanceof Error ? err.message : "Unknown error");
      setConnectionError(message);
      toast.error(message);
      setIsLoading(false);
    }
  };

  const toggleVideo = () => {
    if (publisherRef.current) {
      const nextState = !isVideoEnabled;
      publisherRef.current.publishVideo(nextState);
      setIsVideoEnabled(nextState);
    }
  };

  const toggleAudio = () => {
    if (publisherRef.current) {
      const nextState = !isAudioEnabled;
      publisherRef.current.publishAudio(nextState);
      setIsAudioEnabled(nextState);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const handleEndCall = () => {
    if (publisherRef.current) {
      publisherRef.current.destroy();
      publisherRef.current = null;
    }
    if (sessionRef.current) {
      sessionRef.current.disconnect();
      sessionRef.current = null;
    }
    setShowEndCallDialog(false);
    setCallEnded(true);
  };

  const handleSaveNotes = async () => {
    if (!appointmentId || isSavingNotes) return;
    setIsSavingNotes(true);
    try {
      const formData = new FormData();
      formData.append("appointmentId", appointmentId);
      formData.append("notes", clinicalNotes);
      await addAppointmentNotes(formData);
      toast.success("Clinical notes saved successfully!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save notes");
    } finally {
      setIsSavingNotes(false);
    }
  };

  useEffect(() => {
    return () => {
      if (publisherRef.current) {
        try {
          publisherRef.current.destroy();
        } catch {}
      }
      if (sessionRef.current) {
        try {
          sessionRef.current.disconnect();
        } catch {}
      }
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, []);

  // Post-Call Concluded View
  if (callEnded) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-emerald-900/40 rounded-2xl p-8 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center border border-emerald-500/30">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Consultation Concluded</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Your secure telehealth video session has ended.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-xs space-y-2 text-left">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Session Duration:</span>
              <strong className="text-white font-mono">{formatTimer(callDuration)}</strong>
            </div>
            {appointmentInfo && (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Doctor:</span>
                  <strong className="text-emerald-400">Dr. {appointmentInfo.doctor?.name}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Specialty:</span>
                  <strong className="text-white">{appointmentInfo.doctor?.specialty}</strong>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <Button
              onClick={() => router.push(currentUserRole === "DOCTOR" ? "/doctor" : "/patient")}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
            >
              Return to {currentUserRole === "DOCTOR" ? "Doctor Dashboard" : "Patient Portal"}
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push("/")}
              className="w-full border-slate-700 text-gray-300 hover:bg-slate-800"
            >
              Go to Homepage
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Invalid params view
  if (!sessionId || !token || !appId) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-red-900/40 rounded-2xl p-8 text-center space-y-4">
          <AlertCircle className="h-12 w-12 text-red-400 mx-auto" />
          <h2 className="text-xl font-bold text-white">Invalid Consultation Session</h2>
          <p className="text-sm text-muted-foreground">
            Missing required video credentials or the appointment token has expired.
          </p>
          <Button
            onClick={() => router.push(currentUserRole === "DOCTOR" ? "/doctor" : "/patient")}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Script
        src="https://unpkg.com/@vonage/client-sdk-video@latest/dist/js/opentok.js"
        onLoad={handleScriptLoad}
        onError={() => {
          const message = "Failed to load the video communication engine. Check your internet connection and refresh.";
          setConnectionError(message);
          toast.error(message);
          setIsLoading(false);
        }}
      />

      <div
        ref={containerRef}
        className="relative h-screen w-screen overflow-hidden bg-slate-950 text-white flex flex-col select-none"
      >
        {/* Top Header Bar */}
        <header className="h-16 px-4 sm:px-6 bg-slate-900/80 backdrop-blur-md border-b border-slate-800/80 flex items-center justify-between z-20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-950/80 border border-emerald-700/50 text-emerald-400">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm sm:text-base text-white">
                  {appointmentInfo
                    ? currentUserRole === "DOCTOR"
                      ? `Patient: ${appointmentInfo.patient?.name || "Patient"}`
                      : `Dr. ${appointmentInfo.doctor?.name || "Doctor"} (${appointmentInfo.doctor?.specialty || "Specialist"})`
                    : "NduLinka Telehealth Consultation"}
                </span>
                <Badge
                  variant="outline"
                  className="hidden sm:inline-flex bg-emerald-950/60 border-emerald-800/50 text-emerald-400 text-[10px]"
                >
                  <ShieldCheck className="h-3 w-3 mr-1" /> Encrypted HD
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {remoteParticipantJoined
                  ? "Both participants connected"
                  : isConnected
                  ? "Waiting for other participant to join..."
                  : "Connecting to secure room..."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Live Timer */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950 border border-slate-800 text-xs font-mono font-medium text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{formatTimer(callDuration)}</span>
            </div>

            {/* Notes Toggle Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsNotesOpen((prev) => !prev)}
              className={`border-slate-800 text-xs hidden sm:flex items-center gap-1.5 ${
                isNotesOpen ? "bg-emerald-950/60 text-emerald-400 border-emerald-700/50" : "bg-slate-900 text-gray-300"
              }`}
            >
              <FileText className="h-4 w-4" />
              <span>{currentUserRole === "DOCTOR" ? "Clinical Notes" : "Visit Details"}</span>
            </Button>

            {/* Fullscreen Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleFullscreen}
              className="text-gray-400 hover:text-white h-9 w-9"
            >
              {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </Button>
          </div>
        </header>

        {/* Video Stage & Side Drawer Container */}
        <div className="relative flex-1 flex overflow-hidden">
          {/* Main Stage Viewport */}
          <main className="relative flex-1 h-full w-full bg-slate-950 overflow-hidden">
            {connectionError && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950 p-4">
                <div className="w-full max-w-lg space-y-4 rounded-2xl border border-red-900/40 bg-slate-900 p-6 text-center">
                  <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
                  <h2 className="text-lg font-bold text-white">Unable to connect</h2>
                  <p className="break-words text-sm text-muted-foreground">{connectionError}</p>
                  <p className="text-xs text-muted-foreground">
                    Confirm the Vonage application ID and private key are configured, and allow camera and microphone access.
                  </p>
                  <Button
                    onClick={() =>
                      router.push(currentUserRole === "DOCTOR" ? "/doctor" : "/patient")
                    }
                    className="bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    Back to Dashboard
                  </Button>
                </div>
              </div>
            )}

            {/* Loading state before session connection */}
            {isLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 z-10 space-y-4">
                <div className="relative">
                  <div className="w-20 h-20 rounded-full border-2 border-emerald-500/30 border-t-emerald-500 animate-spin" />
                  <Stethoscope className="absolute inset-0 m-auto h-8 w-8 text-emerald-400" />
                </div>
                <p className="text-white font-medium text-sm">
                  Establishing encrypted media stream...
                </p>
                <p className="text-xs text-muted-foreground">
                  Checking camera, microphone, and encryption keys
                </p>
              </div>
            )}

            {/* Layout Mode: Picture-in-Picture (Default Cinema) */}
            {layoutMode === "pip" && (
              <div className="relative w-full h-full">
                {/* Remote Participant (Subscriber) - Dominant full screen */}
                <div className="relative w-full h-full bg-slate-900 flex items-center justify-center">
                  <div id="subscriber" className="w-full h-full object-cover" />

                  {/* Remote fallback avatar if remote participant hasn't joined or video is off */}
                  {!remoteParticipantJoined && !isLoading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/95 space-y-4">
                      <div className="relative flex items-center justify-center">
                        <span className="absolute w-36 h-36 rounded-full bg-emerald-500/10 animate-ping" />
                        <span className="absolute w-28 h-28 rounded-full bg-emerald-500/20" />
                        <div className="relative w-20 h-20 rounded-full bg-slate-800 border-2 border-emerald-500/40 flex items-center justify-center text-emerald-400">
                          {currentUserRole === "DOCTOR" ? <User className="h-10 w-10" /> : <Stethoscope className="h-10 w-10" />}
                        </div>
                      </div>
                      <div className="text-center space-y-1">
                        <h3 className="text-lg font-bold text-white">
                          Waiting for {currentUserRole === "DOCTOR" ? "Patient" : "Doctor"} to join...
                        </h3>
                        <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                          The room is active and ready. Your video will automatically sync as soon as they enter.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Remote Participant Label */}
                  {remoteParticipantJoined && (
                    <div className="absolute top-4 left-4 px-3 py-1.5 rounded-lg bg-slate-900/80 backdrop-blur-md border border-slate-800 text-xs text-white font-medium flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span>
                        {appointmentInfo
                          ? currentUserRole === "DOCTOR"
                            ? appointmentInfo.patient?.name || "Patient"
                            : `Dr. ${appointmentInfo.doctor?.name || "Doctor"}`
                          : "Remote Participant"}
                      </span>
                    </div>
                  )}
                </div>

                {/* Local Participant (Publisher) - Floating Picture-in-Picture window */}
                <div className="absolute bottom-24 right-4 sm:right-6 w-36 h-48 sm:w-56 sm:h-40 rounded-2xl overflow-hidden shadow-2xl border-2 border-emerald-600/50 bg-slate-900 z-10 transition-all duration-300">
                  <div id="publisher" className="w-full h-full object-cover" />

                  {/* Local video off overlay */}
                  {!isVideoEnabled && (
                    <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center text-muted-foreground space-y-1">
                      <VideoOff className="h-8 w-8 text-red-400" />
                      <span className="text-[10px]">Camera off</span>
                    </div>
                  )}

                  <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 backdrop-blur-sm text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                    <span>You</span>
                    {!isAudioEnabled && <MicOff className="h-3 w-3 text-red-400" />}
                  </div>
                </div>
              </div>
            )}

            {/* Layout Mode: Side-by-Side Split Grid */}
            {layoutMode === "grid" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 h-full w-full pb-24">
                {/* Local Participant */}
                <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 flex items-center justify-center">
                  <div id="publisher" className="w-full h-full object-cover" />
                  {!isVideoEnabled && (
                    <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center text-muted-foreground space-y-1">
                      <VideoOff className="h-10 w-10 text-red-400" />
                      <span className="text-xs">Camera off</span>
                    </div>
                  )}
                  <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-sm text-xs text-white font-medium flex items-center gap-1.5">
                    <span className="text-emerald-400 font-semibold">You</span>
                    {!isAudioEnabled && <MicOff className="h-3.5 w-3.5 text-red-400" />}
                  </div>
                </div>

                {/* Remote Participant */}
                <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 flex items-center justify-center">
                  <div id="subscriber" className="w-full h-full object-cover" />
                  {!remoteParticipantJoined && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 space-y-2">
                      <div className="w-14 h-14 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400 animate-pulse">
                        <User className="h-7 w-7" />
                      </div>
                      <p className="text-xs text-muted-foreground">Waiting for participant...</p>
                    </div>
                  )}
                  {remoteParticipantJoined && (
                    <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-sm text-xs text-white font-medium flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span>
                        {appointmentInfo
                          ? currentUserRole === "DOCTOR"
                            ? appointmentInfo.patient?.name || "Patient"
                            : `Dr. ${appointmentInfo.doctor?.name || "Doctor"}`
                          : "Remote Participant"}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Floating Frosted-Glass Bottom Control Dock */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20">
              <div className="px-5 py-3 rounded-full bg-slate-900/90 backdrop-blur-xl border border-slate-700/60 shadow-2xl flex items-center gap-3 sm:gap-4">
                {/* Audio Toggle */}
                <button
                  type="button"
                  onClick={toggleAudio}
                  title={isAudioEnabled ? "Mute Microphone" : "Unmute Microphone"}
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                    isAudioEnabled
                      ? "bg-slate-800 text-white hover:bg-slate-700 hover:scale-105"
                      : "bg-red-600 text-white hover:bg-red-700 ring-2 ring-red-400/50"
                  }`}
                >
                  {isAudioEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                </button>

                {/* Video Toggle */}
                <button
                  type="button"
                  onClick={toggleVideo}
                  title={isVideoEnabled ? "Turn Off Camera" : "Turn On Camera"}
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                    isVideoEnabled
                      ? "bg-slate-800 text-white hover:bg-slate-700 hover:scale-105"
                      : "bg-red-600 text-white hover:bg-red-700 ring-2 ring-red-400/50"
                  }`}
                >
                  {isVideoEnabled ? <VideoIcon className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
                </button>

                {/* Layout Switcher (Grid vs PiP) */}
                <button
                  type="button"
                  onClick={() => setLayoutMode((prev) => (prev === "pip" ? "grid" : "pip"))}
                  title={layoutMode === "pip" ? "Switch to Side-by-Side View" : "Switch to Cinema PiP"}
                  className="w-12 h-12 rounded-full bg-slate-800 text-white hover:bg-slate-700 hover:scale-105 flex items-center justify-center transition-all"
                >
                  {layoutMode === "pip" ? <Grid className="h-5 w-5" /> : <Layout className="h-5 w-5" />}
                </button>

                {/* Notes Toggle for Mobile */}
                <button
                  type="button"
                  onClick={() => setIsNotesOpen((prev) => !prev)}
                  title="Clinical Notes / Visit Details"
                  className={`sm:hidden w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                    isNotesOpen ? "bg-emerald-600 text-white" : "bg-slate-800 text-white hover:bg-slate-700"
                  }`}
                >
                  <FileText className="h-5 w-5" />
                </button>

                {/* End Call Button */}
                <button
                  type="button"
                  onClick={() => setShowEndCallDialog(true)}
                  title="Leave Consultation"
                  className="w-14 h-12 px-4 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold flex items-center justify-center gap-1.5 transition-all hover:scale-105 shadow-lg shadow-red-900/40"
                >
                  <PhoneOff className="h-5 w-5" />
                </button>
              </div>
            </div>
          </main>

          {/* In-Call Notes & Details Side Drawer */}
          {isNotesOpen && (
            <aside className="w-80 sm:w-96 h-full bg-slate-900 border-l border-slate-800 flex flex-col z-20 shadow-2xl transition-all">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-emerald-400" />
                  <h3 className="font-bold text-sm text-white">
                    {currentUserRole === "DOCTOR" ? "Doctor Clinical Notes" : "Consultation Details"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsNotesOpen(false)}
                  className="text-gray-400 hover:text-white p-1 rounded-md"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
                {/* Appointment Info Summary */}
                {appointmentInfo && (
                  <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <p className="text-[11px] font-semibold text-emerald-400 uppercase">Consultation Info</p>
                    <div className="space-y-1 text-gray-300">
                      <p>
                        <strong>Patient:</strong> {appointmentInfo.patient?.name}
                      </p>
                      <p>
                        <strong>Doctor:</strong> Dr. {appointmentInfo.doctor?.name} ({appointmentInfo.doctor?.specialty})
                      </p>
                      {appointmentInfo.patientDescription && (
                        <div className="pt-1 border-t border-slate-800 mt-1">
                          <span className="text-muted-foreground block text-[10px]">Reason for consultation:</span>
                          <p className="text-white italic mt-0.5">&quot;{appointmentInfo.patientDescription}&quot;</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Doctor's Live Notes Editor */}
                {currentUserRole === "DOCTOR" ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white">Clinical Observations & Prescription</span>
                      <Button
                        size="sm"
                        disabled={isSavingNotes}
                        onClick={handleSaveNotes}
                        className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        {isSavingNotes ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Save className="h-3 w-3 mr-1" />}
                        Save Notes
                      </Button>
                    </div>

                    <Textarea
                      rows={8}
                      value={clinicalNotes}
                      onChange={(e) => setClinicalNotes(e.target.value)}
                      placeholder="Record patient history, symptoms, diagnosis notes, and medication recommendations here..."
                      className="bg-slate-950 border-slate-800 text-xs text-gray-200 resize-none font-sans leading-relaxed"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Notes are securely saved to the patient record upon saving.
                    </p>
                  </div>
                ) : (
                  // Patient's View of Notes
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-white">Doctor Consultation Notes</span>
                    <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs leading-relaxed text-gray-300 min-h-30">
                      {appointmentInfo?.notes || "No clinical notes documented yet. Notes recorded by your doctor during this session will appear here."}
                    </div>
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>

        {/* End Call Confirmation Modal */}
        <Dialog open={showEndCallDialog} onOpenChange={setShowEndCallDialog}>
          <DialogContent className="max-w-sm bg-slate-900 border-slate-800 text-white">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold flex items-center gap-2">
                <PhoneOff className="h-5 w-5 text-red-400" />
                End Consultation?
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Are you sure you want to leave this video consultation room?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="flex sm:justify-between gap-2 pt-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowEndCallDialog(false)}
                className="border-slate-700 text-gray-300 hover:bg-slate-800"
              >
                Continue Call
              </Button>
              <Button
                size="sm"
                onClick={handleEndCall}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                End & Leave Room
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
};

export default VideoCall;
