CREATE TABLE vehicle_body_detail (
  vehicle_body_id uuid PRIMARY KEY REFERENCES vehicle_body(id) ON DELETE RESTRICT,
  public_display_name text,
  series_label text,
  platform_code text,
  country_code text,
  drive_side text,
  door_count integer,
  seo_title text,
  seo_description text,
  seo_keywords text,
  open_graph_media_asset_id uuid REFERENCES media_asset(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT vehicle_body_detail_drive_side_chk CHECK (drive_side IS NULL OR drive_side IN ('left', 'right', 'both')),
  CONSTRAINT vehicle_body_detail_door_count_chk CHECK (door_count IS NULL OR door_count BETWEEN 2 AND 6)
);

CREATE TABLE vehicle_body_alias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_body_id uuid NOT NULL REFERENCES vehicle_body(id) ON DELETE RESTRICT,
  alias_type text NOT NULL,
  value text NOT NULL,
  market_code text,
  notes text,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  CONSTRAINT vehicle_body_alias_type_chk CHECK (alias_type IN ('platform', 'chassis_code', 'body_code', 'market_name'))
);
CREATE UNIQUE INDEX vehicle_body_alias_uq ON vehicle_body_alias(vehicle_body_id, alias_type, value);
CREATE INDEX vehicle_body_alias_body_idx ON vehicle_body_alias(vehicle_body_id, alias_type, sort_order);

CREATE TABLE vehicle_body_restyle_phase (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_body_id uuid NOT NULL REFERENCES vehicle_body(id) ON DELETE RESTRICT,
  code text NOT NULL,
  name text NOT NULL,
  production_year_from integer,
  production_year_to integer,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  CONSTRAINT vehicle_body_restyle_phase_year_range_chk CHECK ((production_year_from IS NULL OR production_year_from BETWEEN 1886 AND 2200) AND (production_year_to IS NULL OR production_year_to BETWEEN 1886 AND 2200)),
  CONSTRAINT vehicle_body_restyle_phase_year_order_chk CHECK (production_year_to IS NULL OR production_year_from IS NULL OR production_year_to >= production_year_from)
);
CREATE UNIQUE INDEX vehicle_body_restyle_phase_uq ON vehicle_body_restyle_phase(vehicle_body_id, code);

CREATE TABLE vehicle_body_compatibility (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_body_id uuid NOT NULL REFERENCES vehicle_body(id) ON DELETE RESTRICT,
  compatible_vehicle_body_id uuid NOT NULL REFERENCES vehicle_body(id) ON DELETE RESTRICT,
  notes text,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  CONSTRAINT vehicle_body_compatibility_not_self_chk CHECK (vehicle_body_id <> compatible_vehicle_body_id),
  CONSTRAINT vehicle_body_compatibility_canonical_order_chk CHECK (vehicle_body_id < compatible_vehicle_body_id)
);
CREATE UNIQUE INDEX vehicle_body_compatibility_pair_uq ON vehicle_body_compatibility(vehicle_body_id, compatible_vehicle_body_id);
CREATE INDEX vehicle_body_compatibility_lookup_idx ON vehicle_body_compatibility(vehicle_body_id, compatible_vehicle_body_id) WHERE active AND archived_at IS NULL;

CREATE TABLE vehicle_oem_reference (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_body_id uuid NOT NULL REFERENCES vehicle_body(id) ON DELETE RESTRICT,
  oem_number text NOT NULL,
  description text NOT NULL,
  brand text,
  market_code text,
  notes text,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz
);
CREATE UNIQUE INDEX vehicle_oem_reference_uq ON vehicle_oem_reference(vehicle_body_id, oem_number);
CREATE INDEX vehicle_oem_reference_body_idx ON vehicle_oem_reference(vehicle_body_id, active, sort_order);

ALTER TABLE vehicle_body_media ADD COLUMN media_role text NOT NULL DEFAULT 'reference';
ALTER TABLE vehicle_body_media ADD CONSTRAINT vehicle_body_media_role_chk CHECK (media_role IN ('front', 'rear', 'left', 'right', 'interior', 'engine', 'wheel', 'reference', 'marketing', 'hero'));
