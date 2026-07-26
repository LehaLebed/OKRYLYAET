import { and, asc, eq, isNull, sql } from 'drizzle-orm';

import { database } from './client';
import { bundle, bundleItem, inventoryBalance, mediaAsset, mold, product, productConfigurationGroup, productConfigurationScenario, productOptionAssignment, productProductionOperation, productVariant, productMedia, productVariantMedia, productVariantMold, productionOperation, sellableItem, stockItem, warehouse, warehousePrice } from './schema';

export const mediaRoles = ['MAIN_PRODUCT', 'ON_VEHICLE', 'WHITE_GELCOAT', 'BLACK_GELCOAT', 'INNER_STRUCTURE', 'FIBERGLASS', 'REINFORCEMENT', 'MOUNTING_HOLES', 'ANTENNA_OPENING', 'SIDE_REPEATER', 'MIRROR_INSERT', 'PACKAGING', 'PAIR', 'VIDEO', '360_VIEW'] as const;

export async function listProductsForWorkspace() {
  return database().select({ id: product.id, publicName: product.publicName, publicationStatus: product.publicationStatus, updatedAt: product.updatedAt }).from(product).where(isNull(product.archivedAt)).orderBy(asc(product.publicName));
}

export async function resolveProductWorkspace(productId: string) {
  const db = database();
  const [item] = await db.select({ id: product.id, publicName: product.publicName, shortDescription: product.shortDescription, fullDescription: product.fullDescription, seoTitle: product.seoTitle, seoDescription: product.seoDescription, compatibilityText: product.compatibilityText, faqContent: product.faqContent, publicationStatus: product.publicationStatus, defaultLeadTimeMinDays: product.defaultLeadTimeMinDays, defaultLeadTimeMaxDays: product.defaultLeadTimeMaxDays, updatedAt: product.updatedAt }).from(product).where(and(eq(product.id, productId), isNull(product.archivedAt))).limit(1);
  if (!item) return null;
  const variants = await db.select({ id: productVariant.id, sku: productVariant.sku, side: productVariant.side, madeToOrder: productVariant.madeToOrder, manufacturingNotes: productVariant.manufacturingNotes }).from(productVariant).where(and(eq(productVariant.productId, productId), isNull(productVariant.archivedAt))).orderBy(asc(productVariant.side));
  const variantIds = variants.map((variant) => variant.id);
  const [prices, inventory, groups, operationRows, variantMediaRows, productMediaRows, moldRows, bundles] = await Promise.all([
    db.select({ amountMinor: warehousePrice.amountMinor, currency: warehousePrice.currency, warehouseName: warehouse.name, sellableId: sellableItem.id }).from(warehousePrice).innerJoin(warehouse, eq(warehousePrice.warehouseId, warehouse.id)).innerJoin(sellableItem, eq(warehousePrice.sellableItemId, sellableItem.id)).where(and(eq(warehousePrice.status, 'active'), isNull(warehousePrice.archivedAt), sql`${sellableItem.productVariantId} IN (${sql.join(variantIds.map((id) => sql`${id}`), sql`, `)})`)),
    variantIds.length ? db.select({ onHand: inventoryBalance.onHandQuantity, reserved: inventoryBalance.reservedQuantity }).from(inventoryBalance).innerJoin(stockItem, eq(inventoryBalance.stockItemId, stockItem.id)).where(sql`${stockItem.productVariantId} IN (${sql.join(variantIds.map((id) => sql`${id}`), sql`, `)})`) : Promise.resolve([]),
    db.select({ id: productConfigurationGroup.id, title: productConfigurationGroup.customerTitle, presentation: productConfigurationGroup.presentationType, active: productConfigurationGroup.active }).from(productConfigurationGroup).innerJoin(productConfigurationScenario, eq(productConfigurationGroup.productConfigurationScenarioId, productConfigurationScenario.id)).where(and(eq(productConfigurationScenario.productId, productId), isNull(productConfigurationScenario.archivedAt), isNull(productConfigurationGroup.archivedAt))).orderBy(asc(productConfigurationGroup.sortOrder)),
    db.select({ title: productionOperation.internalTitle, stage: productionOperation.productionStage, sortOrder: productProductionOperation.sortOrder }).from(productProductionOperation).innerJoin(productionOperation, eq(productProductionOperation.productionOperationId, productionOperation.id)).where(and(eq(productProductionOperation.productId, productId), eq(productProductionOperation.active, true), isNull(productProductionOperation.archivedAt))).orderBy(asc(productProductionOperation.sortOrder)),
    variantIds.length ? db.select({ id: mediaAsset.id, fileName: mediaAsset.fileName, mediaType: mediaAsset.mediaType, role: productVariantMedia.mediaRole, sortOrder: productVariantMedia.sortOrder }).from(productVariantMedia).innerJoin(mediaAsset, eq(productVariantMedia.mediaAssetId, mediaAsset.id)).where(sql`${productVariantMedia.productVariantId} IN (${sql.join(variantIds.map((id) => sql`${id}`), sql`, `)})`).orderBy(asc(productVariantMedia.sortOrder)) : Promise.resolve([]),
    db.select({ id: mediaAsset.id, fileName: mediaAsset.fileName, mediaType: mediaAsset.mediaType, role: productMedia.mediaRole, sortOrder: productMedia.sortOrder }).from(productMedia).innerJoin(mediaAsset, eq(productMedia.mediaAssetId, mediaAsset.id)).where(eq(productMedia.productId, productId)).orderBy(asc(productMedia.sortOrder)),
    variantIds.length ? db.select({ name: mold.name, code: mold.code }).from(productVariantMold).innerJoin(mold, eq(productVariantMold.moldId, mold.id)).where(and(eq(productVariantMold.active, true), sql`${productVariantMold.productVariantId} IN (${sql.join(variantIds.map((id) => sql`${id}`), sql`, `)})`)) : Promise.resolve([]),
    db.select({ name: bundle.name, status: bundle.status }).from(bundle).innerJoin(bundleItem, eq(bundleItem.bundleId, bundle.id)).innerJoin(productVariant, eq(bundleItem.productVariantId, productVariant.id)).where(and(eq(productVariant.productId, productId), isNull(bundle.archivedAt))).groupBy(bundle.id),
  ]);
  return { item, variants, prices, inventory: { onHand: inventory.reduce((sum, row) => sum + row.onHand, 0), reserved: inventory.reduce((sum, row) => sum + row.reserved, 0) }, groups, operations: operationRows, media: [...productMediaRows, ...variantMediaRows], molds: moldRows, bundles };
}

export async function updateProductWorkspaceContent(productId: string, content: { publicName: string; shortDescription: string | null; fullDescription: string | null; seoTitle: string | null; seoDescription: string | null; compatibilityText: string | null; faqContent: string | null }) {
  const db = database();
  const [updated] = await db.update(product).set({ ...content, updatedAt: new Date() }).where(and(eq(product.id, productId), isNull(product.archivedAt))).returning({ id: product.id });
  return updated ?? null;
}
