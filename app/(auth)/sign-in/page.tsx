"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Eye, EyeOff, Loader2, Lock, Mail, ShieldAlert, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { loginAction } from "@/actions/auth";

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get("returnUrl");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attemptsRemaining, setAttemptsRemaining] = useState<number | null>(null);
  const [isLocked, setIsLocked] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    setErrorMsg(null);

    try {
      const formData = new FormData();
      formData.append("email", email.trim());
      formData.append("password", password);

      const res = await loginAction(formData);

      if (res.success) {
        toast.success("Welcome back!");
        router.push(returnUrl || res.redirect || "/patient");
        router.refresh();
      } else {
        setErrorMsg(res.message || "Login failed");
        if (typeof res.attemptsRemaining === "number") {
          setAttemptsRemaining(res.attemptsRemaining);
        }
        if (res.isLocked) {
          setIsLocked(true);
          setAttemptsRemaining(0);
        }
        toast.error(res.message || "Invalid credentials");
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-emerald-900/30 bg-muted/20 backdrop-blur-md shadow-2xl w-full">
      <CardHeader className="space-y-1 text-center pb-4">
        <CardTitle className="text-2xl font-bold text-white">Sign In to NduLinka</CardTitle>
        <CardDescription className="text-xs sm:text-sm text-muted-foreground">
          Enter your credentials to access your healthcare portal
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {isLocked && (
          <Alert className="bg-red-950/60 border-red-700/60 text-red-200">
            <ShieldAlert className="h-4 w-4 text-red-400" />
            <AlertDescription className="text-xs leading-relaxed">
              <strong>Account Temporarily Locked:</strong> Maximum 4 failed login attempts exceeded. Wait 15 minutes or{" "}
              <Link href="/forgot-password" className="underline font-semibold text-white">
                reset your password now
              </Link>
              .
            </AlertDescription>
          </Alert>
        )}

        {errorMsg && !isLocked && (
          <Alert className="bg-amber-950/40 border-amber-700/50 text-amber-200">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            <AlertDescription className="text-xs">
              {errorMsg}
              {attemptsRemaining !== null && attemptsRemaining > 0 && (
                <div className="mt-1.5 flex items-center gap-1">
                  {[1, 2, 3, 4].map((step) => (
                    <span
                      key={step}
                      className={`h-1.5 flex-1 rounded-full ${
                        step <= 4 - attemptsRemaining ? "bg-red-500" : "bg-muted"
                      }`}
                    />
                  ))}
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs font-medium text-gray-300">
              Email Address
            </Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-9 h-11 bg-background/80 border-emerald-900/40 focus-visible:ring-emerald-500 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password" className="text-xs font-medium text-gray-300">
                Password
              </Label>
              <Link
                href="/forgot-password"
                className="text-xs text-emerald-400 hover:text-emerald-300 hover:underline font-medium"
              >
                Forgot password?
              </Link>
            </div>

            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-9 pr-10 h-11 bg-background/80 border-emerald-900/40 focus-visible:ring-emerald-500 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading || isLocked}
            className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-lg shadow-emerald-950/40"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Signing In...
              </>
            ) : (
              <>
                Sign In
                <ArrowRight className="h-4 w-4 ml-2" />
              </>
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="flex flex-col space-y-3 border-t border-emerald-950/50 pt-4 text-center">
     
        <p className="text-xs text-gray-300">
          Don&apos;t have an account?{" "}
          <Link href="/sign-up" className="text-emerald-400 hover:underline font-semibold">
            Create Account
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="py-12 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-emerald-400" /></div>}>
      <SignInContent />
    </Suspense>
  );
}
