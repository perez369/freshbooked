-- AlterTable
ALTER TABLE "Shop" ADD COLUMN "featureScheduling" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Shop" ADD COLUMN "featureMemberships" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Shop" ADD COLUMN "featureEvents" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Shop" ADD COLUMN "featurePayments" BOOLEAN NOT NULL DEFAULT false;

-- Content creators: memberships + events + payments; no scheduling
UPDATE "Shop"
SET
  "featureScheduling" = false,
  "featureMemberships" = true,
  "featureEvents" = true,
  "featurePayments" = true
WHERE "merchantType" = 'CONTENT_CREATOR';

-- Scheduling merchants keep featureScheduling=true (column default); others stay false
