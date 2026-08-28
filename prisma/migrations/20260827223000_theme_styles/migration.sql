-- AlterTable
ALTER TABLE "ShopTheme" ADD COLUMN "sharedCssSource" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "ShopStorefrontBlockCode" ADD COLUMN "cssSource" TEXT NOT NULL DEFAULT '';
