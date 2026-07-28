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
  it('adds independent production jobs and groups without changing catalog or inventory tables', () => {
    const journal = readFileSync(resolve(migrationsDirectory, 'meta/_journal.json'), 'utf8');
    const sql = migration('0009_production_jobs.sql');
    expect(journal).toContain('0009_production_jobs');
    expect(sql).toContain('CREATE TABLE production_group');
    expect(sql).toContain('CREATE TABLE production_job');
    expect(sql).toContain('CREATE TABLE production_job_operation');
    expect(sql).toContain('CREATE TABLE production_job_event');
    expect(sql).toContain('CREATE TABLE production_job_quality_inspection');
    expect(sql).toContain('production_group_id uuid REFERENCES production_group(id) ON DELETE RESTRICT');
    expect(sql).not.toMatch(/DROP TABLE|ALTER TABLE (product|product_variant|inventory_|warehouse)/i);
  });
  it('adds Configuration Studio as additive group membership and price-effect history', () => {
    const journal = readFileSync(resolve(migrationsDirectory, 'meta/_journal.json'), 'utf8');
    const sql = migration('0011_configuration_studio.sql');
    expect(journal).toContain('0011_configuration_studio');
    expect(sql).toContain('CREATE TABLE "product_configuration_group_option"');
    expect(sql).toContain('CREATE TABLE "product_option_price_effect_revision"');
    expect(sql).toContain('INSERT INTO "product_configuration_group_option"');
    expect(sql).not.toMatch(/DROP TABLE|ALTER TABLE "product_configuration_group" RENAME/i);
  });
  it('adds the customer and internal-order foundation without replacing inventory or production', () => {
    const journal = readFileSync(resolve(migrationsDirectory, 'meta/_journal.json'), 'utf8');
    const sql = migration('0012_customer_workspace_and_orders_foundation.sql');
    expect(journal).toContain('0012_customer_workspace_and_orders_foundation');
    expect(sql).toContain('CREATE TABLE "customer"');
    expect(sql).toContain('CREATE TABLE "customer_inquiry"');
    expect(sql).toContain('CREATE TABLE "customer_order"');
    expect(sql).toContain('CREATE TABLE "customer_order_item"');
    expect(sql).toContain('CREATE TABLE "customer_timeline_event"');
    expect(sql).toContain('REFERENCES "inventory_reservation"("id") ON DELETE RESTRICT');
    expect(sql).toContain('REFERENCES "production_group"("id") ON DELETE RESTRICT');
    expect(sql).not.toMatch(/DROP TABLE|ALTER TABLE "(inventory_|production_job|production_group)"/i);
  });
  it('adds the operational order workspace without replacing canonical aggregates', () => {
    const journal = readFileSync(resolve(migrationsDirectory, 'meta/_journal.json'), 'utf8');
    const sql = migration('0013_order_workspace.sql');
    expect(journal).toContain('0013_order_workspace');
    expect(sql).toContain('ADD COLUMN "priority"');
    expect(sql).toContain('ADD COLUMN "base_price_minor"');
    expect(sql).not.toMatch(/DROP TABLE|RENAME COLUMN/i);
  });
});
