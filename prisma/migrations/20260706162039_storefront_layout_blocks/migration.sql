-- CreateTable
CREATE TABLE "ShopStorefrontBlock" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL,
    "blockType" TEXT NOT NULL,
    "contentBlockId" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ShopStorefrontBlock_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ShopStorefrontBlock_contentBlockId_fkey" FOREIGN KEY ("contentBlockId") REFERENCES "ShopContentBlock" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "ShopStorefrontBlock_shopId_sortOrder_idx" ON "ShopStorefrontBlock"("shopId", "sortOrder");

-- CreateIndex
CREATE INDEX "ShopStorefrontBlock_contentBlockId_idx" ON "ShopStorefrontBlock"("contentBlockId");
