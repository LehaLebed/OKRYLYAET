-- Sprint 26: Configuration Studio. Additive only; existing assignments and snapshots remain intact.
ALTER TABLE "product_option" ADD COLUMN "publication_status" text NOT NULL DEFAULT 'draft';
ALTER TABLE "product_option" ADD CONSTRAINT "product_option_publication_status_check"
  CHECK ("publication_status" IN ('draft', 'published', 'archived'));

CREATE TABLE "product_configuration_group_option" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "product_configuration_group_id" uuid NOT NULL REFERENCES "product_configuration_group"("id") ON DELETE RESTRICT,
  "product_option_assignment_id" uuid NOT NULL REFERENCES "product_option_assignment"("id") ON DELETE RESTRICT,
  "active" boolean NOT NULL DEFAULT true,
  "sort_order" integer NOT NULL DEFAULT 0,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  "archived_at" timestamptz
);
CREATE UNIQUE INDEX "product_configuration_group_option_uq" ON "product_configuration_group_option" ("product_configuration_group_id", "product_option_assignment_id");
CREATE UNIQUE INDEX "product_configuration_group_option_sort_uq" ON "product_configuration_group_option" ("product_configuration_group_id", "sort_order");
CREATE INDEX "product_configuration_group_option_assignment_idx" ON "product_configuration_group_option" ("product_option_assignment_id");

-- Preserve all existing configuration placement before Studio starts using explicit membership.
INSERT INTO "product_configuration_group_option" ("product_configuration_group_id", "product_option_assignment_id", "sort_order")
SELECT "product_configuration_group_id", "id", "sort_order"
FROM "product_option_assignment"
WHERE "product_configuration_group_id" IS NOT NULL
ON CONFLICT ("product_configuration_group_id", "product_option_assignment_id") DO NOTHING;

CREATE TABLE "product_option_price_effect_revision" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "product_option_assignment_id" uuid NOT NULL REFERENCES "product_option_assignment"("id") ON DELETE RESTRICT,
  "product_option_choice_id" uuid NOT NULL REFERENCES "product_option_choice"("id") ON DELETE RESTRICT,
  "effect_type" text NOT NULL DEFAULT 'none',
  "amount_minor" integer NOT NULL DEFAULT 0,
  "percentage_basis_points" integer,
  "valid_from" timestamptz NOT NULL DEFAULT now(),
  "valid_to" timestamptz,
  "status" text NOT NULL DEFAULT 'active',
  "approved_by_subject" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "archived_at" timestamptz,
  CONSTRAINT "product_option_price_effect_kind_check" CHECK ("effect_type" IN ('none', 'fixed_amount', 'percentage')),
  CONSTRAINT "product_option_price_effect_percentage_check" CHECK ("effect_type" <> 'percentage' OR "percentage_basis_points" IS NOT NULL)
);
CREATE UNIQUE INDEX "product_option_price_effect_revision_uq" ON "product_option_price_effect_revision" ("product_option_assignment_id", "product_option_choice_id", "valid_from");
CREATE INDEX "product_option_price_effect_active_idx" ON "product_option_price_effect_revision" ("product_option_assignment_id", "product_option_choice_id", "status", "valid_from");

-- Convert current canonical assignment effects into the first active revision.
INSERT INTO "product_option_price_effect_revision" ("product_option_assignment_id", "product_option_choice_id", "effect_type", "amount_minor", "status", "approved_by_subject")
SELECT "product_option_assignment_id", "product_option_choice_id",
  CASE WHEN COALESCE("price_adjustment_minor", 0) = 0 THEN 'none' ELSE 'fixed_amount' END,
  COALESCE("price_adjustment_minor", 0), 'active', 'migration-0011'
FROM "product_option_assignment_choice";
