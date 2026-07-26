-- Sales channels receive projections of canonical catalog data. They never own products, prices, stock, media, or credentials.
-- sellable_item_id, warehouse_id, and media_asset_id are opaque UUID references until those owning tables are migrated.

CREATE TABLE sales_channel (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text NOT NULL,
  adapter_key text NOT NULL UNIQUE,
  capabilities jsonb NOT NULL DEFAULT '{}'::jsonb,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz
);

CREATE TABLE sales_channel_account (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_channel_id uuid NOT NULL REFERENCES sales_channel(id) ON DELETE RESTRICT,
  name text NOT NULL,
  external_account_id text,
  status text NOT NULL DEFAULT 'disconnected' CHECK (status IN ('disconnected', 'connected', 'disabled', 'error')),
  capabilities jsonb NOT NULL DEFAULT '{}'::jsonb,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  UNIQUE (sales_channel_id, external_account_id)
);

CREATE TABLE channel_credential_reference (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_channel_account_id uuid NOT NULL REFERENCES sales_channel_account(id) ON DELETE RESTRICT,
  credential_type text NOT NULL CHECK (credential_type IN ('api_token', 'oauth_client', 'webhook_secret', 'file_transfer')),
  secret_provider text NOT NULL,
  secret_reference text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled', 'rotated')),
  created_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  UNIQUE (sales_channel_account_id, credential_type, secret_reference)
);

CREATE TABLE channel_category (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_channel_id uuid NOT NULL REFERENCES sales_channel(id) ON DELETE RESTRICT,
  external_category_id text NOT NULL,
  name text NOT NULL,
  path jsonb NOT NULL DEFAULT '[]'::jsonb,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  UNIQUE (sales_channel_id, external_category_id),
  UNIQUE (id, sales_channel_id)
);

CREATE TABLE channel_category_mapping (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_channel_id uuid NOT NULL REFERENCES sales_channel(id) ON DELETE RESTRICT,
  internal_category_code text NOT NULL,
  channel_category_id uuid NOT NULL,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  UNIQUE (sales_channel_id, internal_category_code),
  FOREIGN KEY (channel_category_id, sales_channel_id) REFERENCES channel_category(id, sales_channel_id) ON DELETE RESTRICT
);

CREATE TABLE channel_listing (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_channel_account_id uuid NOT NULL REFERENCES sales_channel_account(id) ON DELETE RESTRICT,
  sellable_item_id uuid NOT NULL,
  channel_category_mapping_id uuid REFERENCES channel_category_mapping(id) ON DELETE RESTRICT,
  publish_enabled boolean NOT NULL DEFAULT false,
  external_listing_id text,
  publication_status text NOT NULL DEFAULT 'draft' CHECK (publication_status IN ('draft', 'ready', 'validation_failed', 'queued', 'published', 'paused', 'error', 'archived')),
  last_successful_sync_at timestamptz,
  last_error_summary text,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  UNIQUE (sales_channel_account_id, sellable_item_id),
  UNIQUE (sales_channel_account_id, external_listing_id)
);

CREATE TABLE channel_listing_override (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_listing_id uuid NOT NULL UNIQUE REFERENCES channel_listing(id) ON DELETE RESTRICT,
  title text,
  description text,
  condition text NOT NULL DEFAULT 'new' CHECK (condition = 'new'),
  availability_policy text NOT NULL DEFAULT 'in_stock_boolean' CHECK (availability_policy IN ('exact_quantity', 'in_stock_boolean', 'made_to_order', 'hide_when_out_of_stock')),
  safety_stock integer NOT NULL DEFAULT 0 CHECK (safety_stock >= 0),
  lead_time_text text,
  updated_by_subject text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE channel_listing_warehouse (
  channel_listing_id uuid NOT NULL REFERENCES channel_listing(id) ON DELETE RESTRICT,
  warehouse_id uuid NOT NULL,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (channel_listing_id, warehouse_id)
);

CREATE TABLE channel_listing_media (
  channel_listing_id uuid NOT NULL REFERENCES channel_listing(id) ON DELETE RESTRICT,
  media_asset_id uuid NOT NULL,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (channel_listing_id, media_asset_id)
);

CREATE TABLE channel_price_rule (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_listing_id uuid NOT NULL UNIQUE REFERENCES channel_listing(id) ON DELETE RESTRICT,
  price_source text NOT NULL CHECK (price_source IN ('canonical_price', 'warehouse_price')),
  warehouse_id uuid,
  adjustment_type text NOT NULL DEFAULT 'none' CHECK (adjustment_type IN ('none', 'fixed_price', 'fixed_markup', 'percentage_markup')),
  fixed_amount_minor integer,
  percentage_markup_basis_points integer,
  rounding_rule text NOT NULL DEFAULT 'none' CHECK (rounding_rule IN ('none', 'nearest_1_rub', 'nearest_10_rub', 'nearest_100_rub', 'up_to_10_rub')),
  active boolean NOT NULL DEFAULT true,
  approved_by_subject text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((price_source = 'canonical_price' AND warehouse_id IS NULL) OR (price_source = 'warehouse_price' AND warehouse_id IS NOT NULL)),
  CHECK ((adjustment_type IN ('fixed_price', 'fixed_markup') AND fixed_amount_minor IS NOT NULL) OR (adjustment_type NOT IN ('fixed_price', 'fixed_markup') AND fixed_amount_minor IS NULL)),
  CHECK ((adjustment_type = 'percentage_markup' AND percentage_markup_basis_points IS NOT NULL) OR (adjustment_type <> 'percentage_markup' AND percentage_markup_basis_points IS NULL)),
  CHECK (fixed_amount_minor IS NULL OR fixed_amount_minor >= 0),
  CHECK (percentage_markup_basis_points IS NULL OR percentage_markup_basis_points >= -10000)
);

CREATE TABLE channel_export_profile (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_channel_account_id uuid NOT NULL REFERENCES sales_channel_account(id) ON DELETE RESTRICT,
  code text NOT NULL,
  format text NOT NULL CHECK (format IN ('csv', 'xml', 'xlsx', 'yml', 'json')),
  delivery_method text NOT NULL CHECK (delivery_method IN ('download', 'hosted_feed', 'direct_api')),
  feed_public_id uuid DEFAULT gen_random_uuid(),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'disabled')),
  configuration jsonb NOT NULL DEFAULT '{}'::jsonb,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  UNIQUE (sales_channel_account_id, code),
  UNIQUE (feed_public_id),
  CHECK ((delivery_method = 'hosted_feed' AND feed_public_id IS NOT NULL) OR delivery_method <> 'hosted_feed')
);

CREATE TABLE channel_export_job (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_export_profile_id uuid NOT NULL REFERENCES channel_export_profile(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'succeeded', 'failed', 'cancelled')),
  dry_run boolean NOT NULL DEFAULT false,
  idempotency_key uuid NOT NULL,
  outgoing_snapshot jsonb NOT NULL,
  output_reference text,
  started_at timestamptz,
  completed_at timestamptz,
  requested_by_subject text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (channel_export_profile_id, idempotency_key),
  CHECK (completed_at IS NULL OR started_at IS NULL OR completed_at >= started_at)
);

CREATE TABLE channel_sync_job (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_channel_account_id uuid NOT NULL REFERENCES sales_channel_account(id) ON DELETE RESTRICT,
  operation text NOT NULL CHECK (operation IN ('publish', 'update', 'deactivate', 'status_refresh')),
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'succeeded', 'partial_failure', 'failed', 'cancelled')),
  dry_run boolean NOT NULL DEFAULT false,
  idempotency_key uuid NOT NULL,
  started_at timestamptz,
  completed_at timestamptz,
  requested_by_subject text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (sales_channel_account_id, idempotency_key),
  CHECK (completed_at IS NULL OR started_at IS NULL OR completed_at >= started_at)
);

CREATE TABLE channel_sync_item (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_sync_job_id uuid NOT NULL REFERENCES channel_sync_job(id) ON DELETE RESTRICT,
  channel_listing_id uuid NOT NULL REFERENCES channel_listing(id) ON DELETE RESTRICT,
  action text NOT NULL CHECK (action IN ('publish', 'update', 'deactivate', 'status_refresh')),
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'succeeded', 'failed', 'skipped')),
  idempotency_key uuid NOT NULL,
  external_listing_id_snapshot text,
  outgoing_snapshot jsonb NOT NULL,
  result_snapshot jsonb,
  attempted_at timestamptz,
  completed_at timestamptz,
  UNIQUE (channel_sync_job_id, idempotency_key),
  CHECK (completed_at IS NULL OR attempted_at IS NULL OR completed_at >= attempted_at)
);

CREATE TABLE channel_error (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_channel_account_id uuid NOT NULL REFERENCES sales_channel_account(id) ON DELETE RESTRICT,
  channel_listing_id uuid REFERENCES channel_listing(id) ON DELETE RESTRICT,
  channel_export_job_id uuid REFERENCES channel_export_job(id) ON DELETE RESTRICT,
  channel_sync_item_id uuid REFERENCES channel_sync_item(id) ON DELETE RESTRICT,
  code text NOT NULL,
  message text NOT NULL,
  diagnostic_snapshot_redacted jsonb,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolved_by_subject text,
  CHECK (resolved_at IS NULL OR resolved_at >= occurred_at)
);

CREATE INDEX sales_channel_account_status_idx ON sales_channel_account (sales_channel_id, status);
CREATE INDEX channel_listing_publication_status_idx ON channel_listing (sales_channel_account_id, publication_status) WHERE archived_at IS NULL;
CREATE INDEX channel_export_job_status_idx ON channel_export_job (channel_export_profile_id, status, created_at DESC);
CREATE INDEX channel_sync_job_status_idx ON channel_sync_job (sales_channel_account_id, status, created_at DESC);
CREATE INDEX channel_sync_item_listing_idx ON channel_sync_item (channel_listing_id, attempted_at DESC);
CREATE INDEX channel_error_open_idx ON channel_error (sales_channel_account_id, occurred_at DESC) WHERE resolved_at IS NULL;

-- Recovery before dependent migrations exist: drop only tables in reverse dependency order,
-- retaining sales_channel/sales_channel_account only if their history has not been used.
