-- CreateTable
CREATE TABLE "ShopDomain" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL,
    "hostname" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ShopDomain_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "ShopDomain_hostname_key" ON "ShopDomain"("hostname");

-- CreateIndex
CREATE INDEX "ShopDomain_shopId_idx" ON "ShopDomain"("shopId");
