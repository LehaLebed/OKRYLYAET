-- Sprint 21: first MES foundation. A pair is a group of independent physical jobs.
CREATE TABLE production_stage_definition (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  title text NOT NULL,
  sort_order integer NOT NULL UNIQUE,
  active boolean NOT NULL DEFAULT true,
  terminal boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz
);

CREATE TABLE production_group (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  title text NOT NULL,
  group_type text NOT NULL DEFAULT 'commercial_pair'
    CHECK(group_type IN ('commercial_pair','stock_replenishment','other')),
  commercial_context_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  planned_completion_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE production_job (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  production_group_id uuid REFERENCES production_group(id) ON DELETE RESTRICT,
  product_variant_id uuid NOT NULL REFERENCES product_variant(id) ON DELETE RESTRICT,
  vehicle_body_id uuid REFERENCES vehicle_body(id) ON DELETE RESTRICT,
  current_stage_definition_id uuid NOT NULL REFERENCES production_stage_definition(id) ON DELETE RESTRICT,
  configuration_snapshot jsonb NOT NULL,
  priority text NOT NULL DEFAULT 'normal' CHECK(priority IN ('low','normal','high','urgent')),
  warehouse_status text NOT NULL DEFAULT 'not_received' CHECK(warehouse_status IN ('not_received','received')),
  assigned_worker_subject text,
  planned_completion_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX production_job_stage_idx ON production_job(current_stage_definition_id, planned_completion_at);
CREATE INDEX production_job_group_idx ON production_job(production_group_id);

CREATE TABLE production_job_operation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  production_job_id uuid NOT NULL REFERENCES production_job(id) ON DELETE RESTRICT,
  production_operation_id uuid REFERENCES production_operation(id) ON DELETE RESTRICT,
  sequence integer NOT NULL,
  title_snapshot text NOT NULL,
  instruction_snapshot text,
  stage_code_snapshot text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','in_progress','completed','blocked','skipped')),
  irreversible_on_completion boolean NOT NULL DEFAULT false,
  started_at timestamptz,
  completed_at timestamptz,
  worker_subject text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(production_job_id, sequence)
);
CREATE INDEX production_job_operation_status_idx ON production_job_operation(production_job_id, status);

CREATE TABLE production_job_event (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  production_job_id uuid NOT NULL REFERENCES production_job(id) ON DELETE RESTRICT,
  event_type text NOT NULL CHECK(event_type IN ('created','scheduled','stage_changed','completed')),
  previous_stage_definition_id uuid REFERENCES production_stage_definition(id) ON DELETE RESTRICT,
  next_stage_definition_id uuid REFERENCES production_stage_definition(id) ON DELETE RESTRICT,
  actor_subject text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX production_job_event_timeline_idx ON production_job_event(production_job_id, occurred_at DESC);

CREATE TABLE production_job_quality_inspection (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  production_job_id uuid NOT NULL REFERENCES production_job(id) ON DELETE RESTRICT,
  result text NOT NULL DEFAULT 'pending' CHECK(result IN ('pending','approved','rework_required','rejected')),
  inspector_subject text,
  inspected_at timestamptz,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX production_job_quality_inspection_idx ON production_job_quality_inspection(production_job_id, created_at DESC);
