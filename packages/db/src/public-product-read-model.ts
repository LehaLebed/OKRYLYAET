import { and, eq, isNull } from 'drizzle-orm';

import { resolveBundleAvailability, resolvePriceDisplay, resolveWarehouseAvailability } from './catalog-read-model';
import { database } from './client';
import { resolveProductConfiguratorForSku } from './product-configurator-read-model';
import { bundle, bundleItem, manufacturer, product, productFitment, productVariant, sellableItem, stockItem, vehicleBody, vehicleModel, warehouse } from './schema';

export type PublicProductPage = {
  slug: string;
  itemType: 'variant' | 'bundle';
  title: string;
  side: 'left' | 'right' | 'pair';
  vehicle: { manufacturer: string; manufacturerSlug: string; model: string; modelSlug: string; body: string; bodySlug: string };
  description: string;
  availability: 'in_stock' | 'made_to_order' | 'unavailable';
  basePriceMinor: number | null;
  warehouseName: string;
  configurator: Awaited<ReturnType<typeof resolveProductConfiguratorForSku>> | null;
  relatedItems: Array<{ slug: string; label: string; selected: boolean }>;
};

export async function resolvePublicProductPage(manufacturerSlug: string, modelSlug: string, bodySlug: string, publicSlug: string, warehouseCode = 'VVO-SALES'): Promise<PublicProductPage | null> {
  const db = database();
  const [targetWarehouse, item] = await Promise.all([
    db.select({ id: warehouse.id, name: warehouse.name }).from(warehouse).where(and(eq(warehouse.code, warehouseCode), eq(warehouse.active, true), isNull(warehouse.archivedAt))).limit(1).then(([row]) => row ?? null),
    db.select({ id: sellableItem.id, itemType: sellableItem.itemType, variantId: sellableItem.productVariantId, bundleId: sellableItem.bundleId }).from(sellableItem).where(and(eq(sellableItem.publicSlug, publicSlug), eq(sellableItem.active, true), isNull(sellableItem.archivedAt))).limit(1).then(([row]) => row ?? null),
  ]);
  if (!targetWarehouse || !item) return null;

  const vehicleWhere = and(eq(manufacturer.slug, manufacturerSlug), eq(vehicleModel.slug, modelSlug), eq(vehicleBody.slug, bodySlug));
  const relatedItems = [
    { slug: 'front-left-fender', label: 'Левое' },
    { slug: 'front-right-fender', label: 'Правое' },
    { slug: 'front-fender-pair', label: 'Комплект' },
  ].map((related) => ({ ...related, selected: related.slug === publicSlug }));

  if (item.itemType === 'variant' && item.variantId) {
    const [record] = await db.select({ sku: productVariant.sku, side: productVariant.side, productName: product.publicName, madeToOrder: productVariant.madeToOrder, stockItemId: stockItem.id, manufacturer: manufacturer.name, model: vehicleModel.name, body: vehicleBody.code })
      .from(productVariant).innerJoin(product, eq(productVariant.productId, product.id)).innerJoin(stockItem, eq(stockItem.productVariantId, productVariant.id)).innerJoin(productFitment, eq(productFitment.productVariantId, productVariant.id)).innerJoin(vehicleBody, eq(productFitment.vehicleBodyId, vehicleBody.id)).innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id))
      .where(and(eq(productVariant.id, item.variantId), vehicleWhere, eq(productFitment.status, 'verified'), eq(productVariant.active, true), isNull(productVariant.archivedAt), eq(product.publicationStatus, 'published'), isNull(product.archivedAt))).limit(1);
    if (!record || (record.side !== 'left' && record.side !== 'right')) return null;
    const [price, stock, configurator] = await Promise.all([resolvePriceDisplay(item.id, targetWarehouse.id), resolveWarehouseAvailability(record.stockItemId, targetWarehouse.id), resolveProductConfiguratorForSku(record.sku, warehouseCode)]);
    return { slug: publicSlug, itemType: 'variant', title: `Переднее ${record.side === 'left' ? 'левое' : 'правое'} крыло`, side: record.side, vehicle: { manufacturer: record.manufacturer, manufacturerSlug, model: record.model, modelSlug, body: record.body, bodySlug }, description: 'Стеклопластиковое крыло для замены штатной детали. Подготовку можно выбрать ниже.', availability: stock.availableQuantity > 0 ? 'in_stock' : record.madeToOrder ? 'made_to_order' : 'unavailable', basePriceMinor: price?.amountMinor ?? null, warehouseName: targetWarehouse.name, configurator, relatedItems };
  }

  if (!item.bundleId) return null;
  const rows = await db.select({ variantId: bundleItem.productVariantId, manufacturer: manufacturer.name, model: vehicleModel.name, body: vehicleBody.code })
    .from(bundleItem).innerJoin(productFitment, eq(productFitment.productVariantId, bundleItem.productVariantId)).innerJoin(vehicleBody, eq(productFitment.vehicleBodyId, vehicleBody.id)).innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id))
    .where(and(eq(bundleItem.bundleId, item.bundleId), vehicleWhere, eq(productFitment.status, 'verified')));
  if (rows.length < 2) return null;
  const [price, availability] = await Promise.all([resolvePriceDisplay(item.id, targetWarehouse.id), resolveBundleAvailability(item.bundleId, targetWarehouse.id)]);
  const [leftVariant] = await db.select({ sku: productVariant.sku }).from(bundleItem).innerJoin(productVariant, eq(bundleItem.productVariantId, productVariant.id)).where(and(eq(bundleItem.bundleId, item.bundleId), eq(productVariant.side, 'left'))).limit(1);
  const configurator = leftVariant ? await resolveProductConfiguratorForSku(leftVariant.sku, warehouseCode) : null;
  const first = rows[0]!;
  return { slug: publicSlug, itemType: 'bundle', title: 'Комплект передних крыльев', side: 'pair', vehicle: { manufacturer: first.manufacturer, manufacturerSlug, model: first.model, modelSlug, body: first.body, bodySlug }, description: 'Комплект из левого и правого крыла. Базовая цена учитывает комплектную покупку.', availability: availability.fulfillment === 'shortage' ? 'made_to_order' : 'in_stock', basePriceMinor: price?.amountMinor ?? null, warehouseName: targetWarehouse.name, configurator: configurator ? { ...configurator, basePriceMinor: price?.amountMinor ?? null } : null, relatedItems };
}
