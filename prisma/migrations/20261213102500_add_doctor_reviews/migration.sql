CREATE TABLE "DoctorReview" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DoctorReview_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "DoctorReview_rating_check" CHECK ("rating" >= 1 AND "rating" <= 5),
    CONSTRAINT "DoctorReview_comment_check" CHECK (char_length(btrim("comment")) >= 5 AND char_length(btrim("comment")) <= 2000)
);

CREATE UNIQUE INDEX "DoctorReview_appointmentId_key" ON "DoctorReview"("appointmentId");
CREATE INDEX "DoctorReview_doctorId_createdAt_idx" ON "DoctorReview"("doctorId", "createdAt");
CREATE INDEX "DoctorReview_patientId_idx" ON "DoctorReview"("patientId");

ALTER TABLE "DoctorReview"
    ADD CONSTRAINT "DoctorReview_appointmentId_fkey"
    FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DoctorReview"
    ADD CONSTRAINT "DoctorReview_patientId_fkey"
    FOREIGN KEY ("patientId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DoctorReview"
    ADD CONSTRAINT "DoctorReview_doctorId_fkey"
    FOREIGN KEY ("doctorId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
