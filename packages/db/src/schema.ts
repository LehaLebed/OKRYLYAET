import { bigint, boolean, check, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const appUser = pgTable('app_user', {
  id: uuid('id').primaryKey(),
  authSubject: text('auth_subject').notNull().unique(),
  email: text('email'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
});

export const auditEvent = pgTable('audit_event', {
  id: uuid('id').primaryKey(),
  actorSubject: text('actor_subject'),
  action: text('action').notNull(),
  payload: jsonb('payload').notNull(),
  occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
});

export const systemSetting = pgTable('system_setting', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
});

const lifecycle = {
  active: boolean('active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
};

export const manufacturer = pgTable('manufacturer', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  slug: text('slug').notNull(),
  ...lifecycle,
}, (table) => [uniqueIndex('manufacturer_slug_uq').on(table.slug)]);

export const vehicleModel = pgTable('vehicle_model', {
  id: uuid('id').primaryKey().defaultRandom(),
  manufacturerId: uuid('manufacturer_id').notNull().references(() => manufacturer.id, { onDelete: 'restrict' }),
  name: text('name').notNull(),
  slug: text('slug').notNull(),
  ...lifecycle,
}, (table) => [uniqueIndex('vehicle_model_parent_slug_uq').on(table.manufacturerId, table.slug)]);

export const vehicleBody = pgTable('vehicle_body', {
  id: uuid('id').primaryKey().defaultRandom(),
  vehicleModelId: uuid('vehicle_model_id').notNull().references(() => vehicleModel.id, { onDelete: 'restrict' }),
  code: text('code').notNull(),
  slug: text('slug').notNull(),
  displayName: text('display_name'),
  productionYearFrom: integer('production_year_from'),
  productionYearTo: integer('production_year_to'),
  description: text('description'),
  ...lifecycle,
}, (table) => [
  uniqueIndex('vehicle_body_parent_slug_uq').on(table.vehicleModelId, table.slug),
  check('vehicle_body_year_from_range', sql`${table.productionYearFrom} IS NULL OR ${table.productionYearFrom} BETWEEN 1886 AND 2200`),
  check('vehicle_body_year_to_range', sql`${table.productionYearTo} IS NULL OR ${table.productionYearTo} BETWEEN 1886 AND 2200`),
  check('vehicle_body_year_order', sql`${table.productionYearTo} IS NULL OR ${table.productionYearFrom} IS NULL OR ${table.productionYearTo} >= ${table.productionYearFrom}`),
]);

export const fitmentAttributeDefinition = pgTable('fitment_attribute_definition', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  ...lifecycle,
}, (table) => [uniqueIndex('fitment_attribute_definition_code_uq').on(table.code)]);

export const fitmentAttributeValue = pgTable('fitment_attribute_value', {
  id: uuid('id').primaryKey().defaultRandom(),
  definitionId: uuid('definition_id').notNull().references(() => fitmentAttributeDefinition.id, { onDelete: 'restrict' }),
  code: text('code').notNull(),
  name: text('name').notNull(),
  ...lifecycle,
}, (table) => [uniqueIndex('fitment_attribute_value_definition_code_uq').on(table.definitionId, table.code)]);

export const vehicleBodyAttribute = pgTable('vehicle_body_attribute', {
  vehicleBodyId: uuid('vehicle_body_id').notNull().references(() => vehicleBody.id, { onDelete: 'restrict' }),
  attributeValueId: uuid('attribute_value_id').notNull().references(() => fitmentAttributeValue.id, { onDelete: 'restrict' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex('vehicle_body_attribute_uq').on(table.vehicleBodyId, table.attributeValueId)]);

/**
 * Sales-channel tables deliberately retain catalog, warehouse, and media IDs as
 * opaque references until the owning module's physical tables are introduced.
 * They never store a shadow product, stock, price, or media record.
 */
export const salesChannel = pgTable('sales_channel', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  adapterKey: text('adapter_key').notNull(),
  capabilities: jsonb('capabilities').notNull().default({}),
  ...lifecycle,
}, (table) => [uniqueIndex('sales_channel_code_uq').on(table.code), uniqueIndex('sales_channel_adapter_key_uq').on(table.adapterKey)]);

export const salesChannelAccount = pgTable('sales_channel_account', {
  id: uuid('id').primaryKey().defaultRandom(),
  salesChannelId: uuid('sales_channel_id').notNull().references(() => salesChannel.id, { onDelete: 'restrict' }),
  name: text('name').notNull(),
  externalAccountId: text('external_account_id'),
  status: text('status').notNull().default('disconnected'),
  capabilities: jsonb('capabilities').notNull().default({}),
  ...lifecycle,
}, (table) => [uniqueIndex('sales_channel_account_external_uq').on(table.salesChannelId, table.externalAccountId)]);

export const channelCredentialReference = pgTable('channel_credential_reference', {
  id: uuid('id').primaryKey().defaultRandom(),
  salesChannelAccountId: uuid('sales_channel_account_id').notNull().references(() => salesChannelAccount.id, { onDelete: 'restrict' }),
  credentialType: text('credential_type').notNull(),
  secretProvider: text('secret_provider').notNull(),
  secretReference: text('secret_reference').notNull(),
  status: text('status').notNull().default('active'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [uniqueIndex('channel_credential_reference_uq').on(table.salesChannelAccountId, table.credentialType, table.secretReference)]);

export const channelCategory = pgTable('channel_category', {
  id: uuid('id').primaryKey().defaultRandom(),
  salesChannelId: uuid('sales_channel_id').notNull().references(() => salesChannel.id, { onDelete: 'restrict' }),
  externalCategoryId: text('external_category_id').notNull(),
  name: text('name').notNull(),
  path: jsonb('path').notNull().default([]),
  ...lifecycle,
}, (table) => [uniqueIndex('channel_category_external_uq').on(table.salesChannelId, table.externalCategoryId)]);

export const channelCategoryMapping = pgTable('channel_category_mapping', {
  id: uuid('id').primaryKey().defaultRandom(),
  salesChannelId: uuid('sales_channel_id').notNull().references(() => salesChannel.id, { onDelete: 'restrict' }),
  internalCategoryCode: text('internal_category_code').notNull(),
  channelCategoryId: uuid('channel_category_id').notNull().references(() => channelCategory.id, { onDelete: 'restrict' }),
  ...lifecycle,
}, (table) => [uniqueIndex('channel_category_mapping_uq').on(table.salesChannelId, table.internalCategoryCode)]);

export const channelListing = pgTable('channel_listing', {
  id: uuid('id').primaryKey().defaultRandom(),
  salesChannelAccountId: uuid('sales_channel_account_id').notNull().references(() => salesChannelAccount.id, { onDelete: 'restrict' }),
  sellableItemId: uuid('sellable_item_id').notNull(),
  channelCategoryMappingId: uuid('channel_category_mapping_id').references(() => channelCategoryMapping.id, { onDelete: 'restrict' }),
  publishEnabled: boolean('publish_enabled').notNull().default(false),
  externalListingId: text('external_listing_id'),
  publicationStatus: text('publication_status').notNull().default('draft'),
  lastSuccessfulSyncAt: timestamp('last_successful_sync_at', { withTimezone: true }),
  lastErrorSummary: text('last_error_summary'),
  ...lifecycle,
}, (table) => [
  uniqueIndex('channel_listing_account_item_uq').on(table.salesChannelAccountId, table.sellableItemId),
  uniqueIndex('channel_listing_account_external_uq').on(table.salesChannelAccountId, table.externalListingId),
]);

export const channelListingOverride = pgTable('channel_listing_override', {
  id: uuid('id').primaryKey().defaultRandom(),
  channelListingId: uuid('channel_listing_id').notNull().references(() => channelListing.id, { onDelete: 'restrict' }),
  title: text('title'),
  description: text('description'),
  condition: text('condition').notNull().default('new'),
  availabilityPolicy: text('availability_policy').notNull().default('in_stock_boolean'),
  safetyStock: integer('safety_stock').notNull().default(0),
  leadTimeText: text('lead_time_text'),
  updatedBySubject: text('updated_by_subject'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex('channel_listing_override_listing_uq').on(table.channelListingId)]);

export const channelListingWarehouse = pgTable('channel_listing_warehouse', {
  channelListingId: uuid('channel_listing_id').notNull().references(() => channelListing.id, { onDelete: 'restrict' }),
  warehouseId: uuid('warehouse_id').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex('channel_listing_warehouse_uq').on(table.channelListingId, table.warehouseId)]);

export const channelListingMedia = pgTable('channel_listing_media', {
  channelListingId: uuid('channel_listing_id').notNull().references(() => channelListing.id, { onDelete: 'restrict' }),
  mediaAssetId: uuid('media_asset_id').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex('channel_listing_media_uq').on(table.channelListingId, table.mediaAssetId)]);

export const channelPriceRule = pgTable('channel_price_rule', {
  id: uuid('id').primaryKey().defaultRandom(),
  channelListingId: uuid('channel_listing_id').notNull().references(() => channelListing.id, { onDelete: 'restrict' }),
  priceSource: text('price_source').notNull(),
  warehouseId: uuid('warehouse_id'),
  adjustmentType: text('adjustment_type').notNull().default('none'),
  fixedAmountMinor: integer('fixed_amount_minor'),
  percentageMarkup: integer('percentage_markup_basis_points'),
  roundingRule: text('rounding_rule').notNull().default('none'),
  active: boolean('active').notNull().default(true),
  approvedBySubject: text('approved_by_subject'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex('channel_price_rule_listing_uq').on(table.channelListingId)]);

export const channelExportProfile = pgTable('channel_export_profile', {
  id: uuid('id').primaryKey().defaultRandom(),
  salesChannelAccountId: uuid('sales_channel_account_id').notNull().references(() => salesChannelAccount.id, { onDelete: 'restrict' }),
  code: text('code').notNull(),
  format: text('format').notNull(),
  deliveryMethod: text('delivery_method').notNull(),
  feedPublicId: uuid('feed_public_id').defaultRandom(),
  status: text('status').notNull().default('draft'),
  configuration: jsonb('configuration').notNull().default({}),
  ...lifecycle,
}, (table) => [uniqueIndex('channel_export_profile_account_code_uq').on(table.salesChannelAccountId, table.code), uniqueIndex('channel_export_profile_feed_public_id_uq').on(table.feedPublicId)]);

export const channelExportJob = pgTable('channel_export_job', {
  id: uuid('id').primaryKey().defaultRandom(),
  channelExportProfileId: uuid('channel_export_profile_id').notNull().references(() => channelExportProfile.id, { onDelete: 'restrict' }),
  status: text('status').notNull().default('queued'),
  dryRun: boolean('dry_run').notNull().default(false),
  idempotencyKey: uuid('idempotency_key').notNull(),
  outgoingSnapshot: jsonb('outgoing_snapshot').notNull(),
  outputReference: text('output_reference'),
  startedAt: timestamp('started_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  requestedBySubject: text('requested_by_subject'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('channel_export_job_idempotency_uq').on(table.channelExportProfileId, table.idempotencyKey),
  index('channel_export_job_status_idx').on(table.channelExportProfileId, table.status, table.createdAt.desc()),
]);

export const channelSyncJob = pgTable('channel_sync_job', {
  id: uuid('id').primaryKey().defaultRandom(),
  salesChannelAccountId: uuid('sales_channel_account_id').notNull().references(() => salesChannelAccount.id, { onDelete: 'restrict' }),
  operation: text('operation').notNull(),
  status: text('status').notNull().default('queued'),
  dryRun: boolean('dry_run').notNull().default(false),
  idempotencyKey: uuid('idempotency_key').notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  requestedBySubject: text('requested_by_subject'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('channel_sync_job_idempotency_uq').on(table.salesChannelAccountId, table.idempotencyKey),
  index('channel_sync_job_status_idx').on(table.salesChannelAccountId, table.status, table.createdAt.desc()),
]);

export const channelSyncItem = pgTable('channel_sync_item', {
  id: uuid('id').primaryKey().defaultRandom(),
  channelSyncJobId: uuid('channel_sync_job_id').notNull().references(() => channelSyncJob.id, { onDelete: 'restrict' }),
  channelListingId: uuid('channel_listing_id').notNull().references(() => channelListing.id, { onDelete: 'restrict' }),
  action: text('action').notNull(),
  status: text('status').notNull().default('queued'),
  idempotencyKey: uuid('idempotency_key').notNull(),
  externalListingIdSnapshot: text('external_listing_id_snapshot'),
  outgoingSnapshot: jsonb('outgoing_snapshot').notNull(),
  resultSnapshot: jsonb('result_snapshot'),
  attemptedAt: timestamp('attempted_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
}, (table) => [
  uniqueIndex('channel_sync_item_idempotency_uq').on(table.channelSyncJobId, table.idempotencyKey),
  index('channel_sync_item_listing_idx').on(table.channelListingId, table.attemptedAt.desc()),
]);

export const channelError = pgTable('channel_error', {
  id: uuid('id').primaryKey().defaultRandom(),
  salesChannelAccountId: uuid('sales_channel_account_id').notNull().references(() => salesChannelAccount.id, { onDelete: 'restrict' }),
  channelListingId: uuid('channel_listing_id').references(() => channelListing.id, { onDelete: 'restrict' }),
  channelExportJobId: uuid('channel_export_job_id').references(() => channelExportJob.id, { onDelete: 'restrict' }),
  channelSyncItemId: uuid('channel_sync_item_id').references(() => channelSyncItem.id, { onDelete: 'restrict' }),
  code: text('code').notNull(),
  message: text('message').notNull(),
  diagnosticSnapshotRedacted: jsonb('diagnostic_snapshot_redacted'),
  occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  resolvedBySubject: text('resolved_by_subject'),
});

export const productCategory = pgTable('product_category', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  slug: text('slug').notNull(),
  ...lifecycle,
}, (table) => [uniqueIndex('product_category_code_uq').on(table.code), uniqueIndex('product_category_slug_uq').on(table.slug)]);

export const product = pgTable('product', {
  id: uuid('id').primaryKey().defaultRandom(),
  productCategoryId: uuid('product_category_id').notNull().references(() => productCategory.id, { onDelete: 'restrict' }),
  internalName: text('internal_name').notNull(),
  publicName: text('public_name').notNull(),
  slug: text('slug').notNull(),
  shortDescription: text('short_description'),
  fullDescription: text('full_description'),
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
  compatibilityText: text('compatibility_text'),
  faqContent: text('faq_content'),
  publicationStatus: text('publication_status').notNull().default('draft'),
  developmentStatus: text('development_status').notNull().default('active'),
  manufacturingStatus: text('manufacturing_status').notNull().default('active'),
  defaultLeadTimeMinDays: integer('default_lead_time_min_days'),
  defaultLeadTimeMaxDays: integer('default_lead_time_max_days'),
  vatReadiness: text('vat_readiness').notNull().default('not_configured'),
  ...lifecycle,
}, (table) => [uniqueIndex('product_scoped_slug_uq').on(table.productCategoryId, table.slug)]);

export const productVariant = pgTable('product_variant', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id').notNull().references(() => product.id, { onDelete: 'restrict' }),
  sku: text('sku').notNull(),
  side: text('side').notNull().default('none'),
  revision: text('revision').notNull().default('1'),
  madeToOrder: boolean('made_to_order').notNull().default(false),
  defaultProductionLeadTimeDays: integer('default_production_lead_time_days'),
  manufacturingNotes: text('manufacturing_notes'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [uniqueIndex('product_variant_sku_uq').on(table.sku)]);

export const productFitment = pgTable('product_fitment', {
  id: uuid('id').primaryKey().defaultRandom(),
  productVariantId: uuid('product_variant_id').notNull().references(() => productVariant.id, { onDelete: 'restrict' }),
  vehicleBodyId: uuid('vehicle_body_id').notNull().references(() => vehicleBody.id, { onDelete: 'restrict' }),
  status: text('status').notNull().default('verified'),
  notes: text('notes'),
  verifiedAt: timestamp('verified_at', { withTimezone: true }),
  verifiedBySubject: text('verified_by_subject'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [uniqueIndex('product_fitment_variant_body_uq').on(table.productVariantId, table.vehicleBodyId)]);

export const productFitmentAttributeValue = pgTable('product_fitment_attribute_value', {
  productFitmentId: uuid('product_fitment_id').notNull().references(() => productFitment.id, { onDelete: 'restrict' }),
  fitmentAttributeValueId: uuid('fitment_attribute_value_id').notNull().references(() => fitmentAttributeValue.id, { onDelete: 'restrict' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex('product_fitment_attribute_value_uq').on(table.productFitmentId, table.fitmentAttributeValueId)]);

export const bundle = pgTable('bundle', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  slug: text('slug').notNull(),
  description: text('description'),
  status: text('status').notNull().default('draft'),
  ...lifecycle,
}, (table) => [uniqueIndex('bundle_code_uq').on(table.code), uniqueIndex('bundle_slug_uq').on(table.slug)]);

export const bundleItem = pgTable('bundle_item', {
  bundleId: uuid('bundle_id').notNull().references(() => bundle.id, { onDelete: 'restrict' }),
  productVariantId: uuid('product_variant_id').notNull().references(() => productVariant.id, { onDelete: 'restrict' }),
  quantity: integer('quantity').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
}, (table) => [uniqueIndex('bundle_item_uq').on(table.bundleId, table.productVariantId), uniqueIndex('bundle_item_sort_uq').on(table.bundleId, table.sortOrder)]);

export const sellableItem = pgTable('sellable_item', {
  id: uuid('id').primaryKey().defaultRandom(),
  itemType: text('item_type').notNull(),
  publicSlug: text('public_slug'),
  productVariantId: uuid('product_variant_id').references(() => productVariant.id, { onDelete: 'restrict' }),
  bundleId: uuid('bundle_id').references(() => bundle.id, { onDelete: 'restrict' }),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [
  uniqueIndex('sellable_item_variant_uq').on(table.productVariantId),
  uniqueIndex('sellable_item_bundle_uq').on(table.bundleId),
  uniqueIndex('sellable_item_public_slug_uq').on(table.publicSlug),
  check('sellable_item_target_exclusive', sql`(${table.productVariantId} IS NOT NULL) <> (${table.bundleId} IS NOT NULL)`),
]);

export const stockItem = pgTable('stock_item', {
  id: uuid('id').primaryKey().defaultRandom(),
  stockItemType: text('stock_item_type').notNull(),
  sku: text('sku').notNull(),
  productVariantId: uuid('product_variant_id').references(() => productVariant.id, { onDelete: 'restrict' }),
  bundleId: uuid('bundle_id').references(() => bundle.id, { onDelete: 'restrict' }),
  preparedConfigurationId: uuid('prepared_configuration_id'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [
  uniqueIndex('stock_item_sku_uq').on(table.sku),
  uniqueIndex('stock_item_variant_uq').on(table.productVariantId),
  uniqueIndex('stock_item_bundle_uq').on(table.bundleId),
  check('stock_item_target_exclusive', sql`(${table.productVariantId} IS NOT NULL) <> (${table.bundleId} IS NOT NULL)`),
]);

export const warehouse = pgTable('warehouse', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  warehouseType: text('warehouse_type').notNull(),
  city: text('city').notNull(),
  addressText: text('address_text'),
  bundleFulfillmentPolicy: jsonb('bundle_fulfillment_policy').notNull().default({ priority: ['prepacked_bundle', 'loose_components'] }),
  ...lifecycle,
}, (table) => [uniqueIndex('warehouse_code_uq').on(table.code)]);

export const warehousePrice = pgTable('warehouse_price', {
  id: uuid('id').primaryKey().defaultRandom(),
  warehouseId: uuid('warehouse_id').notNull().references(() => warehouse.id, { onDelete: 'restrict' }),
  sellableItemId: uuid('sellable_item_id').notNull().references(() => sellableItem.id, { onDelete: 'restrict' }),
  amountMinor: integer('amount_minor').notNull(),
  compareAtAmountMinor: integer('compare_at_amount_minor'),
  currency: text('currency').notNull().default('RUB'),
  status: text('status').notNull().default('active'),
  validFrom: timestamp('valid_from', { withTimezone: true }).notNull().defaultNow(),
  validTo: timestamp('valid_to', { withTimezone: true }),
  approvedBySubject: text('approved_by_subject'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [uniqueIndex('warehouse_price_revision_uq').on(table.warehouseId, table.sellableItemId, table.validFrom)]);

export const inventoryBalance = pgTable('inventory_balance', {
  id: uuid('id').primaryKey().defaultRandom(),
  warehouseId: uuid('warehouse_id').notNull().references(() => warehouse.id, { onDelete: 'restrict' }),
  stockItemId: uuid('stock_item_id').notNull().references(() => stockItem.id, { onDelete: 'restrict' }),
  onHandQuantity: integer('on_hand_quantity').notNull().default(0),
  reservedQuantity: integer('reserved_quantity').notNull().default(0),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('inventory_balance_warehouse_stock_uq').on(table.warehouseId, table.stockItemId),
  check('inventory_balance_nonnegative', sql`${table.onHandQuantity} >= 0 AND ${table.reservedQuantity} >= 0 AND ${table.reservedQuantity} <= ${table.onHandQuantity}`),
]);

export const inventoryMovement = pgTable('inventory_movement', {
  id: uuid('id').primaryKey().defaultRandom(),
  warehouseId: uuid('warehouse_id').notNull().references(() => warehouse.id, { onDelete: 'restrict' }),
  stockItemId: uuid('stock_item_id').notNull().references(() => stockItem.id, { onDelete: 'restrict' }),
  movementType: text('movement_type').notNull(),
  quantityDelta: integer('quantity_delta').notNull(),
  sourceType: text('source_type'),
  sourceId: uuid('source_id'),
  idempotencyKey: uuid('idempotency_key').notNull(),
  reason: text('reason'),
  occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull().defaultNow(),
  recordedBySubject: text('recorded_by_subject'),
}, (table) => [uniqueIndex('inventory_movement_idempotency_uq').on(table.warehouseId, table.idempotencyKey)]);

export const inventoryReservation = pgTable('inventory_reservation', {
  id: uuid('id').primaryKey().defaultRandom(),
  warehouseId: uuid('warehouse_id').notNull().references(() => warehouse.id, { onDelete: 'restrict' }),
  stockItemId: uuid('stock_item_id').notNull().references(() => stockItem.id, { onDelete: 'restrict' }),
  referenceType: text('reference_type').notNull(),
  referenceId: uuid('reference_id').notNull(),
  quantity: integer('quantity').notNull(),
  status: text('status').notNull().default('active'),
  idempotencyKey: uuid('idempotency_key').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  releasedAt: timestamp('released_at', { withTimezone: true }),
  releaseReason: text('release_reason'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex('inventory_reservation_idempotency_uq').on(table.warehouseId, table.idempotencyKey)]);

/**
 * A named place inside a warehouse. It deliberately models only where an item
 * can be found, not a warehouse-routing or optimisation system.
 */
export const warehouseStorageLocation = pgTable('warehouse_storage_location', {
  id: uuid('id').primaryKey().defaultRandom(),
  warehouseId: uuid('warehouse_id').notNull().references(() => warehouse.id, { onDelete: 'restrict' }),
  code: text('code').notNull(),
  name: text('name').notNull(),
  locationType: text('location_type').notNull().default('storage'),
  active: boolean('active').notNull().default(true),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [uniqueIndex('warehouse_storage_location_code_uq').on(table.warehouseId, table.code)]);

/**
 * One tangible manufactured object. Aggregate balances remain useful for
 * catalogue availability; this record is the traceability passport for an
 * individual part and must never be collapsed into another physical item.
 */
export const physicalInventoryItem = pgTable('physical_inventory_item', {
  id: uuid('id').primaryKey().defaultRandom(),
  inventoryNumber: text('inventory_number').notNull().default(sql`concat('OKR-', lpad(nextval('physical_inventory_number_seq')::text, 6, '0'))`),
  productVariantId: uuid('product_variant_id').notNull().references(() => productVariant.id, { onDelete: 'restrict' }),
  productionJobId: uuid('production_job_id').references(() => productionJob.id, { onDelete: 'restrict' }),
  productionGroupId: uuid('production_group_id').references(() => productionGroup.id, { onDelete: 'restrict' }),
  manufacturedConfigurationSnapshot: jsonb('manufactured_configuration_snapshot').notNull(),
  preparationState: text('preparation_state').notNull().default('unprepared'),
  qcStatus: text('qc_status').notNull().default('approved'),
  inventoryStatus: text('inventory_status').notNull().default('available'),
  warehouseId: uuid('warehouse_id').notNull().references(() => warehouse.id, { onDelete: 'restrict' }),
  storageLocationId: uuid('storage_location_id').references(() => warehouseStorageLocation.id, { onDelete: 'restrict' }),
  receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
  manufacturedAt: timestamp('manufactured_at', { withTimezone: true }),
  weightGrams: integer('weight_grams'),
  notes: text('notes'),
  qrPayload: text('qr_payload'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [
  uniqueIndex('physical_inventory_item_number_uq').on(table.inventoryNumber),
  uniqueIndex('physical_inventory_item_production_job_uq').on(table.productionJobId),
  index('physical_inventory_item_lookup_idx').on(table.warehouseId, table.inventoryStatus, table.preparationState),
  index('physical_inventory_item_variant_idx').on(table.productVariantId, table.inventoryStatus),
]);

/** Immutable physical-item journal. It complements (and does not replace) the existing aggregate inventory ledger. */
export const physicalInventoryMovement = pgTable('physical_inventory_movement', {
  id: uuid('id').primaryKey().defaultRandom(),
  physicalInventoryItemId: uuid('physical_inventory_item_id').notNull().references(() => physicalInventoryItem.id, { onDelete: 'restrict' }),
  movementType: text('movement_type').notNull(),
  fromWarehouseId: uuid('from_warehouse_id').references(() => warehouse.id, { onDelete: 'restrict' }),
  toWarehouseId: uuid('to_warehouse_id').references(() => warehouse.id, { onDelete: 'restrict' }),
  fromStorageLocationId: uuid('from_storage_location_id').references(() => warehouseStorageLocation.id, { onDelete: 'restrict' }),
  toStorageLocationId: uuid('to_storage_location_id').references(() => warehouseStorageLocation.id, { onDelete: 'restrict' }),
  actorSubject: text('actor_subject'),
  reason: text('reason'),
  payload: jsonb('payload').notNull().default({}),
  occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index('physical_inventory_movement_timeline_idx').on(table.physicalInventoryItemId, table.occurredAt.desc())]);

/** A reservation is held against one real object, never only against an abstract count. */
export const physicalInventoryReservation = pgTable('physical_inventory_reservation', {
  id: uuid('id').primaryKey().defaultRandom(),
  physicalInventoryItemId: uuid('physical_inventory_item_id').notNull().references(() => physicalInventoryItem.id, { onDelete: 'restrict' }),
  referenceType: text('reference_type').notNull(),
  referenceId: uuid('reference_id'),
  contextNote: text('context_note'),
  status: text('status').notNull().default('active'),
  reservedAt: timestamp('reserved_at', { withTimezone: true }).notNull().defaultNow(),
  reservedBySubject: text('reserved_by_subject'),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  releasedAt: timestamp('released_at', { withTimezone: true }),
  releasedBySubject: text('released_by_subject'),
  releaseReason: text('release_reason'),
}, (table) => [index('physical_inventory_reservation_item_idx').on(table.physicalInventoryItemId, table.status)]);

/** Future item photos and evidence use canonical media assets rather than binaries in PostgreSQL. */
export const physicalInventoryItemMedia = pgTable('physical_inventory_item_media', {
  physicalInventoryItemId: uuid('physical_inventory_item_id').notNull().references(() => physicalInventoryItem.id, { onDelete: 'restrict' }),
  mediaAssetId: uuid('media_asset_id').notNull().references(() => mediaAsset.id, { onDelete: 'restrict' }),
  mediaRole: text('media_role').notNull().default('reference'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex('physical_inventory_item_media_uq').on(table.physicalInventoryItemId, table.mediaAssetId)]);

export const bundleAssembly = pgTable('bundle_assembly', {
  id: uuid('id').primaryKey().defaultRandom(),
  warehouseId: uuid('warehouse_id').notNull().references(() => warehouse.id, { onDelete: 'restrict' }),
  bundleId: uuid('bundle_id').notNull().references(() => bundle.id, { onDelete: 'restrict' }),
  outputStockItemId: uuid('output_stock_item_id').notNull().references(() => stockItem.id, { onDelete: 'restrict' }),
  quantity: integer('quantity').notNull(),
  status: text('status').notNull().default('draft'),
  idempotencyKey: uuid('idempotency_key').notNull(),
  assembledAt: timestamp('assembled_at', { withTimezone: true }),
  completedBySubject: text('completed_by_subject'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex('bundle_assembly_idempotency_uq').on(table.warehouseId, table.idempotencyKey)]);

export const bundleAssemblyItem = pgTable('bundle_assembly_item', {
  bundleAssemblyId: uuid('bundle_assembly_id').notNull().references(() => bundleAssembly.id, { onDelete: 'restrict' }),
  inputStockItemId: uuid('input_stock_item_id').notNull().references(() => stockItem.id, { onDelete: 'restrict' }),
  quantity: integer('quantity').notNull(),
}, (table) => [uniqueIndex('bundle_assembly_item_uq').on(table.bundleAssemblyId, table.inputStockItemId)]);

export const mediaAsset = pgTable('media_asset', {
  id: uuid('id').primaryKey().defaultRandom(),
  objectKey: text('object_key').notNull(),
  mediaType: text('media_type').notNull(),
  contentType: text('content_type').notNull(),
  fileName: text('file_name'),
  byteSize: integer('byte_size'),
  width: integer('width'),
  height: integer('height'),
  durationSeconds: integer('duration_seconds'),
  processingStatus: text('processing_status').notNull().default('uploaded'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [uniqueIndex('media_asset_object_key_uq').on(table.objectKey)]);

export const productMedia = pgTable('product_media', {
  productId: uuid('product_id').notNull().references(() => product.id, { onDelete: 'restrict' }),
  mediaAssetId: uuid('media_asset_id').notNull().references(() => mediaAsset.id, { onDelete: 'restrict' }),
  sortOrder: integer('sort_order').notNull().default(0),
  altText: text('alt_text'),
  mediaRole: text('media_role').notNull().default('MAIN_PRODUCT'),
}, (table) => [uniqueIndex('product_media_uq').on(table.productId, table.mediaAssetId)]);

export const productVariantMedia = pgTable('product_variant_media', {
  productVariantId: uuid('product_variant_id').notNull().references(() => productVariant.id, { onDelete: 'restrict' }),
  mediaAssetId: uuid('media_asset_id').notNull().references(() => mediaAsset.id, { onDelete: 'restrict' }),
  sortOrder: integer('sort_order').notNull().default(0),
  altText: text('alt_text'),
  mediaRole: text('media_role').notNull().default('MAIN_PRODUCT'),
}, (table) => [uniqueIndex('product_variant_media_uq').on(table.productVariantId, table.mediaAssetId)]);

export const vehicleBodyMedia = pgTable('vehicle_body_media', {
  vehicleBodyId: uuid('vehicle_body_id').notNull().references(() => vehicleBody.id, { onDelete: 'restrict' }),
  mediaAssetId: uuid('media_asset_id').notNull().references(() => mediaAsset.id, { onDelete: 'restrict' }),
  sortOrder: integer('sort_order').notNull().default(0),
  altText: text('alt_text'),
  mediaRole: text('media_role').notNull().default('reference'),
}, (table) => [uniqueIndex('vehicle_body_media_uq').on(table.vehicleBodyId, table.mediaAssetId)]);

/** Internal detail enriches the public vehicle_body record and never changes its URL identity. */
export const vehicleBodyDetail = pgTable('vehicle_body_detail', {
  vehicleBodyId: uuid('vehicle_body_id').primaryKey().references(() => vehicleBody.id, { onDelete: 'restrict' }),
  publicDisplayName: text('public_display_name'),
  seriesLabel: text('series_label'),
  platformCode: text('platform_code'),
  countryCode: text('country_code'),
  driveSide: text('drive_side'),
  doorCount: integer('door_count'),
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
  seoKeywords: text('seo_keywords'),
  openGraphMediaAssetId: uuid('open_graph_media_asset_id').references(() => mediaAsset.id, { onDelete: 'restrict' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const vehicleBodyAlias = pgTable('vehicle_body_alias', {
  id: uuid('id').primaryKey().defaultRandom(),
  vehicleBodyId: uuid('vehicle_body_id').notNull().references(() => vehicleBody.id, { onDelete: 'restrict' }),
  aliasType: text('alias_type').notNull(),
  value: text('value').notNull(),
  marketCode: text('market_code'),
  notes: text('notes'),
  ...lifecycle,
}, (table) => [uniqueIndex('vehicle_body_alias_uq').on(table.vehicleBodyId, table.aliasType, table.value)]);

export const vehicleBodyRestylePhase = pgTable('vehicle_body_restyle_phase', {
  id: uuid('id').primaryKey().defaultRandom(),
  vehicleBodyId: uuid('vehicle_body_id').notNull().references(() => vehicleBody.id, { onDelete: 'restrict' }),
  code: text('code').notNull(),
  name: text('name').notNull(),
  productionYearFrom: integer('production_year_from'),
  productionYearTo: integer('production_year_to'),
  ...lifecycle,
}, (table) => [
  uniqueIndex('vehicle_body_restyle_phase_uq').on(table.vehicleBodyId, table.code),
  check('vehicle_body_restyle_phase_year_order', sql`${table.productionYearTo} IS NULL OR ${table.productionYearFrom} IS NULL OR ${table.productionYearTo} >= ${table.productionYearFrom}`),
]);

/** One canonical row represents a bidirectional compatibility fact between two public bodies. */
export const vehicleBodyCompatibility = pgTable('vehicle_body_compatibility', {
  id: uuid('id').primaryKey().defaultRandom(),
  vehicleBodyId: uuid('vehicle_body_id').notNull().references(() => vehicleBody.id, { onDelete: 'restrict' }),
  compatibleVehicleBodyId: uuid('compatible_vehicle_body_id').notNull().references(() => vehicleBody.id, { onDelete: 'restrict' }),
  notes: text('notes'),
  ...lifecycle,
}, (table) => [
  uniqueIndex('vehicle_body_compatibility_pair_uq').on(table.vehicleBodyId, table.compatibleVehicleBodyId),
  check('vehicle_body_compatibility_not_self', sql`${table.vehicleBodyId} <> ${table.compatibleVehicleBodyId}`),
  check('vehicle_body_compatibility_canonical_order', sql`${table.vehicleBodyId} < ${table.compatibleVehicleBodyId}`),
]);

export const vehicleOemReference = pgTable('vehicle_oem_reference', {
  id: uuid('id').primaryKey().defaultRandom(),
  vehicleBodyId: uuid('vehicle_body_id').notNull().references(() => vehicleBody.id, { onDelete: 'restrict' }),
  oemNumber: text('oem_number').notNull(),
  description: text('description').notNull(),
  brand: text('brand'),
  marketCode: text('market_code'),
  notes: text('notes'),
  ...lifecycle,
}, (table) => [uniqueIndex('vehicle_oem_reference_uq').on(table.vehicleBodyId, table.oemNumber)]);

export const bundleMedia = pgTable('bundle_media', {
  bundleId: uuid('bundle_id').notNull().references(() => bundle.id, { onDelete: 'restrict' }),
  mediaAssetId: uuid('media_asset_id').notNull().references(() => mediaAsset.id, { onDelete: 'restrict' }),
  sortOrder: integer('sort_order').notNull().default(0),
  altText: text('alt_text'),
  mediaRole: text('media_role').notNull().default('PAIR'),
}, (table) => [uniqueIndex('bundle_media_uq').on(table.bundleId, table.mediaAssetId)]);

export const shippingProfile = pgTable('shipping_profile', {
  id: uuid('id').primaryKey().defaultRandom(),
  productVariantId: uuid('product_variant_id').references(() => productVariant.id, { onDelete: 'restrict' }),
  bundleId: uuid('bundle_id').references(() => bundle.id, { onDelete: 'restrict' }),
  warehouseId: uuid('warehouse_id').references(() => warehouse.id, { onDelete: 'restrict' }),
  fulfillmentForm: text('fulfillment_form').notNull(),
  status: text('status').notNull().default('estimated'),
  revision: integer('revision').notNull().default(1),
  packageCount: integer('package_count').notNull(),
  bubbleWrapMetersEstimate: integer('bubble_wrap_meters_estimate'),
  notesForWarehouse: text('notes_for_warehouse'),
  effectiveFrom: timestamp('effective_from', { withTimezone: true }).notNull().defaultNow(),
  effectiveTo: timestamp('effective_to', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [check('shipping_profile_target_exclusive', sql`(${table.productVariantId} IS NOT NULL) <> (${table.bundleId} IS NOT NULL)`)]);

export const shippingPackage = pgTable('shipping_package', {
  id: uuid('id').primaryKey().defaultRandom(),
  shippingProfileId: uuid('shipping_profile_id').notNull().references(() => shippingProfile.id, { onDelete: 'restrict' }),
  placeNumber: integer('place_number').notNull(),
  grossWeightGrams: integer('gross_weight_grams').notNull(),
  lengthMm: integer('length_mm').notNull(),
  widthMm: integer('width_mm').notNull(),
  heightMm: integer('height_mm').notNull(),
  volumeCubicMm: bigint('volume_cubic_mm', { mode: 'number' }).generatedAlwaysAs(sql`length_mm::bigint * width_mm * height_mm`),
  packagingType: text('packaging_type').notNull().default('protective_wrap'),
  requiresRigidCrate: boolean('requires_rigid_crate').notNull().default(false),
  isOversized: boolean('is_oversized').notNull().default(false),
  isStackable: boolean('is_stackable').notNull().default(false),
  notesForWarehouse: text('notes_for_warehouse'),
}, (table) => [uniqueIndex('shipping_package_place_uq').on(table.shippingProfileId, table.placeNumber)]);

/** A mold is master data only here; production workflow remains outside Sprint 13. */
export const mold = pgTable('mold', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [uniqueIndex('mold_code_uq').on(table.code)]);

export const productVariantMold = pgTable('product_variant_mold', {
  productVariantId: uuid('product_variant_id').notNull().references(() => productVariant.id, { onDelete: 'restrict' }),
  moldId: uuid('mold_id').notNull().references(() => mold.id, { onDelete: 'restrict' }),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [uniqueIndex('product_variant_mold_uq').on(table.productVariantId, table.moldId)]);

export const productOption = pgTable('product_option', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull(),
  publicName: text('public_name').notNull(),
  internalProductionName: text('internal_production_name').notNull(),
  shortExplanation: text('short_explanation'),
  detailedExplanation: text('detailed_explanation'),
  customerReceivesText: text('customer_receives_text'),
  recommendedWhenText: text('recommended_when_text'),
  inputType: text('input_type').notNull(),
  active: boolean('active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  manufacturingInstructions: text('manufacturing_instructions'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [uniqueIndex('product_option_code_uq').on(table.code)]);

export const productOptionChoice = pgTable('product_option_choice', {
  id: uuid('id').primaryKey().defaultRandom(),
  productOptionId: uuid('product_option_id').notNull().references(() => productOption.id, { onDelete: 'restrict' }),
  code: text('code').notNull(),
  publicName: text('public_name').notNull(),
  internalProductionName: text('internal_production_name').notNull(),
  shortExplanation: text('short_explanation'),
  detailedExplanation: text('detailed_explanation'),
  customerReceivesText: text('customer_receives_text'),
  recommendedWhenText: text('recommended_when_text'),
  priceAdjustmentMinor: integer('price_adjustment_minor').notNull().default(0),
  weightAdjustmentGrams: integer('weight_adjustment_grams').notNull().default(0),
  leadTimeAdjustmentDays: integer('lead_time_adjustment_days').notNull().default(0),
  productionTimeMinutes: integer('production_time_minutes').notNull().default(0),
  manufacturingInstructions: text('manufacturing_instructions'),
  active: boolean('active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [uniqueIndex('product_option_choice_code_uq').on(table.productOptionId, table.code)]);

export const productOptionAssignment = pgTable('product_option_assignment', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id').notNull().references(() => product.id, { onDelete: 'restrict' }),
  productOptionId: uuid('product_option_id').notNull().references(() => productOption.id, { onDelete: 'restrict' }),
  required: boolean('required').notNull().default(false),
  chargeScope: text('charge_scope').notNull().default('per_component'),
  defaultChoiceId: uuid('default_choice_id').references(() => productOptionChoice.id, { onDelete: 'restrict' }),
  recommendedChoiceId: uuid('recommended_choice_id').references(() => productOptionChoice.id, { onDelete: 'restrict' }),
  productConfigurationGroupId: uuid('product_configuration_group_id'),
  customerActionLabel: text('customer_action_label'), customerSelectedLabel: text('customer_selected_label'),
  managerSummaryLabel: text('manager_summary_label'), productionInstructionLabel: text('production_instruction_label'),
  extensionClass: text('extension_class').notNull().default('product_preparation'), configurationScope: text('configuration_scope').notNull().default('selected_component'),
  active: boolean('active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [uniqueIndex('product_option_assignment_uq').on(table.productId, table.productOptionId)]);

/** Optional per-product override for a choice; NULL effect fields inherit the reusable choice values. */
export const productOptionAssignmentChoice = pgTable('product_option_assignment_choice', {
  productOptionAssignmentId: uuid('product_option_assignment_id').notNull().references(() => productOptionAssignment.id, { onDelete: 'restrict' }),
  productOptionChoiceId: uuid('product_option_choice_id').notNull().references(() => productOptionChoice.id, { onDelete: 'restrict' }),
  active: boolean('active').notNull().default(true),
  priceAdjustmentMinor: integer('price_adjustment_minor'),
  weightAdjustmentGrams: integer('weight_adjustment_grams'),
  leadTimeAdjustmentDays: integer('lead_time_adjustment_days'),
  productionTimeMinutes: integer('production_time_minutes'),
  manufacturingInstructions: text('manufacturing_instructions'),
  customerActionLabel: text('customer_action_label'), customerSelectedLabel: text('customer_selected_label'),
  managerSummaryLabel: text('manager_summary_label'), productionInstructionLabel: text('production_instruction_label'),
}, (table) => [uniqueIndex('product_option_assignment_choice_uq').on(table.productOptionAssignmentId, table.productOptionChoiceId)]);

export const productOptionRule = pgTable('product_option_rule', {
  id: uuid('id').primaryKey().defaultRandom(),
  productOptionAssignmentId: uuid('product_option_assignment_id').notNull().references(() => productOptionAssignment.id, { onDelete: 'restrict' }),
  effect: text('effect').notNull(),
  subjectType: text('subject_type').notNull(),
  operator: text('operator').notNull(),
  subjectVariantSide: text('subject_variant_side'),
  subjectVehicleBodyId: uuid('subject_vehicle_body_id').references(() => vehicleBody.id, { onDelete: 'restrict' }),
  subjectFitmentAttributeValueId: uuid('subject_fitment_attribute_value_id').references(() => fitmentAttributeValue.id, { onDelete: 'restrict' }),
  subjectProductCategoryId: uuid('subject_product_category_id').references(() => productCategory.id, { onDelete: 'restrict' }),
  subjectProductOptionChoiceId: uuid('subject_product_option_choice_id').references(() => productOptionChoice.id, { onDelete: 'restrict' }),
  active: boolean('active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
});

export const productOptionPreset = pgTable('product_option_preset', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id').notNull().references(() => product.id, { onDelete: 'restrict' }),
  code: text('code').notNull(),
  publicName: text('public_name'),
  internalName: text('internal_name').notNull(),
  active: boolean('active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [uniqueIndex('product_option_preset_uq').on(table.productId, table.code)]);

export const productOptionPresetItem = pgTable('product_option_preset_item', {
  productOptionPresetId: uuid('product_option_preset_id').notNull().references(() => productOptionPreset.id, { onDelete: 'restrict' }),
  productOptionAssignmentId: uuid('product_option_assignment_id').notNull().references(() => productOptionAssignment.id, { onDelete: 'restrict' }),
  productOptionChoiceId: uuid('product_option_choice_id').notNull().references(() => productOptionChoice.id, { onDelete: 'restrict' }),
}, (table) => [uniqueIndex('product_option_preset_item_uq').on(table.productOptionPresetId, table.productOptionAssignmentId)]);

export const productOptionMedia = pgTable('product_option_media', {
  id: uuid('id').primaryKey().defaultRandom(),
  productOptionId: uuid('product_option_id').references(() => productOption.id, { onDelete: 'restrict' }),
  productOptionChoiceId: uuid('product_option_choice_id').references(() => productOptionChoice.id, { onDelete: 'restrict' }),
  mediaAssetId: uuid('media_asset_id').notNull().references(() => mediaAsset.id, { onDelete: 'restrict' }),
  presentationType: text('presentation_type').notNull().default('static_image'),
  sortOrder: integer('sort_order').notNull().default(0),
  altText: text('alt_text').notNull(),
  caption: text('caption'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check('product_option_media_target_exclusive', sql`(${table.productOptionId} IS NOT NULL) <> (${table.productOptionChoiceId} IS NOT NULL)`),
  uniqueIndex('product_option_media_option_uq').on(table.productOptionId, table.mediaAssetId).where(sql`${table.productOptionId} IS NOT NULL`),
  uniqueIndex('product_option_media_choice_uq').on(table.productOptionChoiceId, table.mediaAssetId).where(sql`${table.productOptionChoiceId} IS NOT NULL`),
]);

/** An immutable normalized commercial/production configuration snapshot, not a new SKU. */
export const productConfiguration = pgTable('product_configuration', {
  id: uuid('id').primaryKey().defaultRandom(),
  productVariantId: uuid('product_variant_id').references(() => productVariant.id, { onDelete: 'restrict' }),
  bundleId: uuid('bundle_id').references(() => bundle.id, { onDelete: 'restrict' }),
  vehicleBodyId: uuid('vehicle_body_id').references(() => vehicleBody.id, { onDelete: 'restrict' }),
  selectedPresetId: uuid('selected_preset_id').references(() => productOptionPreset.id, { onDelete: 'restrict' }),
  validationStatus: text('validation_status').notNull(),
  validationResult: jsonb('validation_result').notNull(),
  basePriceMinor: integer('base_price_minor').notNull(),
  optionPriceAdjustmentMinor: integer('option_price_adjustment_minor').notNull(),
  totalPriceMinor: integer('total_price_minor').notNull(),
  weightAdjustmentGrams: integer('weight_adjustment_grams').notNull().default(0),
  leadTimeAdjustmentDays: integer('lead_time_adjustment_days').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  lockedAt: timestamp('locked_at', { withTimezone: true }),
}, (table) => [check('product_configuration_target_exclusive', sql`(${table.productVariantId} IS NOT NULL) <> (${table.bundleId} IS NOT NULL)`)]);

export const productConfigurationSelection = pgTable('product_configuration_selection', {
  id: uuid('id').primaryKey().defaultRandom(),
  productConfigurationId: uuid('product_configuration_id').notNull().references(() => productConfiguration.id, { onDelete: 'restrict' }),
  productOptionAssignmentId: uuid('product_option_assignment_id').notNull().references(() => productOptionAssignment.id, { onDelete: 'restrict' }),
  productOptionChoiceId: uuid('product_option_choice_id').notNull().references(() => productOptionChoice.id, { onDelete: 'restrict' }),
  appliesTo: text('applies_to').notNull(),
  productVariantId: uuid('product_variant_id').references(() => productVariant.id, { onDelete: 'restrict' }),
  publicOptionNameSnapshot: text('public_option_name_snapshot').notNull(),
  publicChoiceNameSnapshot: text('public_choice_name_snapshot').notNull(),
  internalProductionNameSnapshot: text('internal_production_name_snapshot').notNull(),
  manufacturingInstructionsSnapshot: text('manufacturing_instructions_snapshot'),
  priceAdjustmentMinor: integer('price_adjustment_minor').notNull().default(0),
  weightAdjustmentGrams: integer('weight_adjustment_grams').notNull().default(0),
  leadTimeAdjustmentDays: integer('lead_time_adjustment_days').notNull().default(0),
  productionTimeMinutes: integer('production_time_minutes').notNull().default(0),
  helpRevisionReference: text('help_revision_reference'),
}, (table) => [uniqueIndex('product_configuration_selection_uq').on(table.productConfigurationId, table.productOptionAssignmentId, table.productOptionChoiceId, table.appliesTo, table.productVariantId)]);

/** Product-defined customer configuration; no category-specific UI concepts belong here. */
export const productConfigurationScenario = pgTable('product_configuration_scenario', {
  id: uuid('id').primaryKey().defaultRandom(), productId: uuid('product_id').notNull().references(() => product.id, { onDelete: 'restrict' }), code: text('code').notNull(), internalName: text('internal_name').notNull(), status: text('status').notNull().default('draft'), version: integer('version').notNull().default(1), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(), updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(), archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [uniqueIndex('product_configuration_scenario_uq').on(table.productId, table.code)]);
export const productConfigurationGroup = pgTable('product_configuration_group', {
  id: uuid('id').primaryKey().defaultRandom(), productConfigurationScenarioId: uuid('product_configuration_scenario_id').notNull().references(() => productConfigurationScenario.id, { onDelete: 'restrict' }), code: text('code').notNull(), customerTitle: text('customer_title').notNull(), customerDescription: text('customer_description'), internalDescription: text('internal_description'), required: boolean('required').notNull().default(false), presentationType: text('presentation_type').notNull().default('radio_cards'), displayScope: text('display_scope').notNull().default('whole_item'), helpMediaAssetId: uuid('help_media_asset_id').references(() => mediaAsset.id, { onDelete: 'restrict' }), active: boolean('active').notNull().default(true), sortOrder: integer('sort_order').notNull().default(0), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(), updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(), archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [uniqueIndex('product_configuration_group_uq').on(table.productConfigurationScenarioId, table.code), uniqueIndex('product_configuration_group_sort_uq').on(table.productConfigurationScenarioId, table.sortOrder)]);
export const configurationTemplate = pgTable('configuration_template', { id: uuid('id').primaryKey().defaultRandom(), code: text('code').notNull(), name: text('name').notNull(), description: text('description'), active: boolean('active').notNull().default(true), sortOrder: integer('sort_order').notNull().default(0), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(), updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(), archivedAt: timestamp('archived_at', { withTimezone: true }) }, (table) => [uniqueIndex('configuration_template_code_uq').on(table.code)]);
export const productionOperation = pgTable('production_operation', { id: uuid('id').primaryKey().defaultRandom(), code: text('code').notNull(), internalTitle: text('internal_title').notNull(), instruction: text('instruction'), productionStage: text('production_stage').notNull(), estimatedDurationMinutes: integer('estimated_duration_minutes').notNull().default(0), requiredPermissionCode: text('required_permission_code'), instructionMediaAssetId: uuid('instruction_media_asset_id').references(() => mediaAsset.id, { onDelete: 'restrict' }), resultQcGuidance: text('result_qc_guidance'), active: boolean('active').notNull().default(true), sortPriority: integer('sort_priority').notNull().default(0), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(), updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(), archivedAt: timestamp('archived_at', { withTimezone: true }) }, (table) => [uniqueIndex('production_operation_code_uq').on(table.code)]);
export const productProductionOperation = pgTable('product_production_operation', { id: uuid('id').primaryKey().defaultRandom(), productId: uuid('product_id').notNull().references(() => product.id, { onDelete: 'restrict' }), productionOperationId: uuid('production_operation_id').notNull().references(() => productionOperation.id, { onDelete: 'restrict' }), appliesScope: text('applies_scope').notNull().default('whole_item'), sortOrder: integer('sort_order').notNull().default(0), active: boolean('active').notNull().default(true), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(), archivedAt: timestamp('archived_at', { withTimezone: true }) }, (table) => [uniqueIndex('product_production_operation_uq').on(table.productId, table.productionOperationId, table.appliesScope)]);
export const productOptionChoiceOperation = pgTable('product_option_choice_operation', { id: uuid('id').primaryKey().defaultRandom(), productOptionAssignmentId: uuid('product_option_assignment_id').notNull().references(() => productOptionAssignment.id, { onDelete: 'restrict' }), productOptionChoiceId: uuid('product_option_choice_id').notNull().references(() => productOptionChoice.id, { onDelete: 'restrict' }), productionOperationId: uuid('production_operation_id').notNull().references(() => productionOperation.id, { onDelete: 'restrict' }), appliesScope: text('applies_scope').notNull().default('selected_component'), sortOrder: integer('sort_order').notNull().default(0), dependsOnOperationId: uuid('depends_on_operation_id').references(() => productionOperation.id, { onDelete: 'restrict' }), irreversibleOnCompletion: boolean('irreversible_on_completion').notNull().default(false), active: boolean('active').notNull().default(true), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(), archivedAt: timestamp('archived_at', { withTimezone: true }) }, (table) => [uniqueIndex('product_option_choice_operation_uq').on(table.productOptionAssignmentId, table.productOptionChoiceId, table.productionOperationId, table.appliesScope)]);
export const productionJobPreview = pgTable('production_job_preview', { id: uuid('id').primaryKey().defaultRandom(), productConfigurationId: uuid('product_configuration_id').references(() => productConfiguration.id, { onDelete: 'restrict' }), sellableItemId: uuid('sellable_item_id').notNull().references(() => sellableItem.id, { onDelete: 'restrict' }), status: text('status').notNull().default('preview'), operationSnapshot: jsonb('operation_snapshot').notNull(), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(), lockedAt: timestamp('locked_at', { withTimezone: true }) });

/** Configurable workshop stages. UI reads these records and never hardcodes a pipeline. */
export const productionStageDefinition = pgTable('production_stage_definition', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull(),
  title: text('title').notNull(),
  sortOrder: integer('sort_order').notNull(),
  active: boolean('active').notNull().default(true),
  terminal: boolean('terminal').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [uniqueIndex('production_stage_definition_code_uq').on(table.code), uniqueIndex('production_stage_definition_sort_uq').on(table.sortOrder)]);

export const productionStageTransition = pgTable('production_stage_transition', {
  id: uuid('id').primaryKey().defaultRandom(), fromStageDefinitionId: uuid('from_stage_definition_id').notNull().references(() => productionStageDefinition.id, { onDelete: 'restrict' }), toStageDefinitionId: uuid('to_stage_definition_id').notNull().references(() => productionStageDefinition.id, { onDelete: 'restrict' }), commandCode: text('command_code').notNull(), commandLabel: text('command_label').notNull(), requiresNote: boolean('requires_note').notNull().default(false), sortOrder: integer('sort_order').notNull().default(0), active: boolean('active').notNull().default(true), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(), archivedAt: timestamp('archived_at', { withTimezone: true }),
}, (table) => [uniqueIndex('production_stage_transition_command_uq').on(table.commandCode), uniqueIndex('production_stage_transition_pair_uq').on(table.fromStageDefinitionId, table.toStageDefinitionId), index('production_stage_transition_from_idx').on(table.fromStageDefinitionId, table.sortOrder)]);

/** A commercial/manufacturing context which may link two independent physical jobs. */
export const productionGroup = pgTable('production_group', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull(),
  title: text('title').notNull(),
  groupType: text('group_type').notNull().default('commercial_pair'),
  commercialContextSnapshot: jsonb('commercial_context_snapshot').notNull().default({}),
  plannedCompletionAt: timestamp('planned_completion_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex('production_group_code_uq').on(table.code)]);

/** One physical manufactured product, independent even when it belongs to a pair group. */
export const productionJob = pgTable('production_job', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull(),
  productionGroupId: uuid('production_group_id').references(() => productionGroup.id, { onDelete: 'restrict' }),
  productVariantId: uuid('product_variant_id').notNull().references(() => productVariant.id, { onDelete: 'restrict' }),
  vehicleBodyId: uuid('vehicle_body_id').references(() => vehicleBody.id, { onDelete: 'restrict' }),
  currentStageDefinitionId: uuid('current_stage_definition_id').notNull().references(() => productionStageDefinition.id, { onDelete: 'restrict' }),
  configurationSnapshot: jsonb('configuration_snapshot').notNull(),
  priority: text('priority').notNull().default('normal'),
  warehouseStatus: text('warehouse_status').notNull().default('not_received'),
  assignedWorkerSubject: text('assigned_worker_subject'),
  plannedCompletionAt: timestamp('planned_completion_at', { withTimezone: true }),
  startedAt: timestamp('started_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('production_job_code_uq').on(table.code),
  index('production_job_stage_idx').on(table.currentStageDefinitionId, table.plannedCompletionAt),
  index('production_job_group_idx').on(table.productionGroupId),
]);

/** Frozen operation instructions generated for one physical production job. */
export const productionJobOperation = pgTable('production_job_operation', {
  id: uuid('id').primaryKey().defaultRandom(),
  productionJobId: uuid('production_job_id').notNull().references(() => productionJob.id, { onDelete: 'restrict' }),
  productionOperationId: uuid('production_operation_id').references(() => productionOperation.id, { onDelete: 'restrict' }),
  sequence: integer('sequence').notNull(),
  titleSnapshot: text('title_snapshot').notNull(),
  instructionSnapshot: text('instruction_snapshot'),
  stageCodeSnapshot: text('stage_code_snapshot').notNull(),
  status: text('status').notNull().default('pending'),
  irreversibleOnCompletion: boolean('irreversible_on_completion').notNull().default(false),
  startedAt: timestamp('started_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  workerSubject: text('worker_subject'),
  note: text('note'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex('production_job_operation_sequence_uq').on(table.productionJobId, table.sequence), index('production_job_operation_status_idx').on(table.productionJobId, table.status)]);

/** Chronological job history. Events are append-only operational evidence. */
export const productionJobEvent = pgTable('production_job_event', {
  id: uuid('id').primaryKey().defaultRandom(),
  productionJobId: uuid('production_job_id').notNull().references(() => productionJob.id, { onDelete: 'restrict' }),
  eventType: text('event_type').notNull(),
  previousStageDefinitionId: uuid('previous_stage_definition_id').references(() => productionStageDefinition.id, { onDelete: 'restrict' }),
  nextStageDefinitionId: uuid('next_stage_definition_id').references(() => productionStageDefinition.id, { onDelete: 'restrict' }),
  actorSubject: text('actor_subject'),
  payload: jsonb('payload').notNull().default({}),
  occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index('production_job_event_timeline_idx').on(table.productionJobId, table.occurredAt.desc())]);

/** Simple visual-QC history; detailed rework and media workflows remain additive. */
export const productionJobQualityInspection = pgTable('production_job_quality_inspection', {
  id: uuid('id').primaryKey().defaultRandom(),
  productionJobId: uuid('production_job_id').notNull().references(() => productionJob.id, { onDelete: 'restrict' }),
  result: text('result').notNull().default('pending'),
  inspectorSubject: text('inspector_subject'),
  inspectedAt: timestamp('inspected_at', { withTimezone: true }),
  comment: text('comment'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index('production_job_quality_inspection_idx').on(table.productionJobId, table.createdAt.desc())]);
