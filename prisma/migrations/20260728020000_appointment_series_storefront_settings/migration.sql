-- AppointmentSeries for weekly recurring bookings
CREATE TABLE "AppointmentSeries" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "intervalWeeks" INTEGER NOT NULL DEFAULT 1,
    "occurrenceCount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AppointmentSeries_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AppointmentSeries_shopId_idx" ON "AppointmentSeries"("shopId");

ALTER TABLE "AppointmentSeries" ADD CONSTRAINT "AppointmentSeries_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Appointment" ADD COLUMN "seriesId" TEXT,
ADD COLUMN "seriesIndex" INTEGER;

CREATE INDEX "Appointment_seriesId_idx" ON "Appointment"("seriesId");

ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_seriesId_fkey" FOREIGN KEY ("seriesId") REFERENCES "AppointmentSeries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Per-block JSON settings on storefront layout rows
ALTER TABLE "ShopStorefrontBlock" ADD COLUMN "settings" JSONB;

-- Merge booking_wizard into booking with wizard style setting
DELETE FROM "ShopStorefrontBlock" AS wizard
WHERE wizard."blockType" = 'booking_wizard'
  AND EXISTS (
    SELECT 1 FROM "ShopStorefrontBlock" AS form
    WHERE form."shopId" = wizard."shopId"
      AND form."blockType" = 'booking'
      AND form."contentBlockId" IS NULL
  );

UPDATE "ShopStorefrontBlock"
SET "blockType" = 'booking',
    "settings" = '{"bookingStyle":"wizard"}'::jsonb
WHERE "blockType" = 'booking_wizard';
