-- DropTable
DROP TABLE IF EXISTS "ShopLiquidTemplate";

-- CreateTable
CREATE TABLE "ShopStorefrontBlockCode" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "liquidSource" TEXT NOT NULL,
    "schemaSource" TEXT NOT NULL,
    "system" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopStorefrontBlockCode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ShopStorefrontBlockCode_shopId_idx" ON "ShopStorefrontBlockCode"("shopId");

-- CreateIndex
CREATE UNIQUE INDEX "ShopStorefrontBlockCode_shopId_handle_key" ON "ShopStorefrontBlockCode"("shopId", "handle");

-- AddForeignKey
ALTER TABLE "ShopStorefrontBlockCode" ADD CONSTRAINT "ShopStorefrontBlockCode_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;
