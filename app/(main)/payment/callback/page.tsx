"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { verifyPaystackPaymentAction } from "@/actions/payment";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, CheckCircle2, Loader2, Mail, XCircle, ArrowRight } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { formatNaira, type AppointmentRecord } from "@/lib/types";

function PaymentCallbackContent() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference") || searchParams.get("trxref") || "";
  const isSimulated = searchParams.get("simulated") === "true";

  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");
  const [appointment, setAppointment] = useState<AppointmentRecord | null>(null);

  useEffect(() => {
    async function verify() {
      if (!reference) {
        setStatus("error");
        setMessage("No payment reference provided.");
        return;
      }

      try {
        const res = await verifyPaystackPaymentAction(reference, isSimulated);
        if (res.success) {
          setStatus("success");
          setAppointment(res.appointment);
        } else {
          setStatus("error");
          setMessage(res.message || "Payment verification failed.");
        }
      } catch (err: unknown) {
        setStatus("error");
        setMessage(err instanceof Error ? err.message : "An error occurred while verifying your payment.");
      }
    }

    verify();
  }, [reference, isSimulated]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-24">
      <Card className="max-w-lg w-full border-emerald-900/40 bg-muted/20 backdrop-blur-md shadow-2xl">
        {status === "loading" && (
          <CardContent className="p-10 text-center space-y-4">
            <Loader2 className="h-12 w-12 text-emerald-400 animate-spin mx-auto" />
            <h2 className="text-xl font-bold text-white">Verifying Paystack Payment...</h2>
            <p className="text-xs text-muted-foreground">
              Confirming transaction <code>{reference}</code> and dispatching booking confirmations.
            </p>
          </CardContent>
        )}

        {status === "success" && (
          <>
            <CardHeader className="text-center pb-3">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center mx-auto mb-3 text-emerald-400">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <CardTitle className="text-2xl font-bold text-white">Booking Confirmed!</CardTitle>
              <CardDescription className="text-xs sm:text-sm text-emerald-400 font-medium">
                {isSimulated ? "Test Checkout Succeeded" : " Payment Verified"}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              {appointment && (
                <div className="p-4 rounded-xl bg-background/70 border border-emerald-900/40 space-y-2.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Doctor:</span>
                    <strong className="text-white">
                      Dr. {appointment.doctor?.name} ({appointment.doctor?.specialty})
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Date:</span>
                    <strong className="text-white">
                      {format(new Date(appointment.startTime), "EEEE, MMM d, yyyy")}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Time:</span>
                    <strong className="text-white">
                      {format(new Date(appointment.startTime), "h:mm a")} -{" "}
                      {format(new Date(appointment.endTime), "h:mm a")}
                    </strong>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-muted/40">
                    <span className="text-muted-foreground">Amount Paid:</span>
                    <strong className="text-emerald-400 text-sm">
                      {formatNaira(appointment.amountPaid)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Reference:</span>
                    <code className="text-gray-300">{reference}</code>
                  </div>
                </div>
              )}

              <div className="p-3.5 rounded-lg bg-emerald-950/30 border border-emerald-800/40 flex items-start gap-3 text-xs text-emerald-200">
                <Mail className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                <p>
                  Email notifications with your appointment details have been sent to you .
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button asChild className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
                  <Link href="/patient?tab=appointments">
                    <Calendar className="h-4 w-4 mr-2" />
                    View My Appointments
                  </Link>
                </Button>
                <Button asChild variant="outline" className="border-emerald-800/40 text-gray-300">
                  <Link href="/patient">
                    Dashboard <ArrowRight className="h-4 w-4 ml-1.5" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </>
        )}

        {status === "error" && (
          <>
            <CardHeader className="text-center pb-3">
              <div className="w-16 h-16 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center mx-auto mb-3 text-red-400">
                <XCircle className="h-9 w-9" />
              </div>
              <CardTitle className="text-2xl font-bold text-white">Payment Verification Failed</CardTitle>
              <CardDescription className="text-xs sm:text-sm text-red-400">
                {message}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Button asChild className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
                <Link href="/doctors">Try Booking Again</Link>
              </Button>
              <Button asChild variant="outline" className="w-full border-muted/50">
                <Link href="/patient">Back to Patient Portal</Link>
              </Button>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  );
}

export default function PaymentCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center px-4 py-24">
          <Loader2 className="h-10 w-10 text-emerald-400 animate-spin" />
        </div>
      }
    >
      <PaymentCallbackContent />
    </Suspense>
  );
}
