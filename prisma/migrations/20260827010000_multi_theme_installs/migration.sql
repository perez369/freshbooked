-- Multi-theme installs: name on ShopTheme; block codes + layout scoped to ShopTheme.

ALTER TABLE "ShopTheme" ADD COLUMN "name" TEXT;

UPDATE "ShopTheme" AS st
SET "name" = COALESCE(
  (SELECT t."name" FROM "Theme" AS t WHERE t."id" = st."themeId"),
  'Theme'
);

ALTER TABLE "ShopTheme" ALTER COLUMN "name" SET NOT NULL;

DROP INDEX IF EXISTS "ShopTheme_shopId_themeId_key";
CREATE INDEX "ShopTheme_shopId_themeId_idx" ON "ShopTheme"("shopId", "themeId");

ALTER TABLE "ShopStorefrontBlockCode" ADD COLUMN "shopThemeId" TEXT;
ALTER TABLE "ShopStorefrontBlock" ADD COLUMN "shopThemeId" TEXT;

-- Attach existing assets to each shop's active theme (fallback: any theme for the shop).
UPDATE "ShopStorefrontBlockCode" AS c
SET "shopThemeId" = COALESCE(
  (
    SELECT st."id" FROM "ShopTheme" AS st
    WHERE st."shopId" = c."shopId" AND st."isActive" = true
    ORDER BY st."updatedAt" DESC
    LIMIT 1
  ),
  (
    SELECT st."id" FROM "ShopTheme" AS st
    WHERE st."shopId" = c."shopId"
    ORDER BY st."createdAt" ASC
    LIMIT 1
  )
);

UPDATE "ShopStorefrontBlock" AS b
SET "shopThemeId" = COALESCE(
  (
    SELECT st."id" FROM "ShopTheme" AS st
    WHERE st."shopId" = b."shopId" AND st."isActive" = true
    ORDER BY st."updatedAt" DESC
    LIMIT 1
  ),
  (
    SELECT st."id" FROM "ShopTheme" AS st
    WHERE st."shopId" = b."shopId"
    ORDER BY st."createdAt" ASC
    LIMIT 1
  )
);

-- Orphan assets (no ShopTheme yet) cannot be kept; remove them.
DELETE FROM "ShopStorefrontBlockCode" WHERE "shopThemeId" IS NULL;
DELETE FROM "ShopStorefrontBlock" WHERE "shopThemeId" IS NULL;

ALTER TABLE "ShopStorefrontBlockCode" ALTER COLUMN "shopThemeId" SET NOT NULL;
ALTER TABLE "ShopStorefrontBlock" ALTER COLUMN "shopThemeId" SET NOT NULL;

DROP INDEX IF EXISTS "ShopStorefrontBlockCode_shopId_handle_key";
CREATE UNIQUE INDEX "ShopStorefrontBlockCode_shopThemeId_handle_key" ON "ShopStorefrontBlockCode"("shopThemeId", "handle");
CREATE INDEX "ShopStorefrontBlockCode_shopThemeId_idx" ON "ShopStorefrontBlockCode"("shopThemeId");

CREATE INDEX "ShopStorefrontBlock_shopThemeId_sortOrder_idx" ON "ShopStorefrontBlock"("shopThemeId", "sortOrder");

ALTER TABLE "ShopStorefrontBlockCode"
  ADD CONSTRAINT "ShopStorefrontBlockCode_shopThemeId_fkey"
  FOREIGN KEY ("shopThemeId") REFERENCES "ShopTheme"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ShopStorefrontBlock"
  ADD CONSTRAINT "ShopStorefrontBlock_shopThemeId_fkey"
  FOREIGN KEY ("shopThemeId") REFERENCES "ShopTheme"("id") ON DELETE CASCADE ON UPDATE CASCADE;
