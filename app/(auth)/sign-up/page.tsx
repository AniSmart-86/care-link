"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Eye, EyeOff, KeyRound, Loader2, Lock, Mail, Phone, Stethoscope, User, UserPlus, Banknote } from "lucide-react";
import { toast } from "sonner";
import { requestRegistrationOtpAction, verifyRegistrationOtpAction } from "@/actions/auth";
import { getDbSpecialties } from "@/actions/doctor";
import CertificateUpload from "@/components/certificateUpload";
import ProfileImageUpload from "@/components/profileImageUpload";

export default function SignUpPage() {
  const router = useRouter();
  const [role, setRole] = useState<"PATIENT" | "DOCTOR">("PATIENT");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Doctor specific fields
  const [dbSpecialties, setDbSpecialties] = useState<string[]>([]);
  const [specialty, setSpecialty] = useState("");
  const [experience, setExperience] = useState("2");
  const [consultationFee, setConsultationFee] = useState("1000");
  const [credentialUrl, setCredentialUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (role === "DOCTOR" && dbSpecialties.length === 0) {
      getDbSpecialties().then(setDbSpecialties).catch(() => {});
    }
  }, [role, dbSpecialties.length]);

  const buildRegistrationFormData = () => {
    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("email", email.trim());
    formData.append("phone", phone.trim());
    formData.append("password", password);
    formData.append("role", role);
    if (termsAccepted) formData.append("termsAccepted", "on");

    if (role === "DOCTOR") {
      formData.append("specialty", specialty);
      formData.append("experience", experience);
      formData.append("consultationFee", consultationFee);
      formData.append("credentialUrl", credentialUrl.trim());
      formData.append("imageUrl", imageUrl);
      formData.append("description", description.trim());
    }

    return formData;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    if (!termsAccepted) {
      toast.error("Please review and accept the Terms and Conditions to continue.");
      return;
    }

    if (role === "DOCTOR") {
      if (!specialty) {
        toast.error("Please select your medical specialty.");
        return;
      }
      if (!credentialUrl.trim()) {
        toast.error("Please upload your medical license/certificate.");
        return;
      }
      if (Number(consultationFee) < 1000) {
        toast.error("Consultation fee must be at least ₦1,000.");
        return;
      }
    }

    setLoading(true);
    try {
      const res = await requestRegistrationOtpAction(buildRegistrationFormData());

      if (res.success) {
        setOtpSent(true);
        toast.success(res.message);
      } else {
        toast.error(res.message || "Unable to send verification code.");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "An error occurred while requesting email verification.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.set("email", email.trim());
      formData.set("otp", otp);
      const res = await verifyRegistrationOtpAction(formData);

      if (res.success) {
        toast.success(res.message);
        router.push(res.redirect || "/patient");
        router.refresh();
      } else {
        toast.error(res.message || "Email verification failed.");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "An error occurred while verifying your email.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const res = await requestRegistrationOtpAction(buildRegistrationFormData());
      if (res.success) {
        setOtp("");
        toast.success(res.message);
      } else {
        toast.error(res.message || "Unable to resend verification code.");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Unable to resend verification code.");
    } finally {
      setLoading(false);
    }
  };

  if (otpSent) {
    return (
      <Card className="w-full border-emerald-900/30 bg-muted/20 shadow-2xl backdrop-blur-md">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600/15 text-emerald-400">
            <KeyRound className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-bold text-white">Verify your email</CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Enter the 6-digit code we sent to <span className="font-medium text-emerald-400">{email}</span>.
            Your account will be created after verification.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="signup-otp" className="text-gray-300">Email verification code</Label>
              <Input
                id="signup-otp"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                autoFocus
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                className="h-12 bg-background/80 text-center text-xl tracking-[0.5em] border-emerald-800/40"
              />
              <p className="text-xs text-muted-foreground">The code is valid for 10 minutes.</p>
            </div>
            <Button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="h-11 w-full bg-emerald-600 font-semibold text-white hover:bg-emerald-700"
            >
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <KeyRound className="mr-2 h-4 w-4" />}
              Verify email and create account
            </Button>
          </form>

          <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
            <Button type="button" variant="ghost" onClick={() => { setOtpSent(false); setOtp(""); }} className="text-muted-foreground">
              <ArrowLeft className="mr-2 h-4 w-4" /> Change registration details
            </Button>
            <Button type="button" variant="outline" onClick={handleResendOtp} disabled={loading} className="border-emerald-800/40 text-emerald-400">
              {loading ? "Sending..." : "Resend code"}
            </Button>
          </div>
        </CardContent>
        <CardFooter className="justify-center border-t border-emerald-950/50 pt-4 text-center">
          <p className="text-xs text-gray-300">
            Already have an account?{" "}
            <Link href="/sign-in" className="font-semibold text-emerald-400 hover:underline">Sign In</Link>
          </p>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="border-emerald-900/30 bg-muted/20 backdrop-blur-md shadow-2xl w-full">
      <CardHeader className="space-y-1 text-center pb-3">
        <CardTitle className="text-2xl font-bold text-white">Create Your Account</CardTitle>
        <CardDescription className="text-xs sm:text-sm text-muted-foreground">
          Join NduLinka as a patient or certified practitioner
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Role Selection Toggle */}
        <div className="grid grid-cols-2 gap-2.5 p-1 rounded-xl bg-background/60 border border-emerald-900/30">
          <button
            type="button"
            onClick={() => {
              setRole("PATIENT");
              setTermsAccepted(false);
            }}
            className={`py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              role === "PATIENT"
                ? "bg-emerald-600 text-white shadow"
                : "text-muted-foreground hover:text-white"
            }`}
          >
            <User className="h-4 w-4" />
            Patient
          </button>

          <button
            type="button"
            onClick={() => {
              setRole("DOCTOR");
              setTermsAccepted(false);
            }}
            className={`py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              role === "DOCTOR"
                ? "bg-emerald-600 text-white shadow"
                : "text-muted-foreground hover:text-white"
            }`}
          >
            <Stethoscope className="h-4 w-4" />
            Doctor
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <Label htmlFor="name" className="text-xs text-gray-300">Full Name</Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="name"
                required
                placeholder={role === "DOCTOR" ? "John Doe (Do not include Dr.)" : "John Doe"}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="pl-9 h-10 bg-background/80 border-emerald-900/40 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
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
                  className="pl-9 h-10 bg-background/80 border-emerald-900/40 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="phone" className="text-xs text-gray-300">Phone Number(WhatsApp)</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+234 800 000 0000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="pl-9 h-10 bg-background/80 border-emerald-900/40 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Doctor Fields with Cloudinary Certificate Upload */}
          {role === "DOCTOR" && (
            <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-800/30 space-y-3">
              <p className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">
                Practitioner Details
              </p>

              <div className="space-y-1">
                <Label className="text-xs text-gray-300">Profile Photo (Optional)</Label>
                <ProfileImageUpload value={imageUrl} onChange={setImageUrl} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-specialty" className="text-xs text-gray-300">
                  Medical Specialty *
                </Label>
                <Input
                  id="signup-specialty"
                  required
                  list="signup-db-specialties"
                  placeholder="e.g. General Physician, Cardiology, Pediatrics"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="h-10 bg-background/80 border-emerald-900/40 text-xs sm:text-sm"
                />
                <datalist id="signup-db-specialties">
                  {dbSpecialties.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
                {dbSpecialties.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {dbSpecialties.slice(0, 6).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSpecialty(s)}
                        className={`px-2 py-0.5 rounded-full text-[10px] border transition-colors ${
                          specialty === s
                            ? "bg-emerald-600 border-emerald-500 text-white"
                            : "bg-muted/30 border-emerald-900/40 text-muted-foreground hover:text-white"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs text-gray-300">Years Experience.</Label>
                  <Input
                    type="number"
                    min="1"
                    required
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    className="h-10 bg-background/80 border-emerald-900/40 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-gray-300">Consultation Fee (₦)</Label>
                  <div className="relative">
                    <Banknote className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-emerald-400" />
                    <Input
                      type="number"
                      min="1000"
                      step="500"
                      required
                      value={consultationFee}
                      onChange={(e) => setConsultationFee(e.target.value)}
                      className="pl-8 h-10 bg-background/80 border-emerald-900/40 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-gray-300">Medical License / Certificate *</Label>
                <CertificateUpload
                  value={credentialUrl}
                  onChange={setCredentialUrl}
                  required={true}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-gray-300">Short Bio / Expertise</Label>
                <Textarea
                  rows={2}
                  placeholder="Describe your practice background..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="bg-background/80 border-emerald-900/40 text-xs resize-none"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="password" className="text-xs text-gray-300">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  placeholder="Min 6 chars"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 pr-9 h-10 bg-background/80 border-emerald-900/40 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="confirmPassword" className="text-xs text-gray-300">Confirm Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  placeholder="Confirm"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-9 h-10 bg-background/80 border-emerald-900/40 text-sm"
                />
              </div>
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs leading-relaxed text-gray-300">
            <input
              type="checkbox"
              name="termsAccepted"
              required
              checked={termsAccepted}
              onChange={(event) => setTermsAccepted(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
            />
            <span>
              I have read and agree to the{" "}
              <Link
                href={role === "DOCTOR" ? "/terms#doctors" : "/terms#patients"}
                target="_blank"
                className="font-semibold text-emerald-400 underline underline-offset-2"
              >
                {role === "DOCTOR" ? "Doctor Terms" : "Patient Terms"}
              </Link>{" "}
              and the{" "}
              <Link href="/refund-policy" target="_blank" className="font-semibold text-emerald-400 underline underline-offset-2">
                Refund Policy
              </Link>
              .
            </span>
          </label>

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold mt-2 shadow-lg shadow-emerald-950/40"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Creating Account...
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4 mr-2" />
                Register as {role === "DOCTOR" ? "Doctor" : "Patient"}
              </>
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="border-t border-emerald-950/50 pt-4 text-center justify-center">
        <p className="text-xs text-gray-300">
          Already have an account?{" "}
          <Link href="/sign-in" className="text-emerald-400 hover:underline font-semibold">
            Sign In
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
