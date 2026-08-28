-- CreateTable
CREATE TABLE "Theme" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "previewImageUrl" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Theme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShopTheme" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "themeId" TEXT NOT NULL,
    "draftSettings" JSONB NOT NULL,
    "publishedSettings" JSONB NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopTheme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShopMediaAsset" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "pathname" TEXT NOT NULL,
    "contentType" TEXT,
    "sizeBytes" INTEGER,
    "width" INTEGER,
    "height" INTEGER,
    "alt" TEXT,
    "filename" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShopMediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Theme_slug_key" ON "Theme"("slug");

-- CreateIndex
CREATE INDEX "ShopTheme_shopId_isActive_idx" ON "ShopTheme"("shopId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "ShopTheme_shopId_themeId_key" ON "ShopTheme"("shopId", "themeId");

-- CreateIndex
CREATE INDEX "ShopMediaAsset_shopId_createdAt_idx" ON "ShopMediaAsset"("shopId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ShopMediaAsset_shopId_pathname_key" ON "ShopMediaAsset"("shopId", "pathname");

-- AddForeignKey
ALTER TABLE "ShopTheme" ADD CONSTRAINT "ShopTheme_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShopTheme" ADD CONSTRAINT "ShopTheme_themeId_fkey" FOREIGN KEY ("themeId") REFERENCES "Theme"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShopMediaAsset" ADD CONSTRAINT "ShopMediaAsset_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Seed Classic theme catalog entry
INSERT INTO "Theme" ("id", "slug", "name", "description", "version", "active", "createdAt", "updatedAt")
VALUES (
  'theme_classic',
  'classic',
  'Classic',
  'Clean default storefront with sections, accent color, logo, and fonts.',
  1,
  true,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
);
