ALTER TABLE "AppointmentWaitlistRequest"
  DROP CONSTRAINT "AppointmentWaitlistRequest_sourceAppointmentId_fkey";

ALTER TABLE "AppointmentWaitlistRequest"
  ALTER COLUMN "sourceAppointmentId" DROP NOT NULL;

ALTER TABLE "AppointmentWaitlistRequest"
  ADD CONSTRAINT "AppointmentWaitlistRequest_sourceAppointmentId_fkey"
  FOREIGN KEY ("sourceAppointmentId")
  REFERENCES "Appointment"("id")
  ON DELETE SET NULL
  ON UPDATE CASCADE;
