"use client";

import { useEffect, useState, useTransition } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { submitDoctorReview } from "@/actions/patient";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

interface DoctorReviewDialogProps {
  appointmentId: string;
  doctorName: string;
  review?: { rating: number; comment: string } | null;
}

export default function DoctorReviewDialog({
  appointmentId,
  doctorName,
  review,
}: DoctorReviewDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(review?.rating || 5);
  const [comment, setComment] = useState(review?.comment || "");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (open) {
      setRating(review?.rating || 5);
      setComment(review?.comment || "");
    }
  }, [open, review]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("appointmentId", appointmentId);
    formData.set("rating", String(rating));
    formData.set("comment", comment);

    startTransition(async () => {
      try {
        await submitDoctorReview(formData);
        toast.success(review ? "Your review has been updated." : "Thank you for reviewing your doctor.");
        setOpen(false);
        router.refresh();
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : "Unable to submit your review.");
      }
    });
  };

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40"
        onClick={() => setOpen(true)}
      >
        <Star className="h-4 w-4" />
        {review ? "Edit review" : "Rate doctor"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="border-emerald-900/40 bg-background text-white">
          <DialogHeader>
            <DialogTitle>{review ? "Update your review" : "Rate your consultation"}</DialogTitle>
            <DialogDescription>
              Share your experience with Dr. {doctorName}. Your feedback will appear on the doctor&apos;s profile.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-5">
            <input type="hidden" name="appointmentId" value={appointmentId} />
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Your rating</legend>
              <div className="flex items-center gap-1" role="group" aria-label="Rating from 1 to 5 stars">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-label={`${value} star${value === 1 ? "" : "s"}`}
                    aria-pressed={rating === value}
                    onClick={() => setRating(value)}
                    className="rounded p-1 text-emerald-400 transition-colors hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    <Star className={`h-7 w-7 ${value <= rating ? "fill-current" : ""}`} />
                  </button>
                ))}
                <span className="ml-2 text-sm text-muted-foreground">{rating} of 5</span>
              </div>
            </fieldset>
            <label className="block space-y-2 text-sm font-medium">
              Your review
              <Textarea
                name="comment"
                required
                minLength={5}
                maxLength={2000}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="How was your consultation?"
                className="min-h-28 border-emerald-900/40"
              />
              <span className="block text-xs font-normal text-muted-foreground">
                5–2,000 characters
              </span>
            </label>
            <DialogFooter>
              <Button
                type="submit"
                disabled={isPending || comment.trim().length < 5}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                {isPending ? "Saving..." : review ? "Save changes" : "Submit review"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
