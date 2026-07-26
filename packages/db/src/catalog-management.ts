import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';

import { publicationIssues, productBuilderInput, vehicleBuilderInput } from '@okrylyaet/validation/catalog';

import { database } from './client';
import {
  manufacturer, mediaAsset, product, productCategory, productConfigurationGroup,
  productConfigurationScenario, productConfigurationGroupOption, productFitment, productMedia, productOption, productOptionAssignment, productOptionChoice,
  productVariant, productVariantMedia, sellableItem, stockItem, vehicleBody, vehicleModel, warehouse,
  warehousePrice,
} from './schema';

export type PublicationReadiness = { issues: string[]; ready: boolean };

function nullable(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export async function listCatalogBuilderOptions() {
  const db = database();
  const [categories, vehicles, warehouses] = await Promise.all([
    db.select({ id: productCategory.id, name: productCategory.name }).from(productCategory).where(and(eq(productCategory.active, true), isNull(productCategory.archivedAt))).orderBy(asc(productCategory.name)),
    db.select({ id: vehicleBody.id, manufacturer: manufacturer.name, model: vehicleModel.name, body: vehicleBody.code }).from(vehicleBody).innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id)).where(and(eq(vehicleBody.active, true), isNull(vehicleBody.archivedAt))).orderBy(asc(manufacturer.name), asc(vehicleModel.name), asc(vehicleBody.sortOrder)),
    db.select({ id: warehouse.id, name: warehouse.name, city: warehouse.city }).from(warehouse).where(and(eq(warehouse.active, true), isNull(warehouse.archivedAt))).orderBy(asc(warehouse.sortOrder)),
  ]);
  return { categories, vehicles, warehouses };
}

export async function createVehicleFromBuilder(raw: unknown) {
  const input = vehicleBuilderInput.parse(raw);
  const db = database();
  return db.transaction(async (tx) => {
    const [brand] = await tx.insert(manufacturer).values({ name: input.manufacturerName, slug: input.manufacturerSlug }).onConflictDoUpdate({ target: manufacturer.slug, set: { name: input.manufacturerName, active: true, archivedAt: null, updatedAt: new Date() } }).returning({ id: manufacturer.id });
    const [model] = await tx.insert(vehicleModel).values({ manufacturerId: brand.id, name: input.modelName, slug: input.modelSlug }).onConflictDoUpdate({ target: [vehicleModel.manufacturerId, vehicleModel.slug], set: { name: input.modelName, active: true, archivedAt: null, updatedAt: new Date() } }).returning({ id: vehicleModel.id });
    const [body] = await tx.insert(vehicleBody).values({ vehicleModelId: model.id, code: input.bodyCode, slug: input.bodySlug, displayName: input.bodyCode, productionYearFrom: input.productionYearFrom, productionYearTo: input.productionYearTo, description: input.description }).onConflictDoUpdate({ target: [vehicleBody.vehicleModelId, vehicleBody.slug], set: { code: input.bodyCode, displayName: input.bodyCode, productionYearFrom: input.productionYearFrom, productionYearTo: input.productionYearTo, description: input.description, active: true, archivedAt: null, updatedAt: new Date() } }).returning({ id: vehicleBody.id });
    return body;
  });
}

export async function createProductFromBuilder(raw: unknown) {
  const input = productBuilderInput.parse(raw);
  const db = database();
  return db.transaction(async (tx) => {
    const [created] = await tx.insert(product).values({ productCategoryId: input.categoryId, internalName: input.internalName, publicName: input.publicName, slug: input.slug, shortDescription: input.shortDescription, fullDescription: input.fullDescription, publicationStatus: 'draft', developmentStatus: 'active', manufacturingStatus: 'active', defaultLeadTimeMinDays: input.defaultLeadTimeMinDays, defaultLeadTimeMaxDays: input.defaultLeadTimeMaxDays }).returning({ id: product.id });
    const [variant] = await tx.insert(productVariant).values({ productId: created.id, sku: input.sku, side: input.side, madeToOrder: true, defaultProductionLeadTimeDays: input.defaultLeadTimeMaxDays }).returning({ id: productVariant.id });
    await tx.insert(productFitment).values({ productVariantId: variant.id, vehicleBodyId: input.vehicleBodyId, status: 'verified' });
    const [sellable] = await tx.insert(sellableItem).values({ itemType: 'variant', productVariantId: variant.id, active: true }).returning({ id: sellableItem.id });
    await tx.insert(stockItem).values({ stockItemType: 'individual_variant', sku: `${input.sku}-STOCK`, productVariantId: variant.id });
    await tx.insert(warehousePrice).values({ warehouseId: input.warehouseId, sellableItemId: sellable.id, amountMinor: input.basePriceMinor, status: 'active', approvedBySubject: 'catalog-builder' });
    return created;
  });
}

export async function createConfigurationGroup(productId: string, input: { code: string; internalName: string; customerTitle: string; presentationType: string; required: boolean; displayScope: string }) {
  const db = database();
  return db.transaction(async (tx) => {
    const [existingScenario] = await tx.select({ id: productConfigurationScenario.id }).from(productConfigurationScenario).where(and(eq(productConfigurationScenario.productId, productId), isNull(productConfigurationScenario.archivedAt))).orderBy(desc(productConfigurationScenario.updatedAt)).limit(1);
    const scenario = existingScenario ?? (await tx.insert(productConfigurationScenario).values({ productId, code: 'CATALOG_BUILDER', internalName: input.internalName, status: 'draft' }).returning({ id: productConfigurationScenario.id }))[0]!;
    const [lastGroup] = await tx.select({ sortOrder: productConfigurationGroup.sortOrder }).from(productConfigurationGroup).where(eq(productConfigurationGroup.productConfigurationScenarioId, scenario.id)).orderBy(desc(productConfigurationGroup.sortOrder)).limit(1);
    const groupCode = `${input.code}_GROUP_${Date.now()}`;
    await tx.insert(productConfigurationGroup).values({ productConfigurationScenarioId: scenario.id, code: groupCode, customerTitle: input.customerTitle, required: input.required, presentationType: input.presentationType, displayScope: input.displayScope, sortOrder: (lastGroup?.sortOrder ?? -1) + 1 });
    return scenario;
  });
}

export async function listConfigurationLibrary() {
  return database().select({ id: productOption.id, name: productOption.publicName, type: productOption.inputType, choiceCount: sql<number>`count(${productOptionChoice.id})` }).from(productOption).leftJoin(productOptionChoice, eq(productOptionChoice.productOptionId, productOption.id)).where(and(eq(productOption.active, true), isNull(productOption.archivedAt))).groupBy(productOption.id).orderBy(asc(productOption.sortOrder), asc(productOption.publicName));
}

export async function attachLibraryOptionToGroup(input: { productId: string; groupId: string; optionId: string }) {
  const db = database();
  return db.transaction(async (tx) => {
    const [firstChoice] = await tx.select({ id: productOptionChoice.id }).from(productOptionChoice).where(and(eq(productOptionChoice.productOptionId, input.optionId), eq(productOptionChoice.active, true), isNull(productOptionChoice.archivedAt))).orderBy(asc(productOptionChoice.sortOrder)).limit(1);
    const [last] = await tx.select({ sortOrder: productOptionAssignment.sortOrder }).from(productOptionAssignment).where(eq(productOptionAssignment.productId, input.productId)).orderBy(desc(productOptionAssignment.sortOrder)).limit(1);
    const [assignment] = await tx.insert(productOptionAssignment).values({ productId: input.productId, productOptionId: input.optionId, productConfigurationGroupId: input.groupId, defaultChoiceId: firstChoice?.id, recommendedChoiceId: firstChoice?.id, sortOrder: (last?.sortOrder ?? -1) + 1 }).onConflictDoUpdate({ target: [productOptionAssignment.productId, productOptionAssignment.productOptionId], set: { productConfigurationGroupId: input.groupId, active: true, archivedAt: null, updatedAt: new Date() } }).returning({ id: productOptionAssignment.id });
    const [lastMembership] = await tx.select({ sortOrder: productConfigurationGroupOption.sortOrder }).from(productConfigurationGroupOption).where(eq(productConfigurationGroupOption.productConfigurationGroupId, input.groupId)).orderBy(desc(productConfigurationGroupOption.sortOrder)).limit(1);
    await tx.insert(productConfigurationGroupOption).values({ productConfigurationGroupId: input.groupId, productOptionAssignmentId: assignment.id, sortOrder: (lastMembership?.sortOrder ?? -1) + 1 }).onConflictDoUpdate({ target: [productConfigurationGroupOption.productConfigurationGroupId, productConfigurationGroupOption.productOptionAssignmentId], set: { active: true, archivedAt: null, updatedAt: new Date() } });
  });
}

export async function setScenarioStatus(productId: string, status: 'draft' | 'published') {
  const db = database();
  const [scenario] = await db.select({ id: productConfigurationScenario.id }).from(productConfigurationScenario).where(and(eq(productConfigurationScenario.productId, productId), isNull(productConfigurationScenario.archivedAt))).orderBy(desc(productConfigurationScenario.updatedAt)).limit(1);
  if (!scenario) throw new Error('Сначала создайте сценарий конфигурации.');
  await db.update(productConfigurationScenario).set({ status, updatedAt: new Date() }).where(eq(productConfigurationScenario.id, scenario.id));
}

export async function resolvePublicationReadiness(productId: string): Promise<PublicationReadiness> {
  const db = database();
  const [[fitment], [variantMedia], [productLevelMedia], [price], [assignment], [scenario]] = await Promise.all([
    db.select({ id: productFitment.id }).from(productFitment).innerJoin(productVariant, eq(productFitment.productVariantId, productVariant.id)).where(and(eq(productVariant.productId, productId), isNull(productFitment.archivedAt), isNull(productVariant.archivedAt))).limit(1),
    db.select({ id: productVariantMedia.mediaAssetId }).from(productVariantMedia).innerJoin(productVariant, eq(productVariantMedia.productVariantId, productVariant.id)).where(and(eq(productVariant.productId, productId), isNull(productVariant.archivedAt))).limit(1),
    db.select({ id: productMedia.mediaAssetId }).from(productMedia).where(eq(productMedia.productId, productId)).limit(1),
    db.select({ id: warehousePrice.id }).from(warehousePrice).innerJoin(sellableItem, eq(warehousePrice.sellableItemId, sellableItem.id)).innerJoin(productVariant, eq(sellableItem.productVariantId, productVariant.id)).where(and(eq(productVariant.productId, productId), eq(warehousePrice.status, 'active'), isNull(warehousePrice.archivedAt))).limit(1),
    db.select({ id: productOptionAssignment.id }).from(productOptionAssignment).where(and(eq(productOptionAssignment.productId, productId), eq(productOptionAssignment.active, true), isNull(productOptionAssignment.archivedAt))).limit(1),
    db.select({ status: productConfigurationScenario.status }).from(productConfigurationScenario).where(and(eq(productConfigurationScenario.productId, productId), isNull(productConfigurationScenario.archivedAt))).orderBy(desc(productConfigurationScenario.updatedAt)).limit(1),
  ]);
  // Product media is canonical. Variant-specific media is deliberately not queried
  // here because publishing a family requires a product-level hero asset.
  const issues = publicationIssues({ hasFitment: Boolean(fitment), hasMedia: Boolean(variantMedia) || Boolean(productLevelMedia), hasPrice: Boolean(price), hasAssignments: Boolean(assignment), scenarioStatus: scenario?.status ?? null });
  return { issues, ready: issues.length === 0 };
}

export async function setProductPublication(productId: string, status: 'draft' | 'internal_review' | 'published' | 'archived') {
  const readiness = await resolvePublicationReadiness(productId);
  if (status === 'published' && !readiness.ready) throw new Error(readiness.issues.join(' '));
  const db = database();
  await db.update(product).set({ publicationStatus: status, active: status !== 'archived', archivedAt: status === 'archived' ? new Date() : null, updatedAt: new Date() }).where(eq(product.id, productId));
  return readiness;
}

export async function saveWarehousePrice(input: { warehouseId: string; sellableItemId: string; amountMinor: number; actor: string }) {
  const db = database();
  return db.transaction(async (tx) => {
    const now = new Date();
    await tx.update(warehousePrice).set({ status: 'superseded', validTo: now }).where(and(eq(warehousePrice.warehouseId, input.warehouseId), eq(warehousePrice.sellableItemId, input.sellableItemId), eq(warehousePrice.status, 'active'), isNull(warehousePrice.archivedAt)));
    const [created] = await tx.insert(warehousePrice).values({ warehouseId: input.warehouseId, sellableItemId: input.sellableItemId, amountMinor: input.amountMinor, status: 'active', validFrom: now, approvedBySubject: input.actor }).returning({ id: warehousePrice.id });
    return created;
  });
}

export async function registerProductMedia(productId: string, input: { objectKey: string; fileName: string; contentType: string; byteSize: number; mediaRole: string; altText: string }) {
  const db = database();
  return db.transaction(async (tx) => {
    const [asset] = await tx.insert(mediaAsset).values({ objectKey: input.objectKey, mediaType: input.contentType.startsWith('video/') ? 'video' : 'image', contentType: input.contentType, fileName: input.fileName, byteSize: input.byteSize, processingStatus: 'ready' }).returning({ id: mediaAsset.id });
    const [existing] = await tx.select({ max: sql<number>`coalesce(max(${productMedia.sortOrder}), -1)` }).from(productMedia).where(eq(productMedia.productId, productId));
    await tx.insert(productMedia).values({ productId, mediaAssetId: asset.id, mediaRole: input.mediaRole, altText: input.altText, sortOrder: Number(existing?.max ?? -1) + 1 });
    return asset;
  });
}

export async function listPricesForBuilder() {
  return database().select({ id: warehousePrice.id, amountMinor: warehousePrice.amountMinor, warehouse: warehouse.name, productName: product.publicName, sku: productVariant.sku, sellableItemId: sellableItem.id, warehouseId: warehouse.id, validFrom: warehousePrice.validFrom }).from(warehousePrice).innerJoin(warehouse, eq(warehousePrice.warehouseId, warehouse.id)).innerJoin(sellableItem, eq(warehousePrice.sellableItemId, sellableItem.id)).innerJoin(productVariant, eq(sellableItem.productVariantId, productVariant.id)).innerJoin(product, eq(productVariant.productId, product.id)).where(and(eq(warehousePrice.status, 'active'), isNull(warehousePrice.archivedAt), isNull(product.archivedAt))).orderBy(asc(product.publicName), asc(warehouse.name));
}

export async function listMediaForBuilder() {
  return database().select({ id: mediaAsset.id, fileName: mediaAsset.fileName, objectKey: mediaAsset.objectKey, contentType: mediaAsset.contentType, status: mediaAsset.processingStatus, createdAt: mediaAsset.createdAt }).from(mediaAsset).where(isNull(mediaAsset.archivedAt)).orderBy(desc(mediaAsset.createdAt));
}

export async function listPublicationProducts() {
  const db = database();
  const rows = await db.select({ id: product.id, name: product.publicName, status: product.publicationStatus, updatedAt: product.updatedAt }).from(product).where(isNull(product.archivedAt)).orderBy(asc(product.publicName));
  return Promise.all(rows.map(async (row) => ({ ...row, readiness: await resolvePublicationReadiness(row.id) })));
}

export async function searchCatalog(query: string) {
  const value = query.trim();
  if (!value) return [];
  const db = database();
  const [products, vehicles] = await Promise.all([
    db.select({ id: product.id, label: product.publicName, kind: sql<string>`'Товар'`, href: sql<string>`'/control/products/' || ${product.id}` }).from(product).where(and(isNull(product.archivedAt), sql`${product.publicName} ILIKE ${`%${value}%`}`)).limit(8),
    db.select({ id: vehicleBody.id, label: sql<string>`${manufacturer.name} || ' ' || ${vehicleModel.name} || ' ' || ${vehicleBody.code}`, kind: sql<string>`'Автомобиль'`, href: sql<string>`'/control/vehicles/' || ${vehicleBody.id}` }).from(vehicleBody).innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id)).where(and(isNull(vehicleBody.archivedAt), sql`(${manufacturer.name} || ' ' || ${vehicleModel.name} || ' ' || ${vehicleBody.code}) ILIKE ${`%${value}%`}`)).limit(8),
  ]);
  return [...products, ...vehicles];
}
