-- Sprint 13: physical variants are only physical identities. Preparation is configuration, never a SKU.
-- This migration transforms only known Sprint 12 development records. It aborts on unknown active reinforced rows.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM product_variant
    WHERE active = true AND execution = 'reinforced' AND sku NOT IN ('LC100-REINF-L', 'LC100-REINF-R')
  ) THEN
    RAISE EXCEPTION 'Manual product-configuration migration is required for non-development reinforced variants.';
  END IF;
END $$;

CREATE TABLE mold (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text NOT NULL UNIQUE, name text NOT NULL,
  active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz
);
CREATE TABLE product_variant_mold (
  product_variant_id uuid NOT NULL REFERENCES product_variant(id) ON DELETE RESTRICT,
  mold_id uuid NOT NULL REFERENCES mold(id) ON DELETE RESTRICT, active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz,
  PRIMARY KEY(product_variant_id, mold_id)
);

CREATE TABLE product_option (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text NOT NULL UNIQUE, public_name text NOT NULL,
  internal_production_name text NOT NULL, short_explanation text, detailed_explanation text,
  customer_receives_text text, recommended_when_text text,
  input_type text NOT NULL CHECK(input_type IN ('boolean','single_choice','multiple_choice')),
  active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0,
  manufacturing_instructions text, created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz
);
CREATE TABLE product_option_choice (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_option_id uuid NOT NULL REFERENCES product_option(id) ON DELETE RESTRICT,
  code text NOT NULL, public_name text NOT NULL, internal_production_name text NOT NULL,
  short_explanation text, detailed_explanation text, customer_receives_text text, recommended_when_text text,
  price_adjustment_minor integer NOT NULL DEFAULT 0, weight_adjustment_grams integer NOT NULL DEFAULT 0,
  lead_time_adjustment_days integer NOT NULL DEFAULT 0, production_time_minutes integer NOT NULL DEFAULT 0,
  manufacturing_instructions text, active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz,
  UNIQUE(product_option_id, code)
);
CREATE TABLE product_option_assignment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_id uuid NOT NULL REFERENCES product(id) ON DELETE RESTRICT,
  product_option_id uuid NOT NULL REFERENCES product_option(id) ON DELETE RESTRICT,
  required boolean NOT NULL DEFAULT false,
  charge_scope text NOT NULL DEFAULT 'per_component' CHECK(charge_scope IN ('per_configuration','per_component','per_bundle')),
  default_choice_id uuid REFERENCES product_option_choice(id) ON DELETE RESTRICT,
  recommended_choice_id uuid REFERENCES product_option_choice(id) ON DELETE RESTRICT,
  active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz,
  UNIQUE(product_id, product_option_id)
);
CREATE TABLE product_option_assignment_choice (
  product_option_assignment_id uuid NOT NULL REFERENCES product_option_assignment(id) ON DELETE RESTRICT,
  product_option_choice_id uuid NOT NULL REFERENCES product_option_choice(id) ON DELETE RESTRICT,
  active boolean NOT NULL DEFAULT true, price_adjustment_minor integer, weight_adjustment_grams integer,
  lead_time_adjustment_days integer, production_time_minutes integer, manufacturing_instructions text,
  PRIMARY KEY(product_option_assignment_id, product_option_choice_id)
);
CREATE TABLE product_option_rule (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_option_assignment_id uuid NOT NULL REFERENCES product_option_assignment(id) ON DELETE RESTRICT,
  effect text NOT NULL CHECK(effect IN ('visibility','requirement','prohibition')),
  subject_type text NOT NULL CHECK(subject_type IN ('variant_side','vehicle_body','fitment_attribute','option_choice','product_category')),
  operator text NOT NULL CHECK(operator IN ('equals','not_equals','in','not_in','selected','not_selected')),
  subject_variant_side text CHECK(subject_variant_side IN ('left','right','none')),
  subject_vehicle_body_id uuid REFERENCES vehicle_body(id) ON DELETE RESTRICT,
  subject_fitment_attribute_value_id uuid REFERENCES fitment_attribute_value(id) ON DELETE RESTRICT,
  subject_product_category_id uuid REFERENCES product_category(id) ON DELETE RESTRICT,
  subject_product_option_choice_id uuid REFERENCES product_option_choice(id) ON DELETE RESTRICT,
  active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz,
  CHECK(num_nonnulls(subject_variant_side, subject_vehicle_body_id, subject_fitment_attribute_value_id, subject_product_category_id, subject_product_option_choice_id) = 1)
);
CREATE TABLE product_option_preset (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_id uuid NOT NULL REFERENCES product(id) ON DELETE RESTRICT,
  code text NOT NULL, public_name text, internal_name text NOT NULL, active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz, UNIQUE(product_id, code)
);
CREATE TABLE product_option_preset_item (
  product_option_preset_id uuid NOT NULL REFERENCES product_option_preset(id) ON DELETE RESTRICT,
  product_option_assignment_id uuid NOT NULL REFERENCES product_option_assignment(id) ON DELETE RESTRICT,
  product_option_choice_id uuid NOT NULL REFERENCES product_option_choice(id) ON DELETE RESTRICT,
  PRIMARY KEY(product_option_preset_id, product_option_assignment_id)
);
CREATE TABLE product_option_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_option_id uuid REFERENCES product_option(id) ON DELETE RESTRICT,
  product_option_choice_id uuid REFERENCES product_option_choice(id) ON DELETE RESTRICT,
  media_asset_id uuid NOT NULL REFERENCES media_asset(id) ON DELETE RESTRICT,
  presentation_type text NOT NULL DEFAULT 'static_image' CHECK(presentation_type IN ('static_image','gallery','video','overlay','before_after','three_d')),
  sort_order integer NOT NULL DEFAULT 0, alt_text text NOT NULL, caption text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK((product_option_id IS NOT NULL) <> (product_option_choice_id IS NOT NULL))
);
CREATE UNIQUE INDEX product_option_media_option_uq ON product_option_media(product_option_id, media_asset_id) WHERE product_option_id IS NOT NULL;
CREATE UNIQUE INDEX product_option_media_choice_uq ON product_option_media(product_option_choice_id, media_asset_id) WHERE product_option_choice_id IS NOT NULL;
CREATE TABLE product_configuration (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_variant_id uuid REFERENCES product_variant(id) ON DELETE RESTRICT,
  bundle_id uuid REFERENCES bundle(id) ON DELETE RESTRICT, vehicle_body_id uuid REFERENCES vehicle_body(id) ON DELETE RESTRICT,
  selected_preset_id uuid REFERENCES product_option_preset(id) ON DELETE RESTRICT,
  validation_status text NOT NULL CHECK(validation_status IN ('valid','invalid')),
  validation_result jsonb NOT NULL, base_price_minor integer NOT NULL, option_price_adjustment_minor integer NOT NULL,
  total_price_minor integer NOT NULL, weight_adjustment_grams integer NOT NULL DEFAULT 0,
  lead_time_adjustment_days integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(), locked_at timestamptz,
  CHECK((product_variant_id IS NOT NULL) <> (bundle_id IS NOT NULL)),
  CHECK(total_price_minor = base_price_minor + option_price_adjustment_minor)
);
CREATE TABLE product_configuration_selection (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_configuration_id uuid NOT NULL REFERENCES product_configuration(id) ON DELETE RESTRICT,
  product_option_assignment_id uuid NOT NULL REFERENCES product_option_assignment(id) ON DELETE RESTRICT,
  product_option_choice_id uuid NOT NULL REFERENCES product_option_choice(id) ON DELETE RESTRICT,
  applies_to text NOT NULL CHECK(applies_to IN ('configuration','bundle','component')),
  product_variant_id uuid REFERENCES product_variant(id) ON DELETE RESTRICT,
  public_option_name_snapshot text NOT NULL, public_choice_name_snapshot text NOT NULL,
  internal_production_name_snapshot text NOT NULL, manufacturing_instructions_snapshot text,
  price_adjustment_minor integer NOT NULL DEFAULT 0, weight_adjustment_grams integer NOT NULL DEFAULT 0,
  lead_time_adjustment_days integer NOT NULL DEFAULT 0, production_time_minutes integer NOT NULL DEFAULT 0,
  help_revision_reference text,
  UNIQUE(product_configuration_id, product_option_assignment_id, product_option_choice_id, applies_to, product_variant_id)
);

-- A prepared unit is a separately tracked physical fact linked to its immutable configuration snapshot.
ALTER TABLE stock_item ADD COLUMN prepared_configuration_id uuid REFERENCES product_configuration(id) ON DELETE RESTRICT;
ALTER TABLE stock_item DROP CONSTRAINT stock_item_stock_item_type_check;
ALTER TABLE stock_item ADD CONSTRAINT stock_item_stock_item_type_check CHECK(stock_item_type IN ('individual_variant','prepared_variant','prepacked_bundle'));
ALTER TABLE stock_item ADD CONSTRAINT stock_item_prepared_configuration_shape CHECK(
  (stock_item_type = 'prepared_variant' AND product_variant_id IS NOT NULL AND prepared_configuration_id IS NOT NULL)
  OR (stock_item_type <> 'prepared_variant' AND prepared_configuration_id IS NULL)
);
DROP INDEX stock_item_variant_uq;
CREATE UNIQUE INDEX stock_item_base_variant_uq ON stock_item(product_variant_id) WHERE product_variant_id IS NOT NULL AND stock_item_type = 'individual_variant';
CREATE UNIQUE INDEX stock_item_prepared_variant_configuration_uq ON stock_item(product_variant_id, prepared_configuration_id) WHERE stock_item_type = 'prepared_variant';

-- Controlled development-only transformation. Old rows remain archived for recoverability; no row is deleted.
INSERT INTO product_variant(product_id, sku, side, revision, made_to_order, default_production_lead_time_days, active)
SELECT product_id, 'LC100-FENDER-L', 'left', '1', false, 7, true FROM product_variant WHERE sku = 'LC100-STD-L'
ON CONFLICT(sku) DO NOTHING;
INSERT INTO product_variant(product_id, sku, side, revision, made_to_order, default_production_lead_time_days, active)
SELECT product_id, 'LC100-FENDER-R', 'right', '1', false, 7, true FROM product_variant WHERE sku = 'LC100-STD-R'
ON CONFLICT(sku) DO NOTHING;

INSERT INTO product_fitment(product_variant_id, vehicle_body_id, status, notes, verified_at, verified_by_subject)
SELECT new_variant.id, old_fitment.vehicle_body_id, old_fitment.status, old_fitment.notes, old_fitment.verified_at, old_fitment.verified_by_subject
FROM product_fitment old_fitment
JOIN product_variant old_variant ON old_variant.id = old_fitment.product_variant_id
JOIN product_variant new_variant ON new_variant.sku = CASE old_variant.side WHEN 'left' THEN 'LC100-FENDER-L' ELSE 'LC100-FENDER-R' END
WHERE old_variant.sku IN ('LC100-STD-L','LC100-STD-R','LC100-REINF-L','LC100-REINF-R')
ON CONFLICT(product_variant_id, vehicle_body_id) DO NOTHING;

INSERT INTO mold(code, name) VALUES ('LC100-FENDER-L-MOLD', 'Land Cruiser 100: левое крыло'), ('LC100-FENDER-R-MOLD', 'Land Cruiser 100: правое крыло') ON CONFLICT(code) DO NOTHING;
INSERT INTO product_variant_mold(product_variant_id, mold_id)
SELECT variant.id, mold.id FROM product_variant variant JOIN mold ON mold.code = CASE variant.side WHEN 'left' THEN 'LC100-FENDER-L-MOLD' ELSE 'LC100-FENDER-R-MOLD' END
WHERE variant.sku IN ('LC100-FENDER-L','LC100-FENDER-R') ON CONFLICT DO NOTHING;

INSERT INTO sellable_item(item_type, product_variant_id)
SELECT 'variant', id FROM product_variant WHERE sku IN ('LC100-FENDER-L','LC100-FENDER-R') ON CONFLICT DO NOTHING;
INSERT INTO stock_item(stock_item_type, sku, product_variant_id)
SELECT 'individual_variant', 'LC100-FENDER-L-STOCK', id FROM product_variant WHERE sku = 'LC100-FENDER-L' ON CONFLICT DO NOTHING;
INSERT INTO stock_item(stock_item_type, sku, product_variant_id)
SELECT 'individual_variant', 'LC100-FENDER-R-STOCK', id FROM product_variant WHERE sku = 'LC100-FENDER-R' ON CONFLICT DO NOTHING;

INSERT INTO bundle(code, name, slug, status, active)
SELECT 'LC100-FENDER-PAIR', 'Комплект передних крыльев Land Cruiser 100', 'fender-pair', 'active', true
WHERE NOT EXISTS (SELECT 1 FROM bundle WHERE code = 'LC100-FENDER-PAIR');
INSERT INTO bundle_item(bundle_id, product_variant_id, quantity, sort_order)
SELECT bundle.id, variant.id, 1, CASE variant.side WHEN 'left' THEN 0 ELSE 1 END FROM bundle CROSS JOIN product_variant variant
WHERE bundle.code = 'LC100-FENDER-PAIR' AND variant.sku IN ('LC100-FENDER-L','LC100-FENDER-R') ON CONFLICT DO NOTHING;
INSERT INTO sellable_item(item_type, bundle_id) SELECT 'bundle', id FROM bundle WHERE code = 'LC100-FENDER-PAIR' ON CONFLICT DO NOTHING;
INSERT INTO stock_item(stock_item_type, sku, bundle_id) SELECT 'prepacked_bundle', 'LC100-FENDER-PAIR-PACK', id FROM bundle WHERE code = 'LC100-FENDER-PAIR' ON CONFLICT DO NOTHING;

-- Copy only the known standard development price to the corrected canonical sellable targets.
INSERT INTO warehouse_price(warehouse_id, sellable_item_id, amount_minor, compare_at_amount_minor, currency, status, valid_from, valid_to, approved_by_subject)
SELECT old_price.warehouse_id, new_sellable.id, old_price.amount_minor, old_price.compare_at_amount_minor, old_price.currency, old_price.status, old_price.valid_from, old_price.valid_to, old_price.approved_by_subject
FROM warehouse_price old_price
JOIN sellable_item old_sellable ON old_sellable.id = old_price.sellable_item_id
JOIN product_variant old_variant ON old_variant.id = old_sellable.product_variant_id
JOIN product_variant new_variant ON new_variant.sku = CASE old_variant.side WHEN 'left' THEN 'LC100-FENDER-L' ELSE 'LC100-FENDER-R' END
JOIN sellable_item new_sellable ON new_sellable.product_variant_id = new_variant.id
WHERE old_variant.sku IN ('LC100-STD-L','LC100-STD-R') AND old_price.archived_at IS NULL
ON CONFLICT(warehouse_id, sellable_item_id, valid_from) DO NOTHING;
INSERT INTO warehouse_price(warehouse_id, sellable_item_id, amount_minor, compare_at_amount_minor, currency, status, valid_from, valid_to, approved_by_subject)
SELECT old_price.warehouse_id, new_sellable.id, old_price.amount_minor, old_price.compare_at_amount_minor, old_price.currency, old_price.status, old_price.valid_from, old_price.valid_to, old_price.approved_by_subject
FROM warehouse_price old_price
JOIN sellable_item old_sellable ON old_sellable.id = old_price.sellable_item_id
JOIN bundle old_bundle ON old_bundle.id = old_sellable.bundle_id
JOIN sellable_item new_sellable ON new_sellable.bundle_id = (SELECT id FROM bundle WHERE code = 'LC100-FENDER-PAIR')
WHERE old_bundle.code = 'LC100-STD-PAIR' AND old_price.archived_at IS NULL
ON CONFLICT(warehouse_id, sellable_item_id, valid_from) DO NOTHING;

-- Transfer development balances into canonical base-stock rows, then zero/archive legacy stock so it cannot be sold twice.
INSERT INTO inventory_balance(warehouse_id, stock_item_id, on_hand_quantity, reserved_quantity)
SELECT old_balance.warehouse_id, new_stock.id, old_balance.on_hand_quantity, old_balance.reserved_quantity
FROM inventory_balance old_balance
JOIN stock_item old_stock ON old_stock.id = old_balance.stock_item_id
JOIN stock_item new_stock ON new_stock.sku = CASE old_stock.sku WHEN 'LC100-STD-L-STOCK' THEN 'LC100-FENDER-L-STOCK' ELSE 'LC100-FENDER-R-STOCK' END
WHERE old_stock.sku IN ('LC100-STD-L-STOCK','LC100-STD-R-STOCK')
ON CONFLICT(warehouse_id, stock_item_id) DO UPDATE SET on_hand_quantity = EXCLUDED.on_hand_quantity, reserved_quantity = EXCLUDED.reserved_quantity, updated_at = now();
UPDATE inventory_balance SET on_hand_quantity = 0, reserved_quantity = 0, updated_at = now()
WHERE stock_item_id IN (SELECT id FROM stock_item WHERE sku IN ('LC100-STD-L-STOCK','LC100-STD-R-STOCK','LC100-REINF-L-STOCK','LC100-REINF-R-STOCK'));

-- Package dimensions for a standard physical fender remain valid for the corrected base identity.
UPDATE shipping_profile profile SET product_variant_id = new_variant.id
FROM product_variant old_variant JOIN product_variant new_variant ON new_variant.sku = CASE old_variant.side WHEN 'left' THEN 'LC100-FENDER-L' ELSE 'LC100-FENDER-R' END
WHERE profile.product_variant_id = old_variant.id AND old_variant.sku IN ('LC100-STD-L','LC100-STD-R');
UPDATE shipping_profile SET archived_at = now(), status = 'archived'
WHERE product_variant_id IN (SELECT id FROM product_variant WHERE sku IN ('LC100-REINF-L','LC100-REINF-R')) AND archived_at IS NULL;
UPDATE shipping_profile SET bundle_id = (SELECT id FROM bundle WHERE code = 'LC100-FENDER-PAIR')
WHERE bundle_id = (SELECT id FROM bundle WHERE code = 'LC100-STD-PAIR');
UPDATE shipping_profile SET archived_at = now(), status = 'archived'
WHERE bundle_id = (SELECT id FROM bundle WHERE code = 'LC100-REINF-PAIR') AND archived_at IS NULL;

UPDATE warehouse_price SET archived_at = now(), status = 'cancelled'
WHERE sellable_item_id IN (SELECT id FROM sellable_item WHERE product_variant_id IN (SELECT id FROM product_variant WHERE sku IN ('LC100-STD-L','LC100-STD-R','LC100-REINF-L','LC100-REINF-R')) OR bundle_id IN (SELECT id FROM bundle WHERE code IN ('LC100-STD-PAIR','LC100-REINF-PAIR')))
AND archived_at IS NULL;
UPDATE sellable_item SET active = false, archived_at = now()
WHERE product_variant_id IN (SELECT id FROM product_variant WHERE sku IN ('LC100-STD-L','LC100-STD-R','LC100-REINF-L','LC100-REINF-R')) OR bundle_id IN (SELECT id FROM bundle WHERE code IN ('LC100-STD-PAIR','LC100-REINF-PAIR'));
UPDATE stock_item SET active = false, archived_at = now()
WHERE sku IN ('LC100-STD-L-STOCK','LC100-STD-R-STOCK','LC100-REINF-L-STOCK','LC100-REINF-R-STOCK','LC100-STD-PAIR-PACK','LC100-REINF-PAIR-PACK');
UPDATE bundle SET active = false, status = 'archived', archived_at = now() WHERE code IN ('LC100-STD-PAIR','LC100-REINF-PAIR');
UPDATE product_variant SET active = false, archived_at = now() WHERE sku IN ('LC100-STD-L','LC100-STD-R','LC100-REINF-L','LC100-REINF-R');

-- The execution field encoded a configuration as physical identity. It is intentionally removed after transformation.
ALTER TABLE product_variant DROP COLUMN execution;

-- Recovery: restore from a database backup before 0004. For development data, archived legacy records retain IDs and source facts.
