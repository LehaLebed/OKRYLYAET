-- Sprint 22: production commands may use only configured stage transitions.
CREATE TABLE production_stage_transition (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_stage_definition_id uuid NOT NULL REFERENCES production_stage_definition(id) ON DELETE RESTRICT,
  to_stage_definition_id uuid NOT NULL REFERENCES production_stage_definition(id) ON DELETE RESTRICT,
  command_code text NOT NULL UNIQUE,
  command_label text NOT NULL,
  requires_note boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  CHECK(from_stage_definition_id <> to_stage_definition_id),
  UNIQUE(from_stage_definition_id, to_stage_definition_id)
);
CREATE INDEX production_stage_transition_from_idx ON production_stage_transition(from_stage_definition_id, sort_order);
