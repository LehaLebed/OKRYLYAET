import { and, asc, eq, gt, isNull, lte, or, sql } from 'drizzle-orm';

import { database } from './client';
import {
  inventoryBalance,
  manufacturer,
  product,
  productCategory,
  productConfigurationScenario,
  productFitment,
  productVariant,
  sellableItem,
  stockItem,
  vehicleBody,
  vehicleBodyAlias,
  vehicleBodyCompatibility,
  vehicleModel,
  vehicleOemReference,
  warehouse,
  warehousePrice,
} from './schema';

export type CatalogIntelligenceRow = {
  id: string; name: string; sku: string; side: string; publicationStatus: string; catalogStatus: 'published' | 'draft' | 'archived'; category: string;
  manufacturer: string | null; model: string | null; body: string | null; leadTime: string;
  aliases: string[]; oemNumbers: string[]; compatibleBodies: string[];
  priceMinor: number | null; inventory: number; configurationCount: number; warehouse: string | null;
};

/** Control-side projection. Catalog facts remain owned by their existing modules. */
export async function listCatalogIntelligence(): Promise<CatalogIntelligenceRow[]> {
  const db = database();
  const now = new Date();
  const rows = await db.select({
    id: product.id, name: product.publicName, sku: productVariant.sku, side: productVariant.side,
    publicationStatus: product.publicationStatus, archivedAt: product.archivedAt, category: productCategory.name,
    manufacturer: manufacturer.name, model: vehicleModel.name, body: vehicleBody.code,
    minDays: product.defaultLeadTimeMinDays, maxDays: product.defaultLeadTimeMaxDays,
    warehouse: warehouse.name, priceMinor: warehousePrice.amountMinor,
    inventory: sql<number>`coalesce(${inventoryBalance.onHandQuantity} - ${inventoryBalance.reservedQuantity}, 0)`,
    configurationCount: sql<number>`(SELECT count(*) FROM product_configuration_scenario pcs WHERE pcs.product_id = ${product.id} AND pcs.status = 'published' AND pcs.archived_at IS NULL)`,
    aliases: sql<string>`coalesce((SELECT string_agg(vba.value, '|||' ORDER BY vba.sort_order) FROM vehicle_body_alias vba WHERE vba.vehicle_body_id = ${vehicleBody.id} AND vba.active = true AND vba.archived_at IS NULL), '')`,
    oemNumbers: sql<string>`coalesce((SELECT string_agg(vor.oem_number, '|||' ORDER BY vor.sort_order) FROM vehicle_oem_reference vor WHERE vor.vehicle_body_id = ${vehicleBody.id} AND vor.active = true AND vor.archived_at IS NULL), '')`,
    compatibleBodies: sql<string>`coalesce((SELECT string_agg(DISTINCT vb.code, '|||' ORDER BY vb.code) FROM vehicle_body_compatibility vbc INNER JOIN vehicle_body vb ON vb.id = CASE WHEN vbc.vehicle_body_id = ${vehicleBody.id} THEN vbc.compatible_vehicle_body_id ELSE vbc.vehicle_body_id END WHERE (vbc.vehicle_body_id = ${vehicleBody.id} OR vbc.compatible_vehicle_body_id = ${vehicleBody.id}) AND vbc.active = true AND vbc.archived_at IS NULL), '')`,
  }).from(product)
    .innerJoin(productCategory, eq(product.productCategoryId, productCategory.id))
    .innerJoin(productVariant, eq(productVariant.productId, product.id))
    .leftJoin(productFitment, eq(productFitment.productVariantId, productVariant.id))
    .leftJoin(vehicleBody, eq(productFitment.vehicleBodyId, vehicleBody.id))
    .leftJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id))
    .leftJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id))
    .leftJoin(stockItem, eq(stockItem.productVariantId, productVariant.id))
    .leftJoin(inventoryBalance, eq(inventoryBalance.stockItemId, stockItem.id))
    .leftJoin(warehouse, eq(inventoryBalance.warehouseId, warehouse.id))
    .leftJoin(sellableItem, eq(sellableItem.productVariantId, productVariant.id))
    .leftJoin(warehousePrice, and(
      eq(warehousePrice.sellableItemId, sellableItem.id),
      eq(warehousePrice.status, 'active'),
      isNull(warehousePrice.archivedAt),
      lte(warehousePrice.validFrom, now),
      or(isNull(warehousePrice.validTo), gt(warehousePrice.validTo, now)),
    ))
    .where(isNull(productVariant.archivedAt)).orderBy(asc(product.publicName), asc(productVariant.sku));
  return rows.map((row) => ({
    ...row,
    catalogStatus: row.archivedAt ? 'archived' : row.publicationStatus === 'published' ? 'published' : 'draft',
    aliases: row.aliases.split('|||').filter(Boolean),
    oemNumbers: row.oemNumbers.split('|||').filter(Boolean),
    compatibleBodies: row.compatibleBodies.split('|||').filter(Boolean),
    leadTime: row.minDays && row.maxDays ? `${row.minDays}–${row.maxDays} дн.` : 'Уточняется',
    priceMinor: row.priceMinor ?? null,
    inventory: Number(row.inventory),
    configurationCount: Number(row.configurationCount),
  }));
}
