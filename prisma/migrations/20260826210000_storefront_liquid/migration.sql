-- CreateTable
CREATE TABLE "ShopLiquidTemplate" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'snippet',
    "source" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopLiquidTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ShopLiquidTemplate_shopId_idx" ON "ShopLiquidTemplate"("shopId");

-- CreateIndex
CREATE UNIQUE INDEX "ShopLiquidTemplate_shopId_handle_key" ON "ShopLiquidTemplate"("shopId", "handle");

-- AddForeignKey
ALTER TABLE "ShopLiquidTemplate" ADD CONSTRAINT "ShopLiquidTemplate_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;
