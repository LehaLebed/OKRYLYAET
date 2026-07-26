import { and, asc, eq, gt, isNull, lte, or } from 'drizzle-orm';

import { database } from './client';
import {
  bundle,
  bundleItem,
  inventoryBalance,
  product,
  productCategory,
  productFitment,
  productFitmentAttributeValue,
  productVariant,
  sellableItem,
  shippingProfile,
  stockItem,
  vehicleBody,
  vehicleModel,
  manufacturer,
  warehouse,
  warehousePrice,
  fitmentAttributeDefinition,
  fitmentAttributeValue,
} from './schema';

export type CatalogProductPreview = {
  title: string;
  note: string;
  publicSlug: string;
  itemType: 'variant' | 'bundle';
  availability: 'in_stock' | 'made_to_order' | 'unavailable';
  priceMinor: number | null;
};

export async function resolveVehicleProductPreviews(manufacturerSlug: string, modelSlug: string, bodySlug: string, warehouseCode = 'VVO-SALES'): Promise<CatalogProductPreview[]> {
  const db = database();
  const [targetWarehouse] = await db.select({ id: warehouse.id }).from(warehouse)
    .where(and(eq(warehouse.code, warehouseCode), eq(warehouse.active, true), isNull(warehouse.archivedAt))).limit(1);
  if (!targetWarehouse) return [];
  const variants = await db.select({ title: product.publicName, side: productVariant.side, madeToOrder: productVariant.madeToOrder, sellableId: sellableItem.id, publicSlug: sellableItem.publicSlug, stockItemId: stockItem.id })
    .from(productFitment)
    .innerJoin(productVariant, eq(productFitment.productVariantId, productVariant.id))
    .innerJoin(product, eq(productVariant.productId, product.id))
    .innerJoin(sellableItem, eq(sellableItem.productVariantId, productVariant.id))
    .innerJoin(stockItem, eq(stockItem.productVariantId, productVariant.id))
    .innerJoin(vehicleBody, eq(productFitment.vehicleBodyId, vehicleBody.id))
    .innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id))
    .innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id))
    .where(and(eq(manufacturer.slug, manufacturerSlug), eq(vehicleModel.slug, modelSlug), eq(vehicleBody.slug, bodySlug), eq(productFitment.status, 'verified'), eq(productVariant.active, true), isNull(productVariant.archivedAt), eq(sellableItem.active, true), isNull(sellableItem.archivedAt), eq(product.publicationStatus, 'published'), isNull(product.archivedAt)))
    .orderBy(asc(productVariant.side));
  const variantPreviews = await Promise.all(variants.filter((row) => row.publicSlug !== null).map(async (row) => {
    const [price, availability] = await Promise.all([resolvePriceDisplay(row.sellableId, targetWarehouse.id), resolveWarehouseAvailability(row.stockItemId, targetWarehouse.id)]);
    const inStock = availability.availableQuantity > 0;
    return { title: `Переднее ${row.side === 'left' ? 'левое' : 'правое'} крыло`, publicSlug: row.publicSlug!, itemType: 'variant' as const, priceMinor: price?.amountMinor ?? null, availability: inStock ? 'in_stock' as const : row.madeToOrder ? 'made_to_order' as const : 'unavailable' as const, note: inStock ? 'Можно подготовить под комплектацию автомобиля.' : row.madeToOrder ? 'Изготовим после согласования конфигурации.' : 'Доступность уточним перед заказом.' };
  }));
  const bundleRows = await db.select({ id: bundle.id, name: bundle.name, sellableId: sellableItem.id, publicSlug: sellableItem.publicSlug })
    .from(bundle)
    .innerJoin(sellableItem, eq(sellableItem.bundleId, bundle.id))
    .innerJoin(bundleItem, eq(bundleItem.bundleId, bundle.id))
    .innerJoin(productFitment, eq(productFitment.productVariantId, bundleItem.productVariantId))
    .innerJoin(vehicleBody, eq(productFitment.vehicleBodyId, vehicleBody.id))
    .innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id))
    .innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id))
    .where(and(eq(manufacturer.slug, manufacturerSlug), eq(vehicleModel.slug, modelSlug), eq(vehicleBody.slug, bodySlug), eq(productFitment.status, 'verified'), eq(bundle.status, 'active'), eq(bundle.active, true), isNull(bundle.archivedAt), eq(sellableItem.active, true), isNull(sellableItem.archivedAt)));
  const bundlePreviews = await Promise.all([...new Map(bundleRows.map((row) => [row.id, row])).values()].filter((row) => row.publicSlug !== null).map(async (row) => {
    const [price, availability] = await Promise.all([resolvePriceDisplay(row.sellableId, targetWarehouse.id), resolveBundleAvailability(row.id, targetWarehouse.id)]);
    const inStock = availability.fulfillment !== 'shortage';
    return { title: 'Комплект передних крыльев', publicSlug: row.publicSlug!, itemType: 'bundle' as const, priceMinor: price?.amountMinor ?? null, availability: inStock ? 'in_stock' as const : 'made_to_order' as const, note: inStock ? 'Комплект: готовая упаковка или две совместимые детали.' : 'Комплект можно изготовить после согласования.' };
  }));
  return [...variantPreviews, ...bundlePreviews];
}

export async function resolveVariantSelection(productId: string) {
  const db = database();
  return db.select({ id: productVariant.id, sku: productVariant.sku, side: productVariant.side, madeToOrder: productVariant.madeToOrder })
    .from(productVariant).where(and(eq(productVariant.productId, productId), eq(productVariant.active, true), isNull(productVariant.archivedAt))).orderBy(asc(productVariant.side));
}

/** A product detail projection. It deliberately exposes only catalog facts, not warehouse or channel internals. */
export async function resolveProductDetail(categorySlug: string, productSlug: string) {
  const db = database();
  const [record] = await db.select({
    id: product.id,
    internalName: product.internalName,
    publicName: product.publicName,
    slug: product.slug,
    shortDescription: product.shortDescription,
    fullDescription: product.fullDescription,
    categoryName: productCategory.name,
    categorySlug: productCategory.slug,
  }).from(product)
    .innerJoin(productCategory, eq(product.productCategoryId, productCategory.id))
    .where(and(eq(productCategory.slug, categorySlug), eq(product.slug, productSlug), eq(product.publicationStatus, 'published'), isNull(product.archivedAt)))
    .limit(1);
  if (!record) return null;
  return { ...record, variants: await resolveVariantSelection(record.id) };
}

export async function resolveWarehouseAvailability(stockItemId: string, warehouseId: string) {
  const db = database();
  const [balance] = await db.select({ onHand: inventoryBalance.onHandQuantity, reserved: inventoryBalance.reservedQuantity, available: inventoryBalance.onHandQuantity }).from(inventoryBalance).where(and(eq(inventoryBalance.stockItemId, stockItemId), eq(inventoryBalance.warehouseId, warehouseId))).limit(1);
  if (!balance) return { onHandQuantity: 0, reservedQuantity: 0, availableQuantity: 0, status: 'unavailable' as const };
  const availableQuantity = balance.onHand - balance.reserved;
  return { onHandQuantity: balance.onHand, reservedQuantity: balance.reserved, availableQuantity, status: availableQuantity > 0 ? 'in_stock' as const : 'out_of_stock' as const };
}

export async function resolvePriceDisplay(sellableItemId: string, warehouseId: string, at = new Date()) {
  const db = database();
  const [price] = await db.select({ amountMinor: warehousePrice.amountMinor, compareAtAmountMinor: warehousePrice.compareAtAmountMinor, currency: warehousePrice.currency }).from(warehousePrice).where(and(eq(warehousePrice.sellableItemId, sellableItemId), eq(warehousePrice.warehouseId, warehouseId), eq(warehousePrice.status, 'active'), isNull(warehousePrice.archivedAt), lte(warehousePrice.validFrom, at), or(isNull(warehousePrice.validTo), gt(warehousePrice.validTo, at)))).orderBy(asc(warehousePrice.validFrom)).limit(1);
  return price ?? null;
}

export async function resolveBundleAvailability(bundleId: string, warehouseId: string) {
  const db = database();
  const [prepacked] = await db.select({ stockItemId: stockItem.id }).from(stockItem).where(and(eq(stockItem.bundleId, bundleId), eq(stockItem.stockItemType, 'prepacked_bundle'))).limit(1);
  if (prepacked) {
    const availability = await resolveWarehouseAvailability(prepacked.stockItemId, warehouseId);
    if (availability.availableQuantity > 0) return { fulfillment: 'prepacked_bundle' as const, availability };
  }
  const components = await db.select({ stockItemId: stockItem.id, quantity: bundleItem.quantity }).from(bundleItem).innerJoin(stockItem, eq(stockItem.productVariantId, bundleItem.productVariantId)).where(eq(bundleItem.bundleId, bundleId));
  const componentAvailability = await Promise.all(components.map(async (component) => ({ ...component, availability: await resolveWarehouseAvailability(component.stockItemId, warehouseId) })));
  return { fulfillment: componentAvailability.every((component) => component.availability.availableQuantity >= component.quantity) ? 'loose_components' as const : 'shortage' as const, components: componentAvailability };
}

export async function resolveShippingProfileReadiness(productVariantId: string, warehouseId: string) {
  const db = database();
  const [profile] = await db.select({ id: shippingProfile.id, status: shippingProfile.status, packageCount: shippingProfile.packageCount }).from(shippingProfile).where(and(eq(shippingProfile.productVariantId, productVariantId), eq(shippingProfile.warehouseId, warehouseId), or(eq(shippingProfile.status, 'estimated'), eq(shippingProfile.status, 'verified')), isNull(shippingProfile.archivedAt))).orderBy(asc(shippingProfile.revision)).limit(1);
  return profile ? { ready: true, ...profile } : { ready: false };
}

/** Only values explicitly attached to this variant's fitment are returned as public catalog filters. */
export async function resolveRelevantFitmentFilters(productVariantId: string, vehicleBodyId: string) {
  const db = database();
  return db.select({
    definition: fitmentAttributeDefinition.code,
    definitionLabel: fitmentAttributeDefinition.name,
    value: fitmentAttributeValue.code,
    valueLabel: fitmentAttributeValue.name,
  }).from(productFitment)
    .innerJoin(productFitmentAttributeValue, eq(productFitmentAttributeValue.productFitmentId, productFitment.id))
    .innerJoin(fitmentAttributeValue, eq(productFitmentAttributeValue.fitmentAttributeValueId, fitmentAttributeValue.id))
    .innerJoin(fitmentAttributeDefinition, eq(fitmentAttributeValue.definitionId, fitmentAttributeDefinition.id))
    .where(and(eq(productFitment.productVariantId, productVariantId), eq(productFitment.vehicleBodyId, vehicleBodyId), eq(productFitment.status, 'verified'), isNull(productFitment.archivedAt)))
    .orderBy(asc(fitmentAttributeDefinition.sortOrder), asc(fitmentAttributeValue.sortOrder));
}

export async function resolveBundleShippingProfileReadiness(bundleId: string, warehouseId: string) {
  const db = database();
  const [profile] = await db.select({ id: shippingProfile.id, status: shippingProfile.status, packageCount: shippingProfile.packageCount, fulfillmentForm: shippingProfile.fulfillmentForm }).from(shippingProfile)
    .where(and(eq(shippingProfile.bundleId, bundleId), eq(shippingProfile.warehouseId, warehouseId), or(eq(shippingProfile.status, 'estimated'), eq(shippingProfile.status, 'verified')), isNull(shippingProfile.archivedAt)))
    .orderBy(asc(shippingProfile.revision)).limit(1);
  return profile ? { ready: true, ...profile } : { ready: false };
}

export async function resolveSalesChannelExportRecord(sellableItemId: string, warehouseId: string) {
  const db = database();
  const [sellable] = await db.select({ itemType: sellableItem.itemType, productVariantId: sellableItem.productVariantId, bundleId: sellableItem.bundleId }).from(sellableItem).where(eq(sellableItem.id, sellableItemId)).limit(1);
  if (!sellable) return null;
  if (sellable.itemType === 'bundle' && sellable.bundleId) {
    const [bundleRecord] = await db.select({ code: bundle.code, name: bundle.name, description: bundle.description, slug: bundle.slug }).from(bundle).where(eq(bundle.id, sellable.bundleId)).limit(1);
    if (!bundleRecord) return null;
    const price = await resolvePriceDisplay(sellableItemId, warehouseId);
    if (!price) return null;
    const availability = await resolveBundleAvailability(sellable.bundleId, warehouseId);
    const quantity = availability.fulfillment === 'prepacked_bundle'
      ? availability.availability.availableQuantity
      : availability.fulfillment === 'loose_components'
        ? Math.min(...availability.components.map((component) => Math.floor(component.availability.availableQuantity / component.quantity)))
        : 0;
    return { internalItemId: sellableItemId, sku: bundleRecord.code, title: bundleRecord.name, description: bundleRecord.description ?? '', priceMinor: price.amountMinor, currency: 'RUB' as const, quantity, availabilityStatus: quantity > 0 ? 'in_stock' as const : 'made_to_order' as const, condition: 'new' as const, imageUrls: [], warehouse: warehouseId, canonicalProductUrl: `/catalog/bundles/${bundleRecord.slug}` };
  }
  const [item] = await db.select({ sellableItemId: sellableItem.id, sku: productVariant.sku, title: product.publicName, description: product.shortDescription, variantId: productVariant.id, madeToOrder: productVariant.madeToOrder, stockItemId: stockItem.id }).from(sellableItem).innerJoin(productVariant, eq(sellableItem.productVariantId, productVariant.id)).innerJoin(product, eq(productVariant.productId, product.id)).innerJoin(stockItem, eq(stockItem.productVariantId, productVariant.id)).where(eq(sellableItem.id, sellableItemId)).limit(1);
  if (!item) return null;
  const price = await resolvePriceDisplay(sellableItemId, warehouseId);
  if (!price) return null;
  const availability = await resolveWarehouseAvailability(item.stockItemId, warehouseId);
  return { internalItemId: item.sellableItemId, sku: item.sku, title: item.title, description: item.description ?? '', priceMinor: price.amountMinor, currency: 'RUB' as const, quantity: availability.availableQuantity, availabilityStatus: availability.availableQuantity > 0 ? 'in_stock' as const : item.madeToOrder ? 'made_to_order' as const : 'out_of_stock' as const, condition: 'new' as const, imageUrls: [], warehouse: warehouseId, canonicalProductUrl: `/catalog/${item.sku.toLowerCase()}` };
}

/** Development-only query for export previews. Channel adapters receive these records, never catalog tables. */
export async function resolveWarehouseSalesChannelPreview(warehouseCode: string, at = new Date()) {
  const db = database();
  const [targetWarehouse] = await db.select({ id: warehouse.id, code: warehouse.code }).from(warehouse)
    .where(and(eq(warehouse.code, warehouseCode), eq(warehouse.active, true), isNull(warehouse.archivedAt))).limit(1);
  if (!targetWarehouse) return null;
  const rows = await db.select({ sellableItemId: warehousePrice.sellableItemId }).from(warehousePrice)
    .where(and(eq(warehousePrice.warehouseId, targetWarehouse.id), eq(warehousePrice.status, 'active'), isNull(warehousePrice.archivedAt), lte(warehousePrice.validFrom, at), or(isNull(warehousePrice.validTo), gt(warehousePrice.validTo, at))));
  const records = (await Promise.all(rows.map((row) => resolveSalesChannelExportRecord(row.sellableItemId, targetWarehouse.id)))).filter((record): record is NonNullable<typeof record> => record !== null);
  return { warehouse: targetWarehouse, records };
}
