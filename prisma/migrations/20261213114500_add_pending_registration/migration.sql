CREATE TABLE "PendingRegistration" (
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "phone" TEXT,
    "imageUrl" TEXT,
    "specialty" TEXT,
    "experience" INTEGER,
    "consultationFee" DOUBLE PRECISION,
    "credentialUrl" TEXT,
    "description" TEXT,
    "otpHash" VARCHAR(64) NOT NULL,
    "otpExpiresAt" TIMESTAMP(3) NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PendingRegistration_pkey" PRIMARY KEY ("email")
);

CREATE INDEX "PendingRegistration_otpExpiresAt_idx" ON "PendingRegistration"("otpExpiresAt");
