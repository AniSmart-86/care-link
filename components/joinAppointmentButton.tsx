"use client";

import { generateVideoSession } from "@/actions/appointments";
import { Button } from "@/components/ui/button";
import { Loader2, Video } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

interface JoinAppointmentButtonProps {
  appointmentId: string;
  label: string;
  className?: string;
}

export default function JoinAppointmentButton({
  appointmentId,
  label,
  className,
}: JoinAppointmentButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const joinCall = async () => {
    if (loading) return;
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("appointmentId", appointmentId);
      const result = await generateVideoSession(formData);
      router.push(
        `/video-call?sessionId=${encodeURIComponent(result.videoSessionId)}&token=${encodeURIComponent(result.token)}&appointmentId=${encodeURIComponent(appointmentId)}`
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to join the video call.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      onClick={joinCall}
      disabled={loading}
      className={className}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
      ) : (
        <Video className="h-4 w-4 mr-2" />
      )}
      {loading ? "Connecting..." : label}
    </Button>
  );
}
