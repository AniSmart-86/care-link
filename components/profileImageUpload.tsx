"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./ui/button";

interface ProfileImageUploadProps {
  value: string;
  onChange: (url: string) => void;
}

export default function ProfileImageUpload({ value, onChange }: ProfileImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (file?: File) => {
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Profile images must be 5MB or smaller.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/upload/image", {
        method: "POST",
        body: formData,
      });
      const data = (await response.json()) as {
        success?: boolean;
        url?: string;
        message?: string;
      };

      if (!response.ok || !data.success || !data.url) {
        throw new Error(data.message || "Failed to upload profile image.");
      }

      onChange(data.url);
      toast.success("Profile photo uploaded.");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Profile image upload failed.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="flex items-center gap-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => handleFileChange(event.target.files?.[0])}
      />
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border border-emerald-700/40 bg-background/80 flex items-center justify-center">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="Doctor profile preview" className="h-full w-full object-cover" />
        ) : (
          <ImagePlus className="h-6 w-6 text-emerald-400" />
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="border-emerald-800/40"
        >
          {uploading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : value ? (
            <Upload className="mr-2 h-4 w-4" />
          ) : (
            <ImagePlus className="mr-2 h-4 w-4" />
          )}
          {uploading ? "Uploading..." : value ? "Change photo" : "Upload photo"}
        </Button>
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Remove profile photo"
            onClick={() => onChange("")}
            disabled={uploading}
            className="text-red-400"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
        <span className="w-full text-xs text-muted-foreground">JPG, PNG, or WebP; up to 5MB.</span>
      </div>
    </div>
  );
}
