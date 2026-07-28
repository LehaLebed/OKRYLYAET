-- Tooling foundation: extend the existing mold registry without adding
-- production, maintenance, repair, R&D or shot-event workflows.

ALTER TABLE mold RENAME COLUMN code TO internal_number;

ALTER TABLE mold
  ADD COLUMN status text NOT NULL DEFAULT 'draft',
  ADD COLUMN product_id uuid,
  ADD COLUMN version integer NOT NULL DEFAULT 1,
  ADD COLUMN storage_location text,
  ADD COLUMN manufacturer text,
  ADD COLUMN manufactured_at date,
  ADD COLUMN purchased_at date,
  ADD COLUMN purchase_price_minor integer,
  ADD COLUMN max_shots integer,
  ADD COLUMN current_shots integer NOT NULL DEFAULT 0,
  ADD COLUMN service_interval integer,
  ADD COLUMN next_service_at_shots integer,
  ADD COLUMN notes text;

DO $$
BEGIN
  IF EXISTS (
    SELECT pvm.mold_id
    FROM product_variant_mold pvm
    JOIN product_variant pv ON pv.id = pvm.product_variant_id
    GROUP BY pvm.mold_id
    HAVING count(DISTINCT pv.product_id) > 1
  ) THEN
    RAISE EXCEPTION 'A mold linked to variants from multiple products requires an explicit product choice.';
  END IF;
END $$;

UPDATE mold
SET
  archived_at = CASE
    WHEN archived_at IS NOT NULL OR active = false
      THEN coalesce(archived_at, updated_at, now())
    ELSE NULL
  END,
  status = CASE
    WHEN archived_at IS NOT NULL OR active = false THEN 'archived'
    ELSE 'production'
  END,
  max_shots = CASE
    WHEN internal_number IN ('LC100-FENDER-L-MOLD', 'LC100-FENDER-R-MOLD') THEN 2000
    ELSE max_shots
  END,
  product_id = related.product_id
FROM (
  SELECT pvm.mold_id, min(pv.product_id::text)::uuid AS product_id
  FROM product_variant_mold pvm
  JOIN product_variant pv ON pv.id = pvm.product_variant_id
  GROUP BY pvm.mold_id
) related
WHERE related.mold_id = mold.id;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM mold WHERE product_id IS NULL OR max_shots IS NULL) THEN
    RAISE EXCEPTION 'Every existing mold needs an explicit product and maximum resource before applying the tooling foundation.';
  END IF;
END $$;

ALTER TABLE mold
  ALTER COLUMN product_id SET NOT NULL,
  ALTER COLUMN max_shots SET NOT NULL,
  ADD CONSTRAINT mold_product_fk FOREIGN KEY (product_id) REFERENCES product(id) ON DELETE RESTRICT,
  DROP COLUMN active,
  ADD CONSTRAINT mold_status_check CHECK (status IN ('draft','production','maintenance','repair','retired','archived')),
  ADD CONSTRAINT mold_version_positive CHECK (version > 0),
  ADD CONSTRAINT mold_purchase_price_nonnegative CHECK (purchase_price_minor IS NULL OR purchase_price_minor >= 0),
  ADD CONSTRAINT mold_max_shots_positive CHECK (max_shots > 0),
  ADD CONSTRAINT mold_current_shots_nonnegative CHECK (current_shots >= 0),
  ADD CONSTRAINT mold_service_interval_positive CHECK (service_interval IS NULL OR service_interval > 0),
  ADD CONSTRAINT mold_next_service_nonnegative CHECK (next_service_at_shots IS NULL OR next_service_at_shots >= 0),
  ADD CONSTRAINT mold_archived_status_consistency CHECK ((status = 'archived') = (archived_at IS NOT NULL));

ALTER TABLE mold DROP CONSTRAINT mold_code_key;
CREATE UNIQUE INDEX mold_internal_number_uq ON mold(internal_number);
CREATE INDEX mold_status_updated_idx ON mold(status, updated_at DESC);
CREATE INDEX mold_product_idx ON mold(product_id);
