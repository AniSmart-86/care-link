"use client";

import { useSearchParams } from "next/navigation";
import VideoCall from "./_component/videoCall";

export default function VideoCallPage() {
  const searchParams = useSearchParams();

  const sessionId = searchParams.get("sessionId") ?? "";
  const token = searchParams.get("token") ?? "";
  const appointmentId = searchParams.get("appointmentId") ?? "";

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <VideoCall sessionId={sessionId} token={token} appointmentId={appointmentId} />
    </div>
  );
}
