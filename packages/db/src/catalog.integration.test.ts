import { and, eq, sql } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';

import { closeDatabase, database } from './client';
import {
  bundle,
  bundleItem,
  inventoryBalance,
  product,
  productCategory,
  productFitment,
  productOption,
  productVariant,
  productVariantMedia,
  sellableItem,
  stockItem,
  vehicleBody,
  vehicleModel,
  manufacturer,
  warehouse,
  warehousePrice,
} from './schema';
import { seedCatalogFoundation, seedVehicleTaxonomy } from './seed/index';
import { resolveSalesChannelExportRecord } from './catalog-read-model';
import { resolveProductConfiguratorForSku } from './product-configurator-read-model';

const databaseAvailable = Boolean(process.env.DATABASE_URL);
const suffix = `catalog-test-${Date.now()}`;

describe.skipIf(!databaseAvailable)('canonical catalog PostgreSQL integration', () => {
  afterAll(async () => {
    const db = database();
    const variants = await db.select({ id: productVariant.id }).from(productVariant).where(sql`${productVariant.sku} LIKE ${`${suffix}%`}`);
    for (const variant of variants) {
      const sellables = await db.select({ id: sellableItem.id }).from(sellableItem).where(eq(sellableItem.productVariantId, variant.id));
      const stocks = await db.select({ id: stockItem.id }).from(stockItem).where(eq(stockItem.productVariantId, variant.id));
      for (const stock of stocks) await db.delete(inventoryBalance).where(eq(inventoryBalance.stockItemId, stock.id));
      for (const sellable of sellables) await db.delete(warehousePrice).where(eq(warehousePrice.sellableItemId, sellable.id));
      await db.delete(productVariantMedia).where(eq(productVariantMedia.productVariantId, variant.id));
      await db.delete(productFitment).where(eq(productFitment.productVariantId, variant.id));
      await db.delete(sellableItem).where(eq(sellableItem.productVariantId, variant.id));
      await db.delete(stockItem).where(eq(stockItem.productVariantId, variant.id));
    }
    await db.delete(bundleItem).where(sql`${bundleItem.bundleId} IN (SELECT id FROM bundle WHERE code LIKE ${`${suffix}%`})`);
    await db.delete(bundle).where(sql`${bundle.code} like ${`${suffix}%`}`);
    await db.delete(productVariant).where(sql`${productVariant.sku} LIKE ${`${suffix}%`}`);
    await db.delete(product).where(sql`${product.internalName} like ${`${suffix}%`}`);
    await db.delete(productCategory).where(sql`${productCategory.code} like ${`${suffix}%`}`);
    await db.delete(warehouse).where(sql`${warehouse.code} like ${`${suffix}%`}`);
    await closeDatabase();
  });

  it('enforces SKU, scoped product slug, fitment, bundle, and balance invariants', async () => {
    const db = database();
    await seedVehicleTaxonomy();
    const [category] = await db.insert(productCategory).values({ code: `${suffix}-category`, name: 'Test category', slug: `${suffix}-category` }).returning();
    const [otherCategory] = await db.insert(productCategory).values({ code: `${suffix}-other-category`, name: 'Other test category', slug: `${suffix}-other-category` }).returning();
    const [firstProduct] = await db.insert(product).values({ productCategoryId: category.id, internalName: `${suffix}-product`, publicName: 'Test product', slug: 'same-slug' }).returning();
    await db.insert(product).values({ productCategoryId: otherCategory.id, internalName: `${suffix}-other-product`, publicName: 'Other test product', slug: 'same-slug' });
    await expect(db.insert(product).values({ productCategoryId: category.id, internalName: `${suffix}-duplicate-product`, publicName: 'Duplicate', slug: 'same-slug' })).rejects.toThrow();

    const [firstVariant] = await db.insert(productVariant).values({ productId: firstProduct.id, sku: `${suffix}-Y60-L`, side: 'left' }).returning();
    await db.insert(productVariant).values({ productId: firstProduct.id, sku: `${suffix}-Y60-R`, side: 'right' });
    await expect(db.insert(productVariant).values({ productId: firstProduct.id, sku: `${suffix}-Y60-L`, side: 'left' })).rejects.toThrow();

    const [toyota] = await db.select({ id: manufacturer.id }).from(manufacturer).where(eq(manufacturer.slug, 'toyota')).limit(1);
    const [landCruiser] = await db.select({ id: vehicleModel.id }).from(vehicleModel).where(and(eq(vehicleModel.manufacturerId, toyota.id), eq(vehicleModel.slug, 'land-cruiser'))).limit(1);
    const [lc100] = await db.select({ id: vehicleBody.id }).from(vehicleBody).where(and(eq(vehicleBody.vehicleModelId, landCruiser.id), eq(vehicleBody.slug, '100'))).limit(1);
    await db.insert(productFitment).values({ productVariantId: firstVariant.id, vehicleBodyId: lc100.id });
    await expect(db.insert(productFitment).values({ productVariantId: firstVariant.id, vehicleBodyId: crypto.randomUUID() })).rejects.toThrow();

    const [testBundle] = await db.insert(bundle).values({ code: `${suffix}-PAIR`, name: 'Test pair', slug: `${suffix}-pair`, status: 'active' }).returning();
    await db.insert(bundleItem).values({ bundleId: testBundle.id, productVariantId: firstVariant.id, quantity: 1, sortOrder: 0 });
    await expect(db.insert(bundleItem).values({ bundleId: testBundle.id, productVariantId: firstVariant.id, quantity: 1, sortOrder: 1 })).rejects.toThrow();

    const [testStock] = await db.insert(stockItem).values({ stockItemType: 'individual_variant', sku: `${suffix}-Y60-L-STOCK`, productVariantId: firstVariant.id }).returning();
    const [testWarehouse] = await db.insert(warehouse).values({ code: `${suffix}-warehouse`, name: 'Test warehouse', warehouseType: 'sales', city: 'Test city' }).returning();
    await expect(db.insert(inventoryBalance).values({ warehouseId: testWarehouse.id, stockItemId: testStock.id, onHandQuantity: 1, reservedQuantity: 2 })).rejects.toThrow();
  });

  it('keeps the controlled catalog seed idempotent', async () => {
    const db = database();
    await seedVehicleTaxonomy();
    await seedCatalogFoundation();
    await seedCatalogFoundation();
    const seeded = await db.select({ id: product.id }).from(product).where(eq(product.internalName, 'LC100 front fender'));
    expect(seeded).toHaveLength(1);
    const seededVariants = await db.select({ sku: productVariant.sku }).from(productVariant).where(sql`${productVariant.sku} IN ('LC100-FENDER-L', 'LC100-FENDER-R')`);
    expect(seededVariants).toHaveLength(2);
    expect(await db.select({ id: productOption.id }).from(productOption).where(sql`${productOption.code} IN ('THICKNESS', 'MOUNTING_HOLES', 'ANTENNA_HOLE', 'SIDE_REPEATER_OPENING', 'MOLDING_TYPE', 'MIRROR_EMBEDDED_MOUNTS')`)).toHaveLength(6);
    const [vvoSales] = await db.select({ id: warehouse.id }).from(warehouse).where(eq(warehouse.code, 'VVO-SALES')).limit(1);
    const [seededSellable] = await db.select({ id: sellableItem.id, publicSlug: sellableItem.publicSlug }).from(sellableItem).innerJoin(productVariant, eq(sellableItem.productVariantId, productVariant.id)).where(eq(productVariant.sku, 'LC100-FENDER-L')).limit(1);
    expect(seededSellable.publicSlug).toBe('front-left-fender');
    expect(await db.select({ publicSlug: sellableItem.publicSlug }).from(sellableItem).where(sql`${sellableItem.publicSlug} IN ('front-left-fender', 'front-right-fender', 'front-fender-pair')`)).toHaveLength(3);
    const exportRecord = await resolveSalesChannelExportRecord(seededSellable.id, vvoSales.id);
    expect(exportRecord).toMatchObject({ sku: 'LC100-FENDER-L', priceMinor: 1_400_000, quantity: 2, availabilityStatus: 'in_stock' });
  });

  it('projects a configurator from real catalog price, shipping, and option facts', async () => {
    await seedVehicleTaxonomy();
    await seedCatalogFoundation();

    const configurator = await resolveProductConfiguratorForSku('LC100-FENDER-L', 'VVO-SALES');

    expect(configurator).toMatchObject({
      variant: { sku: 'LC100-FENDER-L', side: 'left' },
      basePriceMinor: 1_400_000,
      estimatedGrossWeightGrams: 4_500,
    });
    expect(configurator?.options.map((option) => option.code)).toEqual([
      'THICKNESS',
      'MOUNTING_HOLES',
      'ANTENNA_HOLE',
      'SIDE_REPEATER_OPENING',
      'MOLDING_TYPE',
      'MIRROR_EMBEDDED_MOUNTS',
    ]);
    expect(configurator?.options.find((option) => option.code === 'ANTENNA_HOLE')?.rules).toMatchObject([
      { effect: 'visibility', subject: 'variant_side', operator: 'equals', values: ['left'] },
    ]);
  });
});
