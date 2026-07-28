import { afterAll, describe, expect, it } from 'vitest';

import { eq, like } from 'drizzle-orm';
import { database } from './client';
import { archiveCatalogProduct, createCatalogProduct, duplicateCatalogProduct, getPublicationReadiness, listCatalogCreationOptions, publishCatalogProduct } from './catalog-lifecycle';
import { resolvePublicProductPage } from './public-product-read-model';
import { seedCatalogFoundation, seedVehicleTaxonomy } from './seed/index';
import { mediaAsset, product, productConfigurationScenario, productFitment, productVariant, productVariantMedia, sellableItem, stockItem, warehousePrice } from './schema';

const databaseAvailable = Boolean(process.env.DATABASE_URL);
const testPrefix = `lifecycle-test-${Date.now().toString(36)}`;

describe.skipIf(!databaseAvailable)('catalog lifecycle PostgreSQL integration', () => {
  afterAll(async () => {
    const db = database();
    const products = await db.select({ id: product.id }).from(product).where(like(product.slug, `${testPrefix}%`));
    for (const testProduct of products) {
      const variants = await db.select({ id: productVariant.id }).from(productVariant).where(eq(productVariant.productId, testProduct.id));
      await db.delete(productConfigurationScenario).where(eq(productConfigurationScenario.productId, testProduct.id));
      for (const variant of variants) {
        const sellables = await db.select({ id: sellableItem.id }).from(sellableItem).where(eq(sellableItem.productVariantId, variant.id));
        for (const sellable of sellables) await db.delete(warehousePrice).where(eq(warehousePrice.sellableItemId, sellable.id));
        await db.delete(productVariantMedia).where(eq(productVariantMedia.productVariantId, variant.id));
        await db.delete(productFitment).where(eq(productFitment.productVariantId, variant.id));
        await db.delete(stockItem).where(eq(stockItem.productVariantId, variant.id));
        await db.delete(sellableItem).where(eq(sellableItem.productVariantId, variant.id));
      }
      await db.delete(productVariant).where(eq(productVariant.productId, testProduct.id));
    }
    await db.delete(product).where(like(product.slug, `${testPrefix}%`));
    await db.delete(mediaAsset).where(like(mediaAsset.objectKey, `test/${testPrefix}/%`));
  });

  it('keeps drafts private, publishes validated canonical facts, then archives without deletion', async () => {
    await seedVehicleTaxonomy();
    await seedCatalogFoundation();
    const options = await listCatalogCreationOptions();
    const lc100 = options.vehicles.find((item) => item.label === 'Toyota Land Cruiser 100');
    const category = options.categories.find((item) => item.name === 'Передние крылья');
    const warehouse = options.warehouses.find((item) => item.name === 'Склад продаж Владивосток');
    expect(lc100 && category && warehouse).toBeTruthy();
    const suffix = testPrefix;
    const id = await createCatalogProduct({
      categoryId: category!.id, vehicleBodyId: lc100!.id, warehouseId: warehouse!.id,
      publicName: `Тестовая деталь ${suffix}`, slug: suffix, sku: suffix.toUpperCase(),
      side: 'none', shortDescription: 'Тестовая краткая запись для проверки жизненного цикла.', seoTitle: `Тестовая деталь ${suffix} — ОКРЫЛЯЕТ`, seoDescription: 'Тестовое SEO описание для проверки публикации.', heroObjectKey: `test/${testPrefix}/hero.jpg`, priceMinor: 1_000_000,
    });
    expect((await getPublicationReadiness(id)).ready).toBe(true);
    expect(await resolvePublicProductPage('toyota', 'land-cruiser', '100', suffix)).toBeNull();
    expect(await publishCatalogProduct(id)).toMatchObject({ published: true });
    expect(await resolvePublicProductPage('toyota', 'land-cruiser', '100', suffix)).toMatchObject({ title: `Тестовая деталь ${suffix}`, side: 'none' });
    const duplicateId = await duplicateCatalogProduct(id);
    expect(duplicateId).not.toBe(id);
    await archiveCatalogProduct(id);
    expect(await resolvePublicProductPage('toyota', 'land-cruiser', '100', suffix)).toBeNull();
  });
});
