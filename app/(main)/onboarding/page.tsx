"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Banknote, Loader2, Stethoscope, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import useFetch from "@/hooks/useFetch";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { setUserRole } from "@/actions/user";
import { getDbSpecialties } from "@/actions/doctor";
import CertificateUpload from "@/components/certificateUpload";
import ProfileImageUpload from "@/components/profileImageUpload";

const doctorFormSchema = z.object({
  imageUrl: z.string().url("Please upload a valid profile image").optional().or(z.literal("")),
  specialty: z.string().min(1, "Specialty is required"),
  experience: z.number().min(1, "Experience must be at least 1 year"),
  consultationFee: z.number().min(1000, "Minimum consultation fee is ₦1,000"),
  credentialUrl: z.string().url("Please upload or provide a valid certificate URL").min(1, "Certificate is required"),
  description: z.string().max(1000, "Description cannot exceed 1000 characters").optional(),
});

const Onboardingpage = () => {
  const [step, setStep] = useState("choose-role");
  const [dbSpecialties, setDbSpecialties] = useState<string[]>([]);
  const { data, fn: submitUserRole, loading } = useFetch(setUserRole);
  const router = useRouter();

  useEffect(() => {
    if (step === "doctor-form" && dbSpecialties.length === 0) {
      getDbSpecialties().then(setDbSpecialties).catch(() => {});
    }
  }, [step, dbSpecialties.length]);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm({
    resolver: zodResolver(doctorFormSchema),
    defaultValues: {
      imageUrl: "",
      specialty: "",
      experience: 2,
      consultationFee: 1000,
      credentialUrl: "",
      description: "",
    },
  });

  const specialtyValue = watch("specialty");
  const credentialUrlValue = watch("credentialUrl");
  const imageUrlValue = watch("imageUrl");

  const handlePatientSubmit = async () => {
    if (loading) return;
    const formData = new FormData();
    formData.append("role", "PATIENT");
    await submitUserRole(formData);
  };

  useEffect(() => {
    if (data && data?.success) {
      toast.success("Profile updated successfully");
      router.push(data.redirect);
    }
  }, [data, router]);

  const doctorSubmit = async (values: z.infer<typeof doctorFormSchema>) => {
    if (loading) return;
    const formData = new FormData();
    formData.append("role", "DOCTOR");
    formData.append("imageUrl", values.imageUrl || "");
    formData.append("specialty", values.specialty);
    formData.append("experience", values.experience.toString());
    formData.append("consultationFee", values.consultationFee.toString());
    formData.append("credentialUrl", values.credentialUrl);
    formData.append("description", values.description || "");

    await submitUserRole(formData);
  };

  if (step === "choose-role") {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-24 pb-16">
        <div className="text-center mb-8">
          <h1 className="text-2xl md:text-4xl font-bold gradient-title my-4">
            Welcome to NduLinka Onboarding
          </h1>
          <p className="text-sm md:text-base text-muted-foreground">
            Tell us how you want to use NduLinka so we can configure your personalized workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
          <Card
            onClick={() => !loading && handlePatientSubmit()}
            className="bg-muted/30 border-emerald-900/30 hover:border-emerald-700/50 cursor-pointer transition-all"
          >
            <CardContent className="p-8 flex flex-col items-center text-center">
              <div className="mb-4 bg-emerald-950/80 border border-emerald-800/40 p-4 rounded-full">
                <UserPlus className="h-10 w-10 text-emerald-400" />
              </div>
              <CardTitle className="text-xl font-bold mb-2 text-white">Join as a Patient</CardTitle>
              <CardDescription className="text-muted-foreground text-xs sm:text-sm mb-6">
                Analyze lab results, book video consultations, and verify NAFDAC medications.
              </CardDescription>

              <Button
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  "Continue as Patient"
                )}
              </Button>
            </CardContent>
          </Card>

          <Card
            onClick={() => !loading && setStep("doctor-form")}
            className="bg-muted/30 border-emerald-900/30 hover:border-emerald-700/50 cursor-pointer transition-all"
          >
            <CardContent className="p-8 flex flex-col items-center text-center">
              <div className="mb-4 bg-emerald-950/80 border border-emerald-800/40 p-4 rounded-full">
                <Stethoscope className="h-10 w-10 text-emerald-400" />
              </div>
              <CardTitle className="text-xl font-bold mb-2 text-white">Join as a Doctor</CardTitle>
              <CardDescription className="text-muted-foreground text-xs sm:text-sm mb-6">
                Set your own consultation fee, manage schedules, consult patients, and request payouts.
              </CardDescription>

              <Button
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                onClick={(e) => {
                  e.stopPropagation();
                  setStep("doctor-form");
                }}
              >
                Setup Doctor Profile
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 pt-24 pb-16">
      <Card className="border-emerald-900/30 bg-muted/20">
        <CardContent className="p-6 sm:p-8 flex flex-col items-center">
          <div className="text-center mb-6">
            <CardTitle className="text-xl md:text-2xl font-bold mb-2 gradient-title">
              Complete Your Doctor Profile
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              Upload your medical certificate and set your consultation fee for verification.
            </CardDescription>
          </div>

          <form className="w-full space-y-5" onSubmit={handleSubmit(doctorSubmit)}>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-gray-300">Profile Photo (Optional)</Label>
              <ProfileImageUpload
                value={imageUrlValue || ""}
                onChange={(url) => setValue("imageUrl", url, { shouldValidate: true })}
              />
              {errors.imageUrl && <p className="text-red-400 text-xs">{errors.imageUrl.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="specialty" className="text-xs font-semibold text-gray-300">
                Medical Specialty
              </Label>
              <Input
                id="specialty"
                list="onboarding-db-specialties"
                placeholder="e.g. General Physician, Cardiology, Pediatrics"
                className="bg-background/80 border-emerald-900/40"
                {...register("specialty")}
              />
              <datalist id="onboarding-db-specialties">
                {dbSpecialties.map((specialty) => (
                  <option key={specialty} value={specialty} />
                ))}
              </datalist>
              {dbSpecialties.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {dbSpecialties.map((specialty) => (
                    <button
                      key={specialty}
                      type="button"
                      onClick={() => setValue("specialty", specialty, { shouldValidate: true })}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] border transition-colors ${
                        specialtyValue === specialty
                          ? "bg-emerald-600 border-emerald-500 text-white"
                          : "bg-muted/30 border-emerald-900/40 text-muted-foreground hover:text-white"
                      }`}
                    >
                      {specialty}
                    </button>
                  ))}
                </div>
              )}
              {errors.specialty && <p className="text-red-400 text-xs">{errors.specialty.message}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="experience" className="text-xs font-semibold text-gray-300">
                  Years of Experience
                </Label>
                <Input
                  id="experience"
                  type="number"
                  placeholder="5"
                  className="bg-background/80 border-emerald-900/40"
                  {...register("experience", { valueAsNumber: true })}
                />
                {errors.experience && <p className="text-red-400 text-xs">{errors.experience.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="consultationFee" className="text-xs font-semibold text-gray-300">
                  Consultation Fee (₦)
                </Label>
                <div className="relative">
                  <Banknote className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-400" />
                  <Input
                    id="consultationFee"
                    type="number"
                    min="1000"
                    step="500"
                    placeholder="15000"
                    className="pl-9 bg-background/80 border-emerald-900/40"
                    {...register("consultationFee", { valueAsNumber: true })}
                  />
                </div>
                {errors.consultationFee && (
                  <p className="text-red-400 text-xs">{errors.consultationFee.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-gray-300">
                Upload Medical Certificate / License
              </Label>
              <CertificateUpload
                value={credentialUrlValue}
                onChange={(url) => setValue("credentialUrl", url, { shouldValidate: true })}
                required={true}
              />
              {errors.credentialUrl && (
                <p className="text-red-400 text-xs">{errors.credentialUrl.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs font-semibold text-gray-300">
                Description of Your Services
              </Label>
              <Textarea
                id="description"
                placeholder="Describe your clinical background and expertise..."
                rows={4}
                className="bg-background/80 border-emerald-900/40"
                {...register("description")}
              />
              {errors.description && (
                <p className="text-red-400 text-xs">{errors.description.message}</p>
              )}
            </div>

            <div className="flex items-center justify-between pt-3">
              <Button
                type="button"
                variant="outline"
                className="border-emerald-900/40"
                onClick={() => setStep("choose-role")}
              >
                Back
              </Button>
              <Button
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6"
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit for Verification"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Onboardingpage;
