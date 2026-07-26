-- Sprint 24: a physical inventory item is the passport of one tangible part.
-- This is additive. Existing aggregate inventory movements and balances remain intact.
CREATE SEQUENCE physical_inventory_number_seq START WITH 1;

CREATE TABLE warehouse_storage_location (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_id uuid NOT NULL REFERENCES warehouse(id) ON DELETE RESTRICT,
  code text NOT NULL,
  name text NOT NULL,
  location_type text NOT NULL DEFAULT 'storage',
  active boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  UNIQUE(warehouse_id, code)
);

CREATE TABLE physical_inventory_item (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_number text NOT NULL DEFAULT concat('OKR-', lpad(nextval('physical_inventory_number_seq')::text, 6, '0')),
  product_variant_id uuid NOT NULL REFERENCES product_variant(id) ON DELETE RESTRICT,
  production_job_id uuid REFERENCES production_job(id) ON DELETE RESTRICT,
  production_group_id uuid REFERENCES production_group(id) ON DELETE RESTRICT,
  manufactured_configuration_snapshot jsonb NOT NULL,
  preparation_state text NOT NULL DEFAULT 'unprepared',
  qc_status text NOT NULL DEFAULT 'approved',
  inventory_status text NOT NULL DEFAULT 'available',
  warehouse_id uuid NOT NULL REFERENCES warehouse(id) ON DELETE RESTRICT,
  storage_location_id uuid REFERENCES warehouse_storage_location(id) ON DELETE RESTRICT,
  received_at timestamptz NOT NULL DEFAULT now(),
  manufactured_at timestamptz,
  weight_grams integer,
  notes text,
  qr_payload text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  CHECK(preparation_state IN ('unprepared', 'partially_prepared', 'prepared_configured')),
  CHECK(qc_status IN ('approved', 'quarantined', 'rejected')),
  CHECK(inventory_status IN ('in_production', 'awaiting_qc', 'available', 'reserved', 'picking', 'packaged', 'shipped', 'quarantined', 'defective', 'written_off', 'archived')),
  CHECK(weight_grams IS NULL OR weight_grams > 0)
);
CREATE UNIQUE INDEX physical_inventory_item_number_uq ON physical_inventory_item(inventory_number);
CREATE UNIQUE INDEX physical_inventory_item_production_job_uq ON physical_inventory_item(production_job_id) WHERE production_job_id IS NOT NULL;
CREATE INDEX physical_inventory_item_lookup_idx ON physical_inventory_item(warehouse_id, inventory_status, preparation_state);
CREATE INDEX physical_inventory_item_variant_idx ON physical_inventory_item(product_variant_id, inventory_status);

CREATE TABLE physical_inventory_movement (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  physical_inventory_item_id uuid NOT NULL REFERENCES physical_inventory_item(id) ON DELETE RESTRICT,
  movement_type text NOT NULL,
  from_warehouse_id uuid REFERENCES warehouse(id) ON DELETE RESTRICT,
  to_warehouse_id uuid REFERENCES warehouse(id) ON DELETE RESTRICT,
  from_storage_location_id uuid REFERENCES warehouse_storage_location(id) ON DELETE RESTRICT,
  to_storage_location_id uuid REFERENCES warehouse_storage_location(id) ON DELETE RESTRICT,
  actor_subject text,
  reason text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX physical_inventory_movement_timeline_idx ON physical_inventory_movement(physical_inventory_item_id, occurred_at DESC);

CREATE TABLE physical_inventory_reservation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  physical_inventory_item_id uuid NOT NULL REFERENCES physical_inventory_item(id) ON DELETE RESTRICT,
  reference_type text NOT NULL,
  reference_id uuid,
  context_note text,
  status text NOT NULL DEFAULT 'active',
  reserved_at timestamptz NOT NULL DEFAULT now(),
  reserved_by_subject text,
  expires_at timestamptz,
  released_at timestamptz,
  released_by_subject text,
  release_reason text,
  CHECK(status IN ('active', 'released', 'expired', 'fulfilled'))
);
CREATE UNIQUE INDEX physical_inventory_reservation_active_uq ON physical_inventory_reservation(physical_inventory_item_id) WHERE status = 'active';
CREATE INDEX physical_inventory_reservation_item_idx ON physical_inventory_reservation(physical_inventory_item_id, status);

CREATE TABLE physical_inventory_item_media (
  physical_inventory_item_id uuid NOT NULL REFERENCES physical_inventory_item(id) ON DELETE RESTRICT,
  media_asset_id uuid NOT NULL REFERENCES media_asset(id) ON DELETE RESTRICT,
  media_role text NOT NULL DEFAULT 'reference',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(physical_inventory_item_id, media_asset_id)
);
