CREATE TABLE "AppointmentWaitlistRequest" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "sourceAppointmentId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "stylistId" TEXT NOT NULL,
    "requestToken" TEXT NOT NULL,
    "requesterName" TEXT NOT NULL,
    "requesterEmail" TEXT,
    "requesterPhone" TEXT,
    "requesterNotes" TEXT,
    "startAt" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "resolvedAt" TIMESTAMP(3),
    "resolvedAppointmentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AppointmentWaitlistRequest_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AppointmentWaitlistRequest_requestToken_key" ON "AppointmentWaitlistRequest"("requestToken");
CREATE INDEX "AppointmentWaitlistRequest_shopId_status_idx" ON "AppointmentWaitlistRequest"("shopId", "status");
CREATE INDEX "AppointmentWaitlistRequest_sourceAppointmentId_status_idx" ON "AppointmentWaitlistRequest"("sourceAppointmentId", "status");
CREATE INDEX "AppointmentWaitlistRequest_startAt_idx" ON "AppointmentWaitlistRequest"("startAt");

ALTER TABLE "AppointmentWaitlistRequest" ADD CONSTRAINT "AppointmentWaitlistRequest_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AppointmentWaitlistRequest" ADD CONSTRAINT "AppointmentWaitlistRequest_sourceAppointmentId_fkey" FOREIGN KEY ("sourceAppointmentId") REFERENCES "Appointment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AppointmentWaitlistRequest" ADD CONSTRAINT "AppointmentWaitlistRequest_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AppointmentWaitlistRequest" ADD CONSTRAINT "AppointmentWaitlistRequest_stylistId_fkey" FOREIGN KEY ("stylistId") REFERENCES "Stylist"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
