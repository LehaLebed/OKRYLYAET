-- Production execution foundation only.
-- No planning, orders, inventory, materials or shot-counter effects.

CREATE TABLE production_job (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  internal_number text NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  product_variant_id uuid NOT NULL
    REFERENCES product_variant(id) ON DELETE RESTRICT,
  mold_id uuid NOT NULL
    REFERENCES mold(id) ON DELETE RESTRICT,
  quantity integer NOT NULL,
  completed_quantity integer NOT NULL DEFAULT 0,
  rejected_quantity integer NOT NULL DEFAULT 0,
  started_at timestamptz,
  completed_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT production_job_internal_number_uq UNIQUE (internal_number),
  CONSTRAINT production_job_status_check CHECK (
    status IN ('draft','ready','in_progress','paused','completed','cancelled')
  ),
  CONSTRAINT production_job_quantity_positive CHECK (quantity > 0),
  CONSTRAINT production_job_completed_nonnegative CHECK (
    completed_quantity >= 0 AND completed_quantity <= quantity
  ),
  CONSTRAINT production_job_rejected_nonnegative CHECK (
    rejected_quantity >= 0 AND rejected_quantity <= quantity
  ),
  CONSTRAINT production_job_result_within_quantity CHECK (
    completed_quantity + rejected_quantity <= quantity
  ),
  CONSTRAINT production_job_completed_shape CHECK (
    (status = 'completed') = (completed_at IS NOT NULL)
  )
);

CREATE INDEX production_job_status_created_idx
  ON production_job(status, created_at DESC);

CREATE INDEX production_job_product_created_idx
  ON production_job(product_variant_id, created_at DESC);

CREATE FUNCTION validate_production_job_tool_eligibility()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM product_variant_mold link
    JOIN mold selected_mold ON selected_mold.id = link.mold_id
    WHERE link.product_variant_id = NEW.product_variant_id
      AND link.mold_id = NEW.mold_id
      AND link.active = true
      AND link.archived_at IS NULL
      AND selected_mold.archived_at IS NULL
      AND selected_mold.status NOT IN ('archived', 'repair')
      AND (
        selected_mold.next_service_at_shots IS NULL
        OR selected_mold.current_shots < selected_mold.next_service_at_shots
      )
  ) THEN
    RAISE EXCEPTION
      USING
        ERRCODE = '23514',
        CONSTRAINT = 'production_job_tool_eligible',
        MESSAGE = 'Production job requires the active serviceable tool for its product variant.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER production_job_tool_eligibility_trigger
BEFORE INSERT OR UPDATE OF product_variant_id, mold_id
ON production_job
FOR EACH ROW
EXECUTE FUNCTION validate_production_job_tool_eligibility();
