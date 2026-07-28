ALTER TABLE "ShopCustomerMembership"
  ADD COLUMN "customerEmail" TEXT,
  ADD COLUMN "customerPhone" TEXT;

CREATE UNIQUE INDEX "ShopCustomerMembership_shopId_customerEmail_key"
  ON "ShopCustomerMembership"("shopId", "customerEmail");

CREATE UNIQUE INDEX "ShopCustomerMembership_shopId_customerPhone_key"
  ON "ShopCustomerMembership"("shopId", "customerPhone");
