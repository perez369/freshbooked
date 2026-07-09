-- AlterTable
ALTER TABLE "Service" ADD COLUMN "imageUrl" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Shop" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "merchantType" TEXT NOT NULL DEFAULT 'BARBER',
    "tagline" TEXT,
    "heroHeadline" TEXT,
    "heroSubtext" TEXT,
    "accentColor" TEXT,
    "aboutText" TEXT,
    "contactEmail" TEXT,
    "contactPhone" TEXT,
    "addressLine" TEXT,
    "servicesLayout" TEXT NOT NULL DEFAULT 'LIST',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Shop_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Shop" ("aboutText", "accentColor", "addressLine", "contactEmail", "contactPhone", "createdAt", "heroHeadline", "heroSubtext", "id", "merchantType", "name", "ownerId", "slug", "tagline", "updatedAt") SELECT "aboutText", "accentColor", "addressLine", "contactEmail", "contactPhone", "createdAt", "heroHeadline", "heroSubtext", "id", "merchantType", "name", "ownerId", "slug", "tagline", "updatedAt" FROM "Shop";
DROP TABLE "Shop";
ALTER TABLE "new_Shop" RENAME TO "Shop";
CREATE UNIQUE INDEX "Shop_slug_key" ON "Shop"("slug");
CREATE INDEX "Shop_ownerId_idx" ON "Shop"("ownerId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
