-- Tooling maintenance lifecycle only. No production, stock, automatic
-- write-off or R&D workflow is introduced by this migration.

CREATE TABLE mold_lifecycle_event (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mold_id uuid NOT NULL REFERENCES mold(id) ON DELETE RESTRICT,
  event_type text NOT NULL,
  occurred_on date NOT NULL,
  performed_by text,
  comment text,
  shot_count_at_event integer NOT NULL,
  shot_delta integer,
  recorded_by_subject text NOT NULL,
  idempotency_key uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT mold_lifecycle_event_type_check CHECK (
    event_type IN (
      'scheduled_maintenance',
      'repair',
      'polishing',
      'cleaning',
      'diagnostics',
      'shot_increment'
    )
  ),
  CONSTRAINT mold_lifecycle_event_shot_count_nonnegative CHECK (
    shot_count_at_event >= 0
  ),
  CONSTRAINT mold_lifecycle_event_shape_check CHECK (
    (event_type = 'shot_increment' AND shot_delta > 0)
    OR
    (
      event_type <> 'shot_increment'
      AND shot_delta IS NULL
      AND length(btrim(performed_by)) > 0
    )
  )
);

CREATE UNIQUE INDEX mold_lifecycle_event_idempotency_uq
  ON mold_lifecycle_event(mold_id, idempotency_key);

CREATE INDEX mold_lifecycle_event_timeline_idx
  ON mold_lifecycle_event(mold_id, occurred_on DESC, created_at DESC);
