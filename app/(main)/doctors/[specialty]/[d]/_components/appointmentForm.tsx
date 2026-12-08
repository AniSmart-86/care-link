"use client";

import { bookAppointment } from "@/actions/appointments";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatNaira } from "@/lib/types";
import type { DaySlot } from "@/lib/types";
import { format } from "date-fns";
import { ArrowLeft, Banknote, Calendar, Clock, CreditCard, Loader2, ShieldCheck } from "lucide-react";
import React, { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface AppointmentFormProps {
  doctorId: string;
  doctorName?: string;
  consultationFee: number;
  slot: DaySlot;
  onBack: () => void;
}

const toDate = (value: string | Date): Date =>
  value instanceof Date ? value : new Date(value);

const AppointmentForm: React.FC<AppointmentFormProps> = ({
  doctorId,
  doctorName,
  consultationFee,
  slot,
  onBack,
}) => {
  const router = useRouter();
  const [description, setDescription] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("doctorId", doctorId);
      formData.append("startTime", toDate(slot.startTime).toISOString());
      formData.append("endTime", toDate(slot.endTime).toISOString());
      formData.append("description", description);

      const res = await bookAppointment(formData);

      if (res?.success && res.authorizationUrl) {
        toast.success("Redirecting to Paystack Checkout...");
        if (res.authorizationUrl.startsWith("http")) {
          window.location.href = res.authorizationUrl;
        } else {
          router.push(res.authorizationUrl);
        }
      } else {
        toast.error("Unable to initialize payment checkout.");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to initiate booking");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <div className="bg-background/70 p-4 rounded-xl border border-emerald-900/40 space-y-3 text-xs sm:text-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center text-gray-300">
            <Calendar className="h-4 w-4 text-emerald-400 mr-2" />
            <span className="font-medium text-white">
              {format(toDate(slot.startTime), "EEEE, MMMM d, yyyy")}
            </span>
          </div>
          {doctorName && (
            <span className="text-xs text-emerald-400 font-medium">Dr. {doctorName}</span>
          )}
        </div>

        <div className="flex items-center text-gray-300">
          <Clock className="h-4 w-4 text-emerald-400 mr-2" />
          <span className="text-white">{slot.formatted}</span>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-muted/40">
          <div className="flex items-center text-muted-foreground">
            <Banknote className="h-4 w-4 text-emerald-400 mr-2" />
            <span>Consultation Fee (Paystack):</span>
          </div>
          <span className="text-lg font-extrabold text-emerald-400">
            {formatNaira(consultationFee)}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description" className="text-xs font-medium text-gray-300">
          Describe your symptoms or reason for visit (optional)
        </Label>

        <Textarea
          id="description"
          placeholder="Describe how you're feeling so the doctor can prepare before your session..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="bg-background/80 border-emerald-900/40 h-28 text-sm resize-none"
        />

        <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          Encrypted clinical note shared directly with your doctor upon Paystack payment confirmation.
        </p>
      </div>

      <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 pt-2">
        <Button
          type="button"
          variant={"outline"}
          onClick={onBack}
          disabled={loading}
          className="border-emerald-900/40 text-gray-300"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Change Slot
        </Button>

        <Button
          type="submit"
          disabled={loading}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 shadow-md shadow-emerald-950/40"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Initializing Paystack...
            </>
          ) : (
            <>
              <CreditCard className="mr-2 h-4 w-4" />
              Pay {formatNaira(consultationFee)} with Paystack
            </>
          )}
        </Button>
      </div>
    </form>
  );
};

export default AppointmentForm;
