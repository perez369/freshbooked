-- CreateTable
CREATE TABLE "ShopPage" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "metaTitle" TEXT,
    "metaDescription" TEXT,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopPage_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "ShopStorefrontBlock" ADD COLUMN "shopPageId" TEXT;

-- CreateIndex
CREATE INDEX "ShopPage_shopId_sortOrder_idx" ON "ShopPage"("shopId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "ShopPage_shopId_slug_key" ON "ShopPage"("shopId", "slug");

-- CreateIndex
CREATE INDEX "ShopStorefrontBlock_shopThemeId_shopPageId_sortOrder_idx" ON "ShopStorefrontBlock"("shopThemeId", "shopPageId", "sortOrder");

-- DropIndex
DROP INDEX IF EXISTS "ShopStorefrontBlock_shopThemeId_sortOrder_idx";

-- AddForeignKey
ALTER TABLE "ShopPage" ADD CONSTRAINT "ShopPage_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShopStorefrontBlock" ADD CONSTRAINT "ShopStorefrontBlock_shopPageId_fkey" FOREIGN KEY ("shopPageId") REFERENCES "ShopPage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
