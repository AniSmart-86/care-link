"use client";

import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updatePatientProfile } from "@/actions/patient";
import ProfileImageUpload from "@/components/profileImageUpload";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PatientSettingsProps {
  name: string | null;
  email: string;
  imageUrl: string | null;
}

export default function PatientSettings({ name, email, imageUrl }: PatientSettingsProps) {
  const router = useRouter();
  const [profileName, setProfileName] = useState(name || "");
  const [profileImage, setProfileImage] = useState(imageUrl || "");
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("name", profileName);
    formData.set("imageUrl", profileImage);

    startTransition(async () => {
      try {
        await updatePatientProfile(formData);
        toast.success("Your profile has been updated.");
        router.refresh();
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : "Unable to update your profile.");
      }
    });
  };

  return (
    <Card className="border-emerald-900/30 bg-muted/20">
      <CardHeader>
        <CardTitle className="text-xl font-bold text-white">Patient settings</CardTitle>
        <CardDescription>Update the name and profile photo shown in your patient portal.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
          <div className="space-y-2">
            <Label htmlFor="patient-name" className="text-white">Full name</Label>
            <Input
              id="patient-name"
              name="name"
              autoComplete="name"
              maxLength={80}
              required
              value={profileName}
              onChange={(event) => setProfileName(event.target.value)}
              className="border-emerald-900/40"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-white">Profile photo</Label>
            <ProfileImageUpload value={profileImage} onChange={setProfileImage} />
            <input type="hidden" name="imageUrl" value={profileImage} />
          </div>

          <div className="space-y-1">
            <Label htmlFor="patient-email" className="text-white">Email address</Label>
            <Input
              id="patient-email"
              value={email}
              readOnly
              className="border-emerald-900/40 text-muted-foreground"
            />
            <p className="text-xs text-muted-foreground">Contact support if you need to change your email.</p>
          </div>

          <Button
            type="submit"
            disabled={isPending}
            className="bg-emerald-600 text-white hover:bg-emerald-700"
          >
            {isPending ? "Saving..." : "Save profile"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
