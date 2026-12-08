"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, CheckCircle2, KeyRound, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { forgotPasswordAction } from "@/actions/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || !email.trim()) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("email", email.trim());
      const res = await forgotPasswordAction(formData);

      if (res.success) {
        setSentMessage(res.message);
        if (res.resetUrlPreview) setPreviewUrl(res.resetUrlPreview);
        toast.success("Reset instructions dispatched!");
      } else {
        toast.error(res.message || "Could not process request");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error requesting password reset");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-emerald-900/30 bg-muted/20 backdrop-blur-md shadow-2xl w-full">
      <CardHeader className="space-y-1 text-center">
        <div className="mx-auto w-12 h-12 rounded-full bg-emerald-950/80 border border-emerald-700/40 flex items-center justify-center text-emerald-400 mb-2">
          <KeyRound className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl font-bold text-white">Forgot Password</CardTitle>
        <CardDescription className="text-xs sm:text-sm text-muted-foreground">
          Enter your registered email address and we&apos;ll send a secure reset link
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {sentMessage ? (
          <div className="space-y-4">
            <Alert className="bg-emerald-950/40 border-emerald-700/50 text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <AlertDescription className="text-xs leading-relaxed">
                {sentMessage}
              </AlertDescription>
            </Alert>

            {previewUrl && (
              <div className="p-3 rounded-lg bg-muted/40 border border-emerald-800/40 text-xs space-y-1.5">
                <p className="text-amber-400 font-semibold">Development Mode Reset Link:</p>
                <Link href={previewUrl} className="text-emerald-400 underline break-all block">
                  {previewUrl}
                </Link>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs text-gray-300">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 h-11 bg-background/80 border-emerald-900/40 text-sm"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Sending Reset Link...
                </>
              ) : (
                "Send Password Reset Link"
              )}
            </Button>
          </form>
        )}
      </CardContent>

      <CardFooter className="border-t border-emerald-950/50 pt-4 justify-center">
        <Link href="/sign-in" className="text-xs text-emerald-400 hover:underline flex items-center gap-1.5 font-medium">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>
      </CardFooter>
    </Card>
  );
}
