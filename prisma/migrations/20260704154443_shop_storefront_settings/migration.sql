-- AlterTable
ALTER TABLE "Shop" ADD COLUMN "aboutText" TEXT;
ALTER TABLE "Shop" ADD COLUMN "accentColor" TEXT;
ALTER TABLE "Shop" ADD COLUMN "addressLine" TEXT;
ALTER TABLE "Shop" ADD COLUMN "contactEmail" TEXT;
ALTER TABLE "Shop" ADD COLUMN "contactPhone" TEXT;
ALTER TABLE "Shop" ADD COLUMN "heroHeadline" TEXT;
ALTER TABLE "Shop" ADD COLUMN "heroSubtext" TEXT;

-- CreateTable
CREATE TABLE "ShopContentBlock" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'text',
    "title" TEXT,
    "body" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ShopContentBlock_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "ShopContentBlock_shopId_sortOrder_idx" ON "ShopContentBlock"("shopId", "sortOrder");
