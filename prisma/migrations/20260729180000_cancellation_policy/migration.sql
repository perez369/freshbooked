-- AlterTable
ALTER TABLE "Shop" ADD COLUMN "cancellationPolicy" TEXT NOT NULL DEFAULT 'allow';
ALTER TABLE "Shop" ADD COLUMN "cancellationMinHoursBefore" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Appointment" ADD COLUMN "cancelRequestedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Appointment_shopId_cancelRequestedAt_idx" ON "Appointment"("shopId", "cancelRequestedAt");
