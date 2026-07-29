import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const migrationsDirectory = resolve(import.meta.dirname, '../drizzle');

function migration(name: string) {
  return readFileSync(resolve(migrationsDirectory, name), 'utf8');
}

function createTableBody(sql: string, tableName: string) {
  const expression = new RegExp(`CREATE TABLE ${tableName} \\(([\\s\\S]*?)\\n\\);`);
  return sql.match(expression)?.[1] ?? '';
}

describe('tracked SQL migrations', () => {
  it('indexes channel sync items by the timestamp that the table actually stores', () => {
    const sql = migration('0002_sales_channel_publishing.sql');
    const syncItemTable = createTableBody(sql, 'channel_sync_item');
    const index = sql.match(/CREATE INDEX channel_sync_item_listing_idx ON channel_sync_item \(([^)]+)\);/)?.[1];

    expect(syncItemTable).toMatch(/^  attempted_at timestamptz,/m);
    expect(syncItemTable).not.toMatch(/^  created_at /m);
    expect(index).toBe('channel_listing_id, attempted_at DESC');
  });
  it('registers the configuration-builder migration and uses generic scenario tables', () => {
    const journal = readFileSync(resolve(migrationsDirectory, 'meta/_journal.json'), 'utf8');
    const sql = migration('0005_configuration_builder_and_operations.sql');
    expect(journal).toContain('0005_configuration_builder_and_operations');
    expect(sql).toContain('CREATE TABLE product_configuration_scenario');
    expect(sql).toContain('CREATE TABLE product_configuration_group');
    expect(sql).toContain('CREATE TABLE production_operation');
    expect(sql).not.toContain('manual marking stage');
  });
  it('registers the additive public commercial-route migration', () => {
    const journal = readFileSync(resolve(migrationsDirectory, 'meta/_journal.json'), 'utf8');
    const sql = migration('0006_public_catalog_routes.sql');
    expect(journal).toContain('0006_public_catalog_routes');
    expect(sql).toContain('ALTER TABLE "sellable_item" ADD COLUMN "public_slug" text;');
    expect(sql).toContain('CREATE UNIQUE INDEX "sellable_item_public_slug_uq"');
  });
  it('registers additive Product Workspace content and media-role fields', () => {
    const journal = readFileSync(resolve(migrationsDirectory, 'meta/_journal.json'), 'utf8');
    const sql = migration('0007_product_workspace_content_and_media_roles.sql');
    expect(journal).toContain('0007_product_workspace_content_and_media_roles');
    expect(sql).toContain('ADD COLUMN "seo_title" text');
    expect(sql).toContain('ADD COLUMN "media_role" text NOT NULL');
  });
  it('adds vehicle enrichment without changing the canonical public taxonomy tables', () => {
    const journal = readFileSync(resolve(migrationsDirectory, 'meta/_journal.json'), 'utf8');
    const sql = migration('0008_vehicle_details_and_compatibility.sql');
    expect(journal).toContain('0008_vehicle_details_and_compatibility');
    expect(sql).toContain('CREATE TABLE vehicle_body_detail');
    expect(sql).toContain('CREATE TABLE vehicle_body_compatibility');
    expect(sql).toContain('ALTER TABLE vehicle_body_media ADD COLUMN media_role');
    expect(sql).not.toMatch(/ALTER TABLE (manufacturer|vehicle_model|vehicle_body) RENAME/i);
    expect(sql).not.toMatch(/DROP TABLE (manufacturer|vehicle_model|vehicle_body)/i);
  });
  it('extends the existing mold registry as tooling without adding workflow tables', () => {
    const journal = readFileSync(resolve(migrationsDirectory, 'meta/_journal.json'), 'utf8');
    const sql = migration('0009_tooling_foundation.sql');
    expect(journal).toContain('0009_tooling_foundation');
    expect(sql).toContain('ALTER TABLE mold RENAME COLUMN code TO internal_number');
    expect(sql).toContain("status IN ('draft','production','maintenance','repair','retired','archived')");
    expect(sql).toContain('ADD COLUMN current_shots integer NOT NULL DEFAULT 0');
    expect(sql).toContain('A mold linked to variants from multiple products requires an explicit product choice.');
    expect(sql).toContain('ALTER COLUMN max_shots SET NOT NULL');
    expect(sql).not.toMatch(/CREATE TABLE (maintenance|repair|production|r_and_d)/i);
    expect(sql).not.toMatch(/CREATE TABLE .*shot/i);
  });
  it('adds immutable Tooling maintenance and shot history without other domains', () => {
    const journal = readFileSync(resolve(migrationsDirectory, 'meta/_journal.json'), 'utf8');
    const sql = migration('0010_tooling_maintenance.sql');
    expect(journal).toContain('0010_tooling_maintenance');
    expect(sql).toContain('CREATE TABLE mold_lifecycle_event');
    expect(sql).toContain("'scheduled_maintenance'");
    expect(sql).toContain("'shot_increment'");
    expect(sql).toContain('shot_count_at_event integer NOT NULL');
    expect(sql).toContain('idempotency_key uuid NOT NULL');
    expect(sql).not.toMatch(/CREATE TABLE (production|inventory|warehouse|r_and_d)/i);
    expect(sql).not.toMatch(/DELETE FROM mold/i);
  });
  it('adds variant-level Tooling compatibility with one active version and lifecycle audit', () => {
    const journal = readFileSync(resolve(migrationsDirectory, 'meta/_journal.json'), 'utf8');
    const sql = migration('0011_tooling_product_integration.sql');
    expect(journal).toContain('0011_tooling_product_integration');
    expect(sql).toContain('CREATE UNIQUE INDEX product_variant_mold_one_active_uq');
    expect(sql).toContain('WHERE active = true AND archived_at IS NULL');
    expect(sql).toContain("event_type IN (");
    expect(sql).toContain("'activated'");
    expect(sql).toContain("'replaced'");
    expect(sql).toContain("'archived'");
    expect(sql).toContain("event_type = 'created'");
    expect(sql).not.toMatch(/CREATE TABLE (production|order|inventory|warehouse|r_and_d)/i);
    expect(sql).not.toMatch(/DELETE FROM (mold|product_variant_mold)/i);
  });
  it('adds Production execution without planning, stock or Tooling counter effects', () => {
    const journal = readFileSync(resolve(migrationsDirectory, 'meta/_journal.json'), 'utf8');
    const sql = migration('0012_production_foundation.sql');
    expect(journal).toContain('0012_production_foundation');
    expect(sql).toContain('CREATE TABLE production_job');
    expect(sql).toContain('production_job_tool_eligible');
    expect(sql).toContain("status IN ('draft','ready','in_progress','paused','completed','cancelled')");
    expect(sql).not.toMatch(/CREATE TABLE (production_order|inventory|warehouse|material)/i);
    expect(sql).not.toMatch(/UPDATE mold SET current_shots/i);
  });
});
