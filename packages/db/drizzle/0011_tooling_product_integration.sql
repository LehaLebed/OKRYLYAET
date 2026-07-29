-- Tooling ↔ catalog compatibility and version activation only.
-- No production, orders, inventory or R&D behavior is introduced here.

ALTER TABLE mold
  ALTER COLUMN product_id DROP NOT NULL;

ALTER TABLE product_variant_mold
  ALTER COLUMN active SET DEFAULT false,
  ADD COLUMN activated_at timestamptz,
  ADD COLUMN inactivated_at timestamptz,
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();

WITH ranked_active_links AS (
  SELECT
    pvm.product_variant_id,
    pvm.mold_id,
    row_number() OVER (
      PARTITION BY pvm.product_variant_id
      ORDER BY
        CASE WHEN m.status IN ('archived', 'repair') THEN 1 ELSE 0 END,
        m.version DESC,
        pvm.created_at ASC,
        pvm.mold_id ASC
    ) AS active_rank,
    m.status
  FROM product_variant_mold pvm
  JOIN mold m ON m.id = pvm.mold_id
  WHERE pvm.active = true
    AND pvm.archived_at IS NULL
)
UPDATE product_variant_mold pvm
SET
  active = (
    ranked.active_rank = 1
    AND ranked.status NOT IN ('archived', 'repair')
  ),
  activated_at = CASE
    WHEN ranked.active_rank = 1
      AND ranked.status NOT IN ('archived', 'repair')
      THEN coalesce(pvm.activated_at, pvm.created_at)
    ELSE pvm.activated_at
  END,
  inactivated_at = CASE
    WHEN ranked.active_rank = 1
      AND ranked.status NOT IN ('archived', 'repair')
      THEN NULL
    ELSE coalesce(pvm.inactivated_at, now())
  END,
  updated_at = now()
FROM ranked_active_links ranked
WHERE ranked.product_variant_id = pvm.product_variant_id
  AND ranked.mold_id = pvm.mold_id;

UPDATE product_variant_mold
SET
  active = false,
  inactivated_at = coalesce(inactivated_at, archived_at, now()),
  updated_at = now()
WHERE active = true
  AND archived_at IS NOT NULL;

CREATE UNIQUE INDEX product_variant_mold_one_active_uq
  ON product_variant_mold(product_variant_id)
  WHERE active = true AND archived_at IS NULL;

ALTER TABLE product_variant_mold
  ADD CONSTRAINT product_variant_mold_active_shape_check CHECK (
    active = false
    OR (
      activated_at IS NOT NULL
      AND inactivated_at IS NULL
      AND archived_at IS NULL
    )
  );

ALTER TABLE mold_lifecycle_event
  DROP CONSTRAINT mold_lifecycle_event_type_check,
  DROP CONSTRAINT mold_lifecycle_event_shape_check,
  ADD COLUMN product_variant_id uuid,
  ADD COLUMN related_mold_id uuid,
  ADD CONSTRAINT mold_lifecycle_event_product_variant_fk
    FOREIGN KEY (product_variant_id) REFERENCES product_variant(id) ON DELETE RESTRICT,
  ADD CONSTRAINT mold_lifecycle_event_related_mold_fk
    FOREIGN KEY (related_mold_id) REFERENCES mold(id) ON DELETE RESTRICT,
  ADD CONSTRAINT mold_lifecycle_event_type_check CHECK (
    event_type IN (
      'created',
      'activated',
      'replaced',
      'archived',
      'scheduled_maintenance',
      'repair',
      'polishing',
      'cleaning',
      'diagnostics',
      'shot_increment'
    )
  ),
  ADD CONSTRAINT mold_lifecycle_event_shape_check CHECK (
    (event_type = 'shot_increment' AND shot_delta > 0)
    OR
    (
      event_type IN (
        'scheduled_maintenance',
        'repair',
        'polishing',
        'cleaning',
        'diagnostics'
      )
      AND shot_delta IS NULL
      AND length(btrim(performed_by)) > 0
    )
    OR
    (event_type IN ('created', 'archived') AND shot_delta IS NULL)
    OR
    (
      event_type = 'activated'
      AND shot_delta IS NULL
      AND product_variant_id IS NOT NULL
    )
    OR
    (
      event_type = 'replaced'
      AND shot_delta IS NULL
      AND product_variant_id IS NOT NULL
      AND related_mold_id IS NOT NULL
    )
  );

CREATE INDEX mold_lifecycle_event_product_variant_idx
  ON mold_lifecycle_event(product_variant_id, occurred_on DESC)
  WHERE product_variant_id IS NOT NULL;

INSERT INTO mold_lifecycle_event (
  mold_id,
  event_type,
  occurred_on,
  comment,
  shot_count_at_event,
  recorded_by_subject,
  idempotency_key,
  created_at
)
SELECT
  m.id,
  'created',
  (m.created_at AT TIME ZONE 'Asia/Vladivostok')::date,
  'Запись создания восстановлена при миграции Tooling.',
  m.current_shots,
  'migration:0011_tooling_product_integration',
  gen_random_uuid(),
  m.created_at
FROM mold m
WHERE NOT EXISTS (
  SELECT 1
  FROM mold_lifecycle_event event
  WHERE event.mold_id = m.id
    AND event.event_type = 'created'
);
