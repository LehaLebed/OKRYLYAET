-- Canonical catalog, pricing, inventory, media, and shipping foundation.
-- Products are global. Warehouses, prices, balances, and channel projections remain separate facts.

CREATE TABLE product_category (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text NOT NULL UNIQUE, name text NOT NULL, slug text NOT NULL UNIQUE,
  active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz
);

CREATE TABLE product (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_category_id uuid NOT NULL REFERENCES product_category(id) ON DELETE RESTRICT,
  internal_name text NOT NULL, public_name text NOT NULL, slug text NOT NULL, short_description text, full_description text,
  publication_status text NOT NULL DEFAULT 'draft' CHECK (publication_status IN ('draft','published','archived')),
  development_status text NOT NULL DEFAULT 'active' CHECK (development_status IN ('active','retired')),
  manufacturing_status text NOT NULL DEFAULT 'active' CHECK (manufacturing_status IN ('active','made_to_order','retired')),
  default_lead_time_min_days integer, default_lead_time_max_days integer,
  vat_readiness text NOT NULL DEFAULT 'not_configured' CHECK (vat_readiness IN ('not_configured','included','excluded')),
  active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz,
  UNIQUE(product_category_id, slug),
  CHECK(default_lead_time_min_days IS NULL OR default_lead_time_min_days >= 0),
  CHECK(default_lead_time_max_days IS NULL OR default_lead_time_max_days >= COALESCE(default_lead_time_min_days, 0))
);

CREATE TABLE product_variant (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_id uuid NOT NULL REFERENCES product(id) ON DELETE RESTRICT,
  sku text NOT NULL UNIQUE, side text NOT NULL DEFAULT 'none' CHECK(side IN ('left','right','none')),
  execution text NOT NULL DEFAULT 'standard', revision text NOT NULL DEFAULT '1', made_to_order boolean NOT NULL DEFAULT false,
  default_production_lead_time_days integer, manufacturing_notes text, active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz,
  CHECK(default_production_lead_time_days IS NULL OR default_production_lead_time_days >= 0)
);

CREATE TABLE product_fitment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_variant_id uuid NOT NULL REFERENCES product_variant(id) ON DELETE RESTRICT,
  vehicle_body_id uuid NOT NULL REFERENCES vehicle_body(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'verified' CHECK(status IN ('verified','provisional','retired')), notes text,
  verified_at timestamptz, verified_by_subject text, created_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz,
  UNIQUE(product_variant_id, vehicle_body_id)
);
CREATE TABLE product_fitment_attribute_value (
  product_fitment_id uuid NOT NULL REFERENCES product_fitment(id) ON DELETE RESTRICT,
  fitment_attribute_value_id uuid NOT NULL REFERENCES fitment_attribute_value(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(product_fitment_id, fitment_attribute_value_id)
);

CREATE TABLE bundle (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text NOT NULL UNIQUE, name text NOT NULL, slug text NOT NULL UNIQUE, description text,
  status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','active','archived')),
  active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz
);
CREATE TABLE bundle_item (
  bundle_id uuid NOT NULL REFERENCES bundle(id) ON DELETE RESTRICT, product_variant_id uuid NOT NULL REFERENCES product_variant(id) ON DELETE RESTRICT,
  quantity integer NOT NULL CHECK(quantity > 0), sort_order integer NOT NULL DEFAULT 0 CHECK(sort_order >= 0),
  PRIMARY KEY(bundle_id, product_variant_id), UNIQUE(bundle_id, sort_order)
);

CREATE TABLE sellable_item (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), item_type text NOT NULL CHECK(item_type IN ('variant','bundle')),
  product_variant_id uuid REFERENCES product_variant(id) ON DELETE RESTRICT, bundle_id uuid REFERENCES bundle(id) ON DELETE RESTRICT,
  active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz,
  CHECK((product_variant_id IS NOT NULL) <> (bundle_id IS NOT NULL)),
  CHECK((item_type = 'variant' AND product_variant_id IS NOT NULL) OR (item_type = 'bundle' AND bundle_id IS NOT NULL))
);
CREATE UNIQUE INDEX sellable_item_variant_uq ON sellable_item(product_variant_id) WHERE product_variant_id IS NOT NULL;
CREATE UNIQUE INDEX sellable_item_bundle_uq ON sellable_item(bundle_id) WHERE bundle_id IS NOT NULL;

CREATE TABLE stock_item (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), stock_item_type text NOT NULL CHECK(stock_item_type IN ('individual_variant','prepacked_bundle')),
  sku text NOT NULL UNIQUE, product_variant_id uuid REFERENCES product_variant(id) ON DELETE RESTRICT, bundle_id uuid REFERENCES bundle(id) ON DELETE RESTRICT,
  active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz,
  CHECK((product_variant_id IS NOT NULL) <> (bundle_id IS NOT NULL)),
  CHECK((stock_item_type = 'individual_variant' AND product_variant_id IS NOT NULL) OR (stock_item_type = 'prepacked_bundle' AND bundle_id IS NOT NULL))
);
CREATE UNIQUE INDEX stock_item_variant_uq ON stock_item(product_variant_id) WHERE product_variant_id IS NOT NULL;
CREATE UNIQUE INDEX stock_item_bundle_uq ON stock_item(bundle_id) WHERE bundle_id IS NOT NULL;

CREATE TABLE warehouse (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text NOT NULL UNIQUE, name text NOT NULL,
  warehouse_type text NOT NULL CHECK(warehouse_type IN ('production','sales')), city text NOT NULL, address_text text,
  bundle_fulfillment_policy jsonb NOT NULL DEFAULT '{"priority":["prepacked_bundle","loose_components"]}'::jsonb,
  active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz
);

CREATE TABLE warehouse_price (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), warehouse_id uuid NOT NULL REFERENCES warehouse(id) ON DELETE RESTRICT,
  sellable_item_id uuid NOT NULL REFERENCES sellable_item(id) ON DELETE RESTRICT, amount_minor integer NOT NULL CHECK(amount_minor >= 0),
  compare_at_amount_minor integer CHECK(compare_at_amount_minor IS NULL OR compare_at_amount_minor >= amount_minor), currency text NOT NULL DEFAULT 'RUB' CHECK(currency = 'RUB'),
  status text NOT NULL DEFAULT 'active' CHECK(status IN ('scheduled','active','expired','cancelled')), valid_from timestamptz NOT NULL DEFAULT now(), valid_to timestamptz,
  approved_by_subject text, created_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz,
  CHECK(valid_to IS NULL OR valid_to > valid_from), UNIQUE(warehouse_id, sellable_item_id, valid_from)
);
CREATE INDEX warehouse_price_effective_idx ON warehouse_price(warehouse_id, sellable_item_id, valid_from DESC) WHERE archived_at IS NULL;

CREATE TABLE inventory_balance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), warehouse_id uuid NOT NULL REFERENCES warehouse(id) ON DELETE RESTRICT,
  stock_item_id uuid NOT NULL REFERENCES stock_item(id) ON DELETE RESTRICT, on_hand_quantity integer NOT NULL DEFAULT 0 CHECK(on_hand_quantity >= 0),
  reserved_quantity integer NOT NULL DEFAULT 0 CHECK(reserved_quantity >= 0 AND reserved_quantity <= on_hand_quantity),
  available_quantity integer GENERATED ALWAYS AS (on_hand_quantity - reserved_quantity) STORED,
  updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(warehouse_id, stock_item_id)
);
CREATE TABLE inventory_movement (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), warehouse_id uuid NOT NULL REFERENCES warehouse(id) ON DELETE RESTRICT,
  stock_item_id uuid NOT NULL REFERENCES stock_item(id) ON DELETE RESTRICT,
  movement_type text NOT NULL CHECK(movement_type IN ('opening_balance','receipt','production_receipt','sale','transfer_out','transfer_in','return','correction','damage','bundle_assembly_input','bundle_assembly_output','bundle_disassembly_input','bundle_disassembly_output')),
  quantity_delta integer NOT NULL CHECK(quantity_delta <> 0), source_type text, source_id uuid, idempotency_key uuid NOT NULL, reason text,
  occurred_at timestamptz NOT NULL DEFAULT now(), recorded_by_subject text, UNIQUE(warehouse_id, idempotency_key)
);
CREATE UNIQUE INDEX inventory_production_receipt_source_uq ON inventory_movement(source_type, source_id) WHERE movement_type = 'production_receipt' AND source_id IS NOT NULL;
CREATE INDEX inventory_movement_stock_idx ON inventory_movement(warehouse_id, stock_item_id, occurred_at DESC);
CREATE TABLE inventory_reservation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), warehouse_id uuid NOT NULL REFERENCES warehouse(id) ON DELETE RESTRICT,
  stock_item_id uuid NOT NULL REFERENCES stock_item(id) ON DELETE RESTRICT, reference_type text NOT NULL, reference_id uuid NOT NULL,
  quantity integer NOT NULL CHECK(quantity > 0), status text NOT NULL DEFAULT 'active' CHECK(status IN ('active','released','consumed','expired','cancelled')),
  idempotency_key uuid NOT NULL, expires_at timestamptz, released_at timestamptz, release_reason text,
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(warehouse_id, idempotency_key)
);
CREATE UNIQUE INDEX inventory_reservation_active_reference_uq ON inventory_reservation(reference_type, reference_id, stock_item_id) WHERE status = 'active';

CREATE TABLE bundle_assembly (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), warehouse_id uuid NOT NULL REFERENCES warehouse(id) ON DELETE RESTRICT,
  bundle_id uuid NOT NULL REFERENCES bundle(id) ON DELETE RESTRICT, output_stock_item_id uuid NOT NULL REFERENCES stock_item(id) ON DELETE RESTRICT,
  quantity integer NOT NULL CHECK(quantity > 0), status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','completed','cancelled')),
  idempotency_key uuid NOT NULL, assembled_at timestamptz, completed_by_subject text, created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(warehouse_id, idempotency_key)
);
CREATE TABLE bundle_assembly_item (
  bundle_assembly_id uuid NOT NULL REFERENCES bundle_assembly(id) ON DELETE RESTRICT,
  input_stock_item_id uuid NOT NULL REFERENCES stock_item(id) ON DELETE RESTRICT, quantity integer NOT NULL CHECK(quantity > 0),
  PRIMARY KEY(bundle_assembly_id, input_stock_item_id)
);

CREATE TABLE media_asset (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), object_key text NOT NULL UNIQUE, media_type text NOT NULL CHECK(media_type IN ('image','document','video_reference')),
  content_type text NOT NULL, file_name text, byte_size integer CHECK(byte_size IS NULL OR byte_size >= 0), width integer CHECK(width IS NULL OR width > 0),
  height integer CHECK(height IS NULL OR height > 0), duration_seconds integer CHECK(duration_seconds IS NULL OR duration_seconds >= 0),
  processing_status text NOT NULL DEFAULT 'uploaded' CHECK(processing_status IN ('uploaded','processing','ready','rejected','archived')),
  created_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz
);
CREATE TABLE product_media (product_id uuid NOT NULL REFERENCES product(id) ON DELETE RESTRICT, media_asset_id uuid NOT NULL REFERENCES media_asset(id) ON DELETE RESTRICT, sort_order integer NOT NULL DEFAULT 0, alt_text text, PRIMARY KEY(product_id, media_asset_id));
CREATE TABLE product_variant_media (product_variant_id uuid NOT NULL REFERENCES product_variant(id) ON DELETE RESTRICT, media_asset_id uuid NOT NULL REFERENCES media_asset(id) ON DELETE RESTRICT, sort_order integer NOT NULL DEFAULT 0, alt_text text, PRIMARY KEY(product_variant_id, media_asset_id));
CREATE TABLE vehicle_body_media (vehicle_body_id uuid NOT NULL REFERENCES vehicle_body(id) ON DELETE RESTRICT, media_asset_id uuid NOT NULL REFERENCES media_asset(id) ON DELETE RESTRICT, sort_order integer NOT NULL DEFAULT 0, alt_text text, PRIMARY KEY(vehicle_body_id, media_asset_id));
CREATE TABLE bundle_media (bundle_id uuid NOT NULL REFERENCES bundle(id) ON DELETE RESTRICT, media_asset_id uuid NOT NULL REFERENCES media_asset(id) ON DELETE RESTRICT, sort_order integer NOT NULL DEFAULT 0, alt_text text, PRIMARY KEY(bundle_id, media_asset_id));

CREATE TABLE shipping_profile (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_variant_id uuid REFERENCES product_variant(id) ON DELETE RESTRICT, bundle_id uuid REFERENCES bundle(id) ON DELETE RESTRICT,
  warehouse_id uuid REFERENCES warehouse(id) ON DELETE RESTRICT, fulfillment_form text NOT NULL CHECK(fulfillment_form IN ('individual_variant','assembled_bundle','prepacked_bundle')),
  status text NOT NULL DEFAULT 'estimated' CHECK(status IN ('estimated','verified','inactive','archived')), revision integer NOT NULL DEFAULT 1 CHECK(revision > 0),
  package_count integer NOT NULL CHECK(package_count BETWEEN 1 AND 50), bubble_wrap_meters_estimate integer CHECK(bubble_wrap_meters_estimate IS NULL OR bubble_wrap_meters_estimate >= 0),
  notes_for_warehouse text, effective_from timestamptz NOT NULL DEFAULT now(), effective_to timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz,
  CHECK((product_variant_id IS NOT NULL) <> (bundle_id IS NOT NULL)), CHECK(effective_to IS NULL OR effective_to > effective_from)
);
CREATE TABLE shipping_package (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipping_profile_id uuid NOT NULL REFERENCES shipping_profile(id) ON DELETE RESTRICT,
  place_number integer NOT NULL CHECK(place_number >= 1), gross_weight_grams integer NOT NULL CHECK(gross_weight_grams > 0),
  length_mm integer NOT NULL CHECK(length_mm > 0), width_mm integer NOT NULL CHECK(width_mm > 0), height_mm integer NOT NULL CHECK(height_mm > 0),
  volume_cubic_mm bigint GENERATED ALWAYS AS (length_mm::bigint * width_mm * height_mm) STORED,
  packaging_type text NOT NULL DEFAULT 'protective_wrap', requires_rigid_crate boolean NOT NULL DEFAULT false,
  is_oversized boolean NOT NULL DEFAULT false, is_stackable boolean NOT NULL DEFAULT false, notes_for_warehouse text,
  UNIQUE(shipping_profile_id, place_number)
);

-- Replace Sprint 11 opaque references with real canonical references. Existing invalid data stops this migration rather than being silently disconnected.
ALTER TABLE channel_listing ADD CONSTRAINT channel_listing_sellable_item_fk FOREIGN KEY(sellable_item_id) REFERENCES sellable_item(id) ON DELETE RESTRICT;
ALTER TABLE channel_listing_warehouse ADD CONSTRAINT channel_listing_warehouse_fk FOREIGN KEY(warehouse_id) REFERENCES warehouse(id) ON DELETE RESTRICT;
ALTER TABLE channel_listing_media ADD CONSTRAINT channel_listing_media_fk FOREIGN KEY(media_asset_id) REFERENCES media_asset(id) ON DELETE RESTRICT;
ALTER TABLE channel_price_rule ADD CONSTRAINT channel_price_rule_warehouse_fk FOREIGN KEY(warehouse_id) REFERENCES warehouse(id) ON DELETE RESTRICT;

-- Recovery before later migrations depend on these tables: remove only catalog tables in reverse dependency order, then remove the four added channel FK constraints.
