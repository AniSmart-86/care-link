import React from "react";
import { Card, CardContent } from "./ui/card";
import { ArrowRight, Banknote, Calendar, ShieldCheck, User } from "lucide-react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import Link from "next/link";
import { formatNaira } from "@/lib/types";

interface Doctor {
  id: string;
  name: string | null;
  imageUrl?: string | null;
  specialty: string | null;
  experience: string | number | null;
  description: string | null;
  consultationFee?: number | null;
}

const DoctorCard = ({ doctor }: { doctor: Doctor }) => {
  const fee = doctor.consultationFee ?? 10000;
  const specialtyLabel = doctor.specialty || "General Practice";
  const detailHref = `/doctors/${encodeURIComponent(specialtyLabel)}/${doctor.id}`;

  return (
    <Card className="group border-emerald-900/30 bg-muted/20 hover:border-emerald-600/60 hover:bg-muted/30 transition-all duration-200 flex flex-col justify-between">
      <CardContent className="p-5 flex flex-col justify-between h-full gap-4">
        <Link href={detailHref} className="block space-y-4 focus:outline-none">
          <div className="flex items-start gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-emerald-950/80 border border-emerald-700/40 flex items-center justify-center shrink-0 overflow-hidden">
              {doctor.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={doctor.imageUrl} alt={doctor.name || "Doctor"} className="w-full h-full object-cover" />
              ) : (
                <User className="h-7 w-7 text-emerald-400" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-emerald-300 transition-colors truncate">
                  Dr. {doctor.name || "Medical Specialist"}
                </h3>
                <Badge
                  variant="outline"
                  className="bg-emerald-900/30 border-emerald-700/40 text-emerald-400 text-[10px] px-2 py-0.5 flex items-center gap-1"
                >
                  <ShieldCheck className="h-3 w-3" />
                  Verified
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-emerald-400 font-medium mt-0.5">
                {specialtyLabel} • {doctor.experience ?? 0} yrs exp.
              </p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed">
            {doctor.description || "Experienced verified medical specialist available for secure video consultations."}
          </p>

          {/* Consultation Fee Banner */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-background/70 border border-emerald-900/40 group-hover:border-emerald-700/40 transition-colors">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Banknote className="h-4 w-4 text-emerald-400" />
              <span>Consultation Fee</span>
            </div>
            <span className="text-base font-extrabold text-emerald-400">
              {formatNaira(fee)}
            </span>
          </div>
        </Link>

        <Button
          asChild
          className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm shadow-md shadow-emerald-950/40"
        >
          <Link href={detailHref}>
            <Calendar className="h-4 w-4 mr-2" />
            View Profile & Book ({formatNaira(fee)})
            <ArrowRight className="h-4 w-4 ml-1.5" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
};

export default DoctorCard;
