-- CreateTable
CREATE TABLE "ShopCustomerMembership" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "calendarFeedToken" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopCustomerMembership_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ShopCustomerMembership_calendarFeedToken_key" ON "ShopCustomerMembership"("calendarFeedToken");

-- CreateIndex
CREATE INDEX "ShopCustomerMembership_userId_idx" ON "ShopCustomerMembership"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ShopCustomerMembership_shopId_userId_key" ON "ShopCustomerMembership"("shopId", "userId");

-- AddForeignKey
ALTER TABLE "ShopCustomerMembership" ADD CONSTRAINT "ShopCustomerMembership_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShopCustomerMembership" ADD CONSTRAINT "ShopCustomerMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
