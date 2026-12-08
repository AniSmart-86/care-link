"use client";

import React, { useRef, useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { CheckCircle2, ExternalLink, FileCheck2, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

interface CertificateUploadProps {
  value: string;
  onChange: (url: string) => void;
  required?: boolean;
}

export const CertificateUpload: React.FC<CertificateUploadProps> = ({
  value,
  onChange,
  required = true,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState("");
  const [showUrlFallback, setShowUrlFallback] = useState(false);

  const handleFileChange = async (file?: File) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Certificate must be smaller than 10MB.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload/certificate", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (res.ok && data.success && data.url) {
        onChange(data.url);
        setFileName(file.name);
        toast.success("Certificate uploaded to Cloudinary!");
      } else {
        if (data.needsConfig) {
          setShowUrlFallback(true);
        }
        toast.error(data.message || "Failed to upload certificate.");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,image/png,image/jpeg,image/jpg,image/webp"
        className="hidden"
        onChange={(e) => handleFileChange(e.target.files?.[0])}
      />

      {value ? (
        <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-700/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400 shrink-0">
              <FileCheck2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                {fileName || "Certificate Attached"}
              </p>
              <a
                href={value}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-emerald-400 hover:underline inline-flex items-center gap-1 truncate max-w-50"
              >
                Preview Document <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="h-7 text-[11px] border-emerald-800/40 text-gray-300"
            >
              Replace
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => {
                onChange("");
                setFileName("");
              }}
              className="h-7 w-7 text-red-400 hover:bg-red-950/30"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => !uploading && fileInputRef.current?.click()}
          disabled={uploading}
          className="w-full p-4 rounded-xl border-2 border-dashed border-emerald-800/50 hover:border-emerald-500/70 bg-background/60 hover:bg-emerald-950/20 transition-all flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer"
        >
          {uploading ? (
            <>
              <Loader2 className="h-6 w-6 text-emerald-400 animate-spin" />
              <span className="text-xs font-medium text-emerald-300">Uploading certificate...</span>
            </>
          ) : (
            <>
              <Upload className="h-6 w-6 text-emerald-400" />
              <span className="text-xs font-semibold text-white">
                Click to Upload Medical Certificate
              </span>
              <span className="text-[10px] text-muted-foreground">
                Supports PDF, JPG, PNG (Max 10MB)
              </span>
            </>
          )}
        </button>
      )}

      {/* Hidden/Toggleable fallback URL input for convenience */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setShowUrlFallback((prev) => !prev)}
          className="text-[10px] text-muted-foreground hover:text-emerald-400 underline"
        >
          {showUrlFallback ? "Hide direct link input" : "Or paste certificate link instead"}
        </button>
      </div>

      {showUrlFallback && (
        <Input
          type="url"
          required={required && !value}
          placeholder="https://example.com/medical-license.pdf"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 bg-background/80 border-emerald-900/40 text-xs"
        />
      )}
    </div>
  );
};

export default CertificateUpload;
