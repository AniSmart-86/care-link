"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  AlertCircle,
  Banknote,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Medal,
  ShieldCheck,
  Star,
  User,
} from "lucide-react";
import React, { useState } from "react";
import SlotPicker from "./slotPicker";
import AppointmentForm from "./appointmentForm";
import { formatNaira } from "@/lib/types";
import type { DaySlot, DaySlots } from "@/lib/types";
import { format } from "date-fns";

interface Doctor {
  id: string;
  name: string | null;
  imageUrl?: string | null;
  specialty: string | null;
  experience: number | null;
  description: string | null;
  consultationFee?: number | null;
  averageRating?: number | null;
  reviewCount?: number;
  doctorReviews?: {
    id: string;
    rating: number;
    comment: string;
    createdAt: Date | string;
  }[];
}

interface Props {
  doctor: Doctor;
  availableDays: DaySlots[];
}

const DoctorsProfile: React.FC<Props> = ({ doctor, availableDays }) => {
  const [showBooking, setShowBooking] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState<DaySlot | null>(null);

  const fee = doctor.consultationFee ?? 1000;

  const handleSlotSelect = (slot: DaySlot) => {
    setSelectedSlot(slot);
  };

  const toggleBooking = () => {
    setShowBooking((prev) => !prev);
  };

  const totalSlots = availableDays.reduce(
    (total, day) => total + (day.slots?.length || 0),
    0
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Sidebar Profile */}
      <div className="lg:col-span-1">
        <div className="lg:sticky lg:top-24">
          <Card className="border-emerald-900/30 bg-muted/20">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <div className="relative w-28 h-28 rounded-full overflow-hidden mb-4 bg-emerald-950/80 border-2 border-emerald-700/40 flex items-center justify-center">
                  {doctor.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={doctor.imageUrl}
                      alt={doctor.name || "doc image"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="h-14 w-14 text-emerald-400" />
                  )}
                </div>

                <h2 className="text-xl font-bold text-white mb-1">
                  Dr. {doctor.name}
                </h2>
                <Badge
                  variant={"outline"}
                  className="bg-emerald-900/30 border-emerald-700/40 text-emerald-400 mb-3 flex items-center gap-1"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {doctor.specialty || "General Physician"}
                </Badge>

                <div className="flex items-center justify-center mb-4 text-xs sm:text-sm text-muted-foreground">
                  <Medal className="h-4 w-4 text-emerald-400 mr-1.5" />
                  <span>{doctor.experience ?? 0} years experience</span>
                </div>

                <div className="flex items-center justify-center gap-1.5 mb-4 text-sm">
                  <Star className="h-4 w-4 fill-current text-emerald-400" />
                  <span className="font-semibold text-white">
                    {doctor.reviewCount ? doctor.averageRating?.toFixed(1) : "New"}
                  </span>
                  <span className="text-muted-foreground">
                    {doctor.reviewCount
                      ? `(${doctor.reviewCount} ${doctor.reviewCount === 1 ? "review" : "reviews"})`
                      : "No reviews yet"}
                  </span>
                </div>

                {/* Consultation Fee Card */}
                <div className="w-full p-3.5 rounded-xl bg-background/80 border border-emerald-800/40 mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Banknote className="h-4 w-4 text-emerald-400" />
                    <span>Consultation Fee</span>
                  </div>
                  <span className="text-lg font-extrabold text-emerald-400">
                    {formatNaira(fee)}
                  </span>
                </div>

                <Button
                  onClick={toggleBooking}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  {showBooking ? (
                    <>
                      Hide Schedule
                      <ChevronUp className="ml-2 h-4 w-4" />
                    </>
                  ) : (
                    <>
                      Book Consultation
                      <ChevronDown className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Main Details & Booking */}
      <div className="lg:col-span-2 space-y-6">
        <Card className="border-emerald-900/30 bg-muted/20">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-white">
              About Dr. {doctor.name}
            </CardTitle>
            <CardDescription className="text-emerald-400 text-xs sm:text-sm">
              {doctor.specialty} • Certified Telehealth Physician
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">Professional Bio</h3>
              </div>
              <p className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed">
                {doctor.description || "Verified practitioner offering dedicated online video consultations."}
              </p>
            </div>

            <Separator className="bg-emerald-900/20" />

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">Availability Status</h3>
              </div>
              {totalSlots > 0 ? (
                <div className="flex items-center text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4 text-emerald-400 mr-2" />
                  <span>
                    <strong className="text-white">{totalSlots}</strong> appointment times available
                  </span>
                </div>
              ) : (
                <Alert className="bg-muted/30 border-amber-800/40">
                  <AlertCircle className="h-4 w-4 text-amber-400" />
                  <AlertDescription className="text-xs text-muted-foreground">
                    No available appointment times. Please check back later or choose another specialist.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </CardContent>
        </Card>

        {(doctor.doctorReviews?.length || 0) > 0 && (
          <Card className="border-emerald-900/30 bg-muted/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg font-bold text-white">
                <Star className="h-5 w-5 fill-current text-emerald-400" />
                Patient reviews
              </CardTitle>
              <CardDescription className="text-emerald-400">
                Average rating {doctor.averageRating?.toFixed(1)} out of 5 from {doctor.reviewCount}{" "}
                {doctor.reviewCount === 1 ? "review" : "reviews"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {doctor.doctorReviews?.map((review) => (
                <div key={review.id} className="border-t border-emerald-900/30 pt-4 first:border-0 first:pt-0">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }, (_, index) => (
                        <Star
                          key={index}
                          className={`h-4 w-4 ${
                            index < review.rating
                              ? "fill-current text-emerald-400"
                              : "text-muted-foreground"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(review.createdAt), "MMM d, yyyy")}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-gray-200 whitespace-pre-line">
                    {review.comment}
                  </p>
                  <p className="mt-2 text-xs text-emerald-400">Verified patient</p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {showBooking && (
          <div id="booking-section">
            <Card className="border-emerald-900/30 bg-muted/20">
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl font-bold text-white flex items-center justify-between">
                  <span>Book Consultation</span>
                  <Badge className="bg-emerald-600 text-white text-xs">{formatNaira(fee)}</Badge>
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Select a convenient time slot and proceed to checkout
                </CardDescription>
              </CardHeader>

              <CardContent>
                {totalSlots > 0 ? (
                  <div>
                    {!selectedSlot ? (
                      <SlotPicker days={availableDays} onSelectSlot={handleSlotSelect} />
                    ) : (
                      <AppointmentForm
                        doctorId={doctor.id.toString()}
                        doctorName={doctor.name || "Doctor"}
                        consultationFee={fee}
                        slot={selectedSlot}
                        onBack={() => setSelectedSlot(null)}
                      />
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
                    <h3 className="text-base font-medium text-white mb-1">No available slots</h3>
                    <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                      This doctor doesn&apos;t have any available appointment times.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default DoctorsProfile;
