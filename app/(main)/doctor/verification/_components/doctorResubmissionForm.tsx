"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Banknote, Loader2, Phone, RefreshCw, Send, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import CertificateUpload from "@/components/certificateUpload";
import ProfileImageUpload from "@/components/profileImageUpload";
import { getDbSpecialties } from "@/actions/doctor";
import { resubmitDoctorApplication } from "@/actions/user";

interface DoctorResubmissionFormProps {
  doctor: {
    name: string | null;
    phone: string | null;
    imageUrl: string | null;
    specialty: string | null;
    experience: number | null;
    consultationFee: number | null;
    credentialUrl: string | null;
    description: string | null;
  };
}

export function DoctorResubmissionForm({ doctor }: DoctorResubmissionFormProps) {
  const router = useRouter();
  const [name, setName] = useState(doctor.name || "");
  const [phone, setPhone] = useState(doctor.phone || "");
  const [imageUrl, setImageUrl] = useState(doctor.imageUrl || "");
  const [specialty, setSpecialty] = useState(doctor.specialty || "");
  const [experience, setExperience] = useState(String(doctor.experience ?? 2));
  const [consultationFee, setConsultationFee] = useState(String(doctor.consultationFee ?? 10000));
  const [credentialUrl, setCredentialUrl] = useState(doctor.credentialUrl || "");
  const [description, setDescription] = useState(doctor.description || "");
  const [dbSpecialties, setDbSpecialties] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getDbSpecialties()
      .then(setDbSpecialties)
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!name.trim()) {
      toast.error("Please enter your full name.");
      return;
    }
    if (!specialty.trim()) {
      toast.error("Please enter your medical specialty.");
      return;
    }
    if (!credentialUrl.trim()) {
      toast.error("Please upload your medical license or certificate.");
      return;
    }
    if (Number(experience) < 1) {
      toast.error("Experience must be at least 1 year.");
      return;
    }
    if (Number(consultationFee) < 1000) {
      toast.error("Consultation fee must be at least ₦1,000.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("phone", phone.trim());
      formData.append("imageUrl", imageUrl.trim());
      formData.append("specialty", specialty.trim());
      formData.append("experience", experience);
      formData.append("consultationFee", consultationFee);
      formData.append("credentialUrl", credentialUrl.trim());
      formData.append("description", description.trim());

      const res = await resubmitDoctorApplication(formData);
      if (res.success) {
        toast.success(res.message);
        router.refresh();
      }
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Failed to resubmit your application."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-5 border-t border-border/70 pt-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-emerald-400" />
            Update &amp; Resubmit Credentials
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Correct the highlighted details or upload a clearer certificate, then submit for another review.
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-semibold text-gray-300">Profile Photo (Optional)</Label>
        <ProfileImageUpload value={imageUrl} onChange={setImageUrl} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="resubmit-name" className="text-xs font-semibold text-gray-300">
            Full Name *
          </Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="resubmit-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name without Dr."
              className="pl-9 bg-background/80 border-emerald-900/40"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="resubmit-phone" className="text-xs font-semibold text-gray-300">
            Phone Number (WhatsApp)
          </Label>
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="resubmit-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+234 800 000 0000"
              className="pl-9 bg-background/80 border-emerald-900/40"
            />
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="resubmit-specialty" className="text-xs font-semibold text-gray-300">
          Medical Specialty *
        </Label>
        <Input
          id="resubmit-specialty"
          required
          list="resubmit-db-specialties"
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          placeholder="e.g. General Physician, Cardiology, Pediatrics"
          className="bg-background/80 border-emerald-900/40"
        />
        <datalist id="resubmit-db-specialties">
          {dbSpecialties.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
        {dbSpecialties.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {dbSpecialties.slice(0, 8).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setSpecialty(item)}
                className={`px-2.5 py-0.5 rounded-full text-[11px] border transition-colors ${
                  specialty === item
                    ? "bg-emerald-600 border-emerald-500 text-white"
                    : "bg-muted/30 border-emerald-900/40 text-muted-foreground hover:text-white"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="resubmit-experience" className="text-xs font-semibold text-gray-300">
            Years of Experience *
          </Label>
          <Input
            id="resubmit-experience"
            type="number"
            min={1}
            max={100}
            required
            value={experience}
            onChange={(e) => setExperience(e.target.value)}
            className="bg-background/80 border-emerald-900/40"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="resubmit-fee" className="text-xs font-semibold text-gray-300">
            Consultation Fee (₦) *
          </Label>
          <div className="relative">
            <Banknote className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-400" />
            <Input
              id="resubmit-fee"
              type="number"
              min={1000}
              step={500}
              required
              value={consultationFee}
              onChange={(e) => setConsultationFee(e.target.value)}
              className="pl-9 bg-background/80 border-emerald-900/40"
            />
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-semibold text-gray-300">
          Medical License / Certificate *
        </Label>
        <CertificateUpload
          value={credentialUrl}
          onChange={setCredentialUrl}
          required={true}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="resubmit-description" className="text-xs font-semibold text-gray-300">
          Professional Bio / Expertise
        </Label>
        <Textarea
          id="resubmit-description"
          rows={4}
          maxLength={2000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe your clinical background, qualifications, and areas of focus..."
          className="bg-background/80 border-emerald-900/40"
        />
      </div>

      <Button
        type="submit"
        disabled={submitting}
        className="min-h-11 w-full bg-emerald-600 font-semibold text-white hover:bg-emerald-700"
      >
        {submitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Resubmitting Application...
          </>
        ) : (
          <>
            <Send className="mr-2 h-4 w-4" />
            Resubmit Credentials for Review
          </>
        )}
      </Button>
    </form>
  );
}

export default DoctorResubmissionForm;
