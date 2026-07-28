-- AlterTable
ALTER TABLE "Shop" ADD COLUMN     "platformFeeBps" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Shop" ADD COLUMN     "squareMerchantId" TEXT;
ALTER TABLE "Shop" ADD COLUMN     "squareLocationId" TEXT;
ALTER TABLE "Shop" ADD COLUMN     "squareAccessTokenEnc" TEXT;
ALTER TABLE "Shop" ADD COLUMN     "squareRefreshTokenEnc" TEXT;
ALTER TABLE "Shop" ADD COLUMN     "squareTokenExpiresAt" TIMESTAMP(3);
ALTER TABLE "Shop" ADD COLUMN     "squareConnectedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "ContentSubscription" ADD COLUMN     "squareCustomerId" TEXT;
ALTER TABLE "ContentSubscription" ADD COLUMN     "squareCardId" TEXT;
ALTER TABLE "ContentSubscription" ADD COLUMN     "currentPeriodEnd" TIMESTAMP(3);
ALTER TABLE "ContentSubscription" ADD COLUMN     "nextBillingAt" TIMESTAMP(3);
ALTER TABLE "ContentSubscription" ADD COLUMN     "cancelAtPeriodEnd" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "ContentSubscription" ADD COLUMN     "billingRetryCount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subscriptionId" TEXT,
    "amountCents" INTEGER NOT NULL,
    "appFeeCents" INTEGER NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "squarePaymentId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "billingPeriodStart" TIMESTAMP(3),
    "billingPeriodEnd" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Payment_squarePaymentId_key" ON "Payment"("squarePaymentId");

-- CreateIndex
CREATE INDEX "Payment_shopId_createdAt_idx" ON "Payment"("shopId", "createdAt");

-- CreateIndex
CREATE INDEX "Payment_subscriptionId_idx" ON "Payment"("subscriptionId");

-- CreateIndex
CREATE INDEX "Payment_userId_idx" ON "Payment"("userId");

-- CreateIndex
CREATE INDEX "ContentSubscription_nextBillingAt_status_idx" ON "ContentSubscription"("nextBillingAt", "status");

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "ContentSubscription"("id") ON DELETE SET NULL ON UPDATE CASCADE;
