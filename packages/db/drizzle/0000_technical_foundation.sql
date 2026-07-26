-- Technical foundation tables are deliberately separate from business-domain tables.
-- This migration is additive and uses pgcrypto only for UUID defaults in later migrations.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS app_user (
  id uuid PRIMARY KEY,
  auth_subject text NOT NULL UNIQUE,
  email text,
  created_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_event (
  id uuid PRIMARY KEY,
  actor_subject text,
  action text NOT NULL,
  payload jsonb NOT NULL,
  occurred_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS system_setting (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL
);
