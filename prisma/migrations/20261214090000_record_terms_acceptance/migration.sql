ALTER TABLE "User"
    ADD COLUMN "termsAcceptedAt" TIMESTAMP(3),
    ADD COLUMN "termsVersion" TEXT;

ALTER TABLE "PendingRegistration"
    ADD COLUMN "termsAcceptedAt" TIMESTAMP(3),
    ADD COLUMN "termsVersion" TEXT;
