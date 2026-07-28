import { and, eq, isNull } from 'drizzle-orm';

import { resolveBundleAvailability, resolvePriceDisplay, resolveWarehouseAvailability } from './catalog-read-model';
import { database } from './client';
import { resolveProductConfiguratorForSku } from './product-configurator-read-model';
import { bundle, bundleItem, manufacturer, product, productFitment, productVariant, sellableItem, stockItem, vehicleBody, vehicleModel, warehouse } from './schema';

export type PublicProductPage = {
  slug: string;
  itemType: 'variant' | 'bundle';
  title: string;
  side: 'left' | 'right' | 'none' | 'pair';
  vehicle: { manufacturer: string; manufacturerSlug: string; model: string; modelSlug: string; body: string; bodySlug: string };
  description: string;
  availability: 'in_stock' | 'made_to_order' | 'unavailable';
  basePriceMinor: number | null;
  warehouseName: string;
  configurator: Awaited<ReturnType<typeof resolveProductConfiguratorForSku>> | null;
  relatedItems: Array<{ slug: string; label: string; selected: boolean }>;
};

async function resolveRelatedPublicItems(productId: string, selectedSlug: string) {
  const db = database();
  const [variants, bundles] = await Promise.all([
    db.select({ slug: sellableItem.publicSlug, side: productVariant.side })
      .from(sellableItem)
      .innerJoin(productVariant, eq(sellableItem.productVariantId, productVariant.id))
      .where(and(eq(productVariant.productId, productId), eq(sellableItem.active, true), isNull(sellableItem.archivedAt), isNull(productVariant.archivedAt))),
    db.select({ slug: sellableItem.publicSlug, name: bundle.name })
      .from(sellableItem)
      .innerJoin(bundle, eq(sellableItem.bundleId, bundle.id))
      .innerJoin(bundleItem, eq(bundleItem.bundleId, bundle.id))
      .innerJoin(productVariant, eq(bundleItem.productVariantId, productVariant.id))
      .where(and(eq(productVariant.productId, productId), eq(sellableItem.active, true), isNull(sellableItem.archivedAt), isNull(bundle.archivedAt)))
      .groupBy(sellableItem.id, bundle.name),
  ]);
  const components = variants.filter((row) => row.slug).sort((left, right) => ({ left: 0, right: 1, none: 2 }[left.side] ?? 3) - ({ left: 0, right: 1, none: 2 }[right.side] ?? 3))
    .map((row) => ({ slug: row.slug!, label: row.side === 'left' ? 'Левое' : row.side === 'right' ? 'Правое' : 'Деталь', selected: row.slug === selectedSlug }));
  return [...components, ...bundles.filter((row) => row.slug).map((row) => ({ slug: row.slug!, label: row.name, selected: row.slug === selectedSlug }))];
}

export async function resolvePublicProductPage(manufacturerSlug: string, modelSlug: string, bodySlug: string, publicSlug: string, warehouseCode = 'VVO-SALES'): Promise<PublicProductPage | null> {
  const db = database();
  const [targetWarehouse, item] = await Promise.all([
    db.select({ id: warehouse.id, name: warehouse.name }).from(warehouse).where(and(eq(warehouse.code, warehouseCode), eq(warehouse.active, true), isNull(warehouse.archivedAt))).limit(1).then(([row]) => row ?? null),
    db.select({ id: sellableItem.id, itemType: sellableItem.itemType, variantId: sellableItem.productVariantId, bundleId: sellableItem.bundleId }).from(sellableItem).where(and(eq(sellableItem.publicSlug, publicSlug), eq(sellableItem.active, true), isNull(sellableItem.archivedAt))).limit(1).then(([row]) => row ?? null),
  ]);
  if (!targetWarehouse || !item) return null;

  const vehicleWhere = and(eq(manufacturer.slug, manufacturerSlug), eq(vehicleModel.slug, modelSlug), eq(vehicleBody.slug, bodySlug));
  if (item.itemType === 'variant' && item.variantId) {
    const [record] = await db.select({ productId: product.id, sku: productVariant.sku, side: productVariant.side, productName: product.publicName, shortDescription: product.shortDescription, fullDescription: product.fullDescription, madeToOrder: productVariant.madeToOrder, stockItemId: stockItem.id, manufacturer: manufacturer.name, model: vehicleModel.name, body: vehicleBody.code })
      .from(productVariant).innerJoin(product, eq(productVariant.productId, product.id)).innerJoin(stockItem, eq(stockItem.productVariantId, productVariant.id)).innerJoin(productFitment, eq(productFitment.productVariantId, productVariant.id)).innerJoin(vehicleBody, eq(productFitment.vehicleBodyId, vehicleBody.id)).innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id))
      .where(and(eq(productVariant.id, item.variantId), vehicleWhere, eq(productFitment.status, 'verified'), eq(productVariant.active, true), isNull(productVariant.archivedAt), eq(product.publicationStatus, 'published'), isNull(product.archivedAt))).limit(1);
    if (!record || !['left', 'right', 'none'].includes(record.side)) return null;
    const [price, stock, configurator] = await Promise.all([resolvePriceDisplay(item.id, targetWarehouse.id), resolveWarehouseAvailability(record.stockItemId, targetWarehouse.id), resolveProductConfiguratorForSku(record.sku, warehouseCode)]);
    const relatedItems = await resolveRelatedPublicItems(record.productId, publicSlug);
    return { slug: publicSlug, itemType: 'variant', title: record.productName, side: record.side as 'left' | 'right' | 'none', vehicle: { manufacturer: record.manufacturer, manufacturerSlug, model: record.model, modelSlug, body: record.body, bodySlug }, description: record.fullDescription ?? record.shortDescription ?? 'Описание изделия появится после публикации контента.', availability: stock.availableQuantity > 0 ? 'in_stock' : record.madeToOrder ? 'made_to_order' : 'unavailable', basePriceMinor: price?.amountMinor ?? null, warehouseName: targetWarehouse.name, configurator, relatedItems };
  }

  if (!item.bundleId) return null;
  const rows = await db.select({ variantId: bundleItem.productVariantId, manufacturer: manufacturer.name, model: vehicleModel.name, body: vehicleBody.code })
    .from(bundleItem).innerJoin(productFitment, eq(productFitment.productVariantId, bundleItem.productVariantId)).innerJoin(vehicleBody, eq(productFitment.vehicleBodyId, vehicleBody.id)).innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id))
    .where(and(eq(bundleItem.bundleId, item.bundleId), vehicleWhere, eq(productFitment.status, 'verified')));
  if (rows.length < 2) return null;
  const [price, availability] = await Promise.all([resolvePriceDisplay(item.id, targetWarehouse.id), resolveBundleAvailability(item.bundleId, targetWarehouse.id)]);
  const [leftVariant] = await db.select({ sku: productVariant.sku, productId: productVariant.productId }).from(bundleItem).innerJoin(productVariant, eq(bundleItem.productVariantId, productVariant.id)).where(and(eq(bundleItem.bundleId, item.bundleId), eq(productVariant.side, 'left'))).limit(1);
  const configurator = leftVariant ? await resolveProductConfiguratorForSku(leftVariant.sku, warehouseCode) : null;
  const [bundleRecord] = await db.select({ name: bundle.name }).from(bundle).where(eq(bundle.id, item.bundleId)).limit(1);
  const first = rows[0]!;
  const relatedItems = leftVariant ? await resolveRelatedPublicItems(leftVariant.productId, publicSlug) : [{ slug: publicSlug, label: bundleRecord?.name ?? 'Комплект', selected: true }];
  return { slug: publicSlug, itemType: 'bundle', title: bundleRecord?.name ?? 'Комплект', side: 'pair', vehicle: { manufacturer: first.manufacturer, manufacturerSlug, model: first.model, modelSlug, body: first.body, bodySlug }, description: 'Комплект из совместимых физических деталей.', availability: availability.fulfillment === 'shortage' ? 'made_to_order' : 'in_stock', basePriceMinor: price?.amountMinor ?? null, warehouseName: targetWarehouse.name, configurator: configurator ? { ...configurator, basePriceMinor: price?.amountMinor ?? null } : null, relatedItems };
}
