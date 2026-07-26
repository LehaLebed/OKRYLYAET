-- Additive vehicle taxonomy. Existing technical foundation tables are untouched.
-- pgcrypto is already enabled by 0000_technical_foundation.sql for gen_random_uuid().
CREATE TABLE manufacturer (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz
);

CREATE TABLE vehicle_model (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  manufacturer_id uuid NOT NULL REFERENCES manufacturer(id) ON DELETE RESTRICT,
  name text NOT NULL,
  slug text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  UNIQUE (manufacturer_id, slug)
);

CREATE TABLE vehicle_body (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_model_id uuid NOT NULL REFERENCES vehicle_model(id) ON DELETE RESTRICT,
  code text NOT NULL,
  slug text NOT NULL,
  display_name text,
  production_year_from integer,
  production_year_to integer,
  description text,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  UNIQUE (vehicle_model_id, slug),
  CHECK (production_year_from IS NULL OR production_year_from BETWEEN 1886 AND 2200),
  CHECK (production_year_to IS NULL OR production_year_to BETWEEN 1886 AND 2200),
  CHECK (production_year_to IS NULL OR production_year_from IS NULL OR production_year_to >= production_year_from)
);

CREATE TABLE fitment_attribute_definition (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz
);

CREATE TABLE fitment_attribute_value (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  definition_id uuid NOT NULL REFERENCES fitment_attribute_definition(id) ON DELETE RESTRICT,
  code text NOT NULL,
  name text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  UNIQUE (definition_id, code)
);

CREATE TABLE vehicle_body_attribute (
  vehicle_body_id uuid NOT NULL REFERENCES vehicle_body(id) ON DELETE RESTRICT,
  attribute_value_id uuid NOT NULL REFERENCES fitment_attribute_value(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (vehicle_body_id, attribute_value_id)
);

CREATE INDEX vehicle_model_manufacturer_id_idx ON vehicle_model (manufacturer_id);
CREATE INDEX vehicle_body_vehicle_model_id_idx ON vehicle_body (vehicle_model_id);
CREATE INDEX vehicle_body_active_sort_order_idx ON vehicle_body (active, sort_order);
CREATE INDEX fitment_attribute_value_definition_id_idx ON fitment_attribute_value (definition_id);
CREATE INDEX vehicle_body_attribute_value_id_idx ON vehicle_body_attribute (attribute_value_id);

-- Recovery before later migrations depend on the taxonomy:
-- DROP TABLE vehicle_body_attribute, fitment_attribute_value, fitment_attribute_definition,
--            vehicle_body, vehicle_model, manufacturer;
