ALTER TYPE "AppointmentStatus" ADD VALUE 'PENDING_PAYMENT';

CREATE UNIQUE INDEX "Appointment_paymentReference_key" ON "Appointment"("paymentReference");
