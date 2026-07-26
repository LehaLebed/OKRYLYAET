-- Stable public catalog identifiers belong to commercial sellable items, not SKUs.
-- This is additive: existing channel, catalog, inventory and configuration rows remain untouched.
ALTER TABLE "sellable_item" ADD COLUMN "public_slug" text;

CREATE UNIQUE INDEX "sellable_item_public_slug_uq"
  ON "sellable_item" USING btree ("public_slug");
