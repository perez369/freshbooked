-- CreateTable
CREATE TABLE "ShopMenu" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopMenu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShopMenuItem" (
    "id" TEXT NOT NULL,
    "menuId" TEXT NOT NULL,
    "parentId" TEXT,
    "label" TEXT NOT NULL,
    "linkType" TEXT NOT NULL DEFAULT 'custom',
    "linkValue" TEXT,
    "openInNewTab" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopMenuItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ShopMenu_shopId_idx" ON "ShopMenu"("shopId");

-- CreateIndex
CREATE UNIQUE INDEX "ShopMenu_shopId_handle_key" ON "ShopMenu"("shopId", "handle");

-- CreateIndex
CREATE INDEX "ShopMenuItem_menuId_sortOrder_idx" ON "ShopMenuItem"("menuId", "sortOrder");

-- CreateIndex
CREATE INDEX "ShopMenuItem_parentId_idx" ON "ShopMenuItem"("parentId");

-- AddForeignKey
ALTER TABLE "ShopMenu" ADD CONSTRAINT "ShopMenu_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShopMenuItem" ADD CONSTRAINT "ShopMenuItem_menuId_fkey" FOREIGN KEY ("menuId") REFERENCES "ShopMenu"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShopMenuItem" ADD CONSTRAINT "ShopMenuItem_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "ShopMenuItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
