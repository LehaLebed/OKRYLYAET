import { and, eq } from 'drizzle-orm';

import { database } from '../client';
import {
  inventoryBalance,
  manufacturer,
  product,
  productCategory,
  productFitment,
  productVariant,
  sellableItem,
  stockItem,
  vehicleBody,
  vehicleModel,
  warehouse,
  warehousePrice,
} from '../schema';

const fixtureCategories = [
  { code: 'front-lip', name: 'Передние накладки', slug: 'front-lips', label: 'Передняя накладка' },
  { code: 'rear-lip', name: 'Задние накладки', slug: 'rear-lips', label: 'Задняя накладка' },
  { code: 'side-skirt', name: 'Пороги', slug: 'side-skirts', label: 'Боковая накладка порога' },
  { code: 'spoiler', name: 'Спойлеры', slug: 'spoilers', label: 'Спойлер' },
  { code: 'fender-extension', name: 'Расширители арок', slug: 'fender-extensions', label: 'Расширитель арки' },
] as const;

const fixtureBodies = [
  ['toyota', 'land-cruiser', '70'],
  ['toyota', 'land-cruiser', '80'],
  ['toyota', 'land-cruiser', '100'],
  ['toyota', 'land-cruiser', '105'],
  ['toyota', 'land-cruiser', '200'],
  ['toyota', 'land-cruiser-prado', '95'],
  ['toyota', 'land-cruiser-prado', '120'],
  ['nissan', 'safari', 'y60'],
  ['nissan', 'safari', 'y61'],
  ['lexus', 'lx', '470'],
] as const;

async function getId<T extends { id: string }>(query: Promise<T[]>): Promise<string> {
  const [record] = await query;
  if (!record) throw new Error('Expected catalog-intelligence development record.');
  return record.id;
}

/**
 * Controlled local fixtures for search and filter review. These records are
 * never public claims: descriptions and pricing are marked development-only.
 */
export async function seedCatalogIntelligenceFixtures(): Promise<void> {
  const db = database();
  const categoryIds = new Map<string, string>();
  for (const category of fixtureCategories) {
    categoryIds.set(category.code, await getId(db.insert(productCategory).values(category).onConflictDoUpdate({
      target: productCategory.code,
      set: { name: category.name, slug: category.slug, active: true, archivedAt: null },
    }).returning({ id: productCategory.id })));
  }

  const [salesWarehouse] = await db.select({ id: warehouse.id }).from(warehouse).where(eq(warehouse.code, 'VVO-SALES')).limit(1);
  if (!salesWarehouse) throw new Error('Catalog foundation must seed VVO-SALES before catalog-intelligence fixtures.');

  const bodies: Array<{ id: string; manufacturer: string; model: string; body: string }> = [];
  for (const [manufacturerSlug, modelSlug, bodySlug] of fixtureBodies) {
    const [record] = await db.select({ id: vehicleBody.id, manufacturer: manufacturer.name, model: vehicleModel.name, body: vehicleBody.code })
      .from(vehicleBody)
      .innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id))
      .innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id))
      .where(and(eq(manufacturer.slug, manufacturerSlug), eq(vehicleModel.slug, modelSlug), eq(vehicleBody.slug, bodySlug)))
      .limit(1);
    if (!record) throw new Error(`Expected catalog-intelligence vehicle ${manufacturerSlug}/${modelSlug}/${bodySlug}.`);
    bodies.push(record);
  }

  // LC100 already owns one production-like product. Add 49 fixture products so
  // the control catalogue always demonstrates a 50-product working set.
  for (let index = 1; index <= 49; index += 1) {
    const category = fixtureCategories[(index - 1) % fixtureCategories.length]!;
    const body = bodies[(index - 1) % bodies.length]!;
    const status = index % 11 === 0 ? 'archived' : index % 5 === 0 ? 'draft' : 'published';
    const slug = `development-${body.body.toLowerCase()}-${category.code}-${index}`;
    const productId = await getId(db.insert(product).values({
      productCategoryId: categoryIds.get(category.code)!,
      internalName: `Development fixture ${index}: ${category.label}`,
      publicName: `${category.label} ${body.manufacturer} ${body.model} ${body.body}`,
      slug,
      shortDescription: 'Демонстрационная запись для проверки поиска и фильтров.',
      publicationStatus: status === 'draft' ? 'draft' : 'published',
      developmentStatus: 'active',
      manufacturingStatus: index % 3 === 0 ? 'made_to_order' : 'active',
      defaultLeadTimeMinDays: index % 3 === 0 ? 5 : 1,
      defaultLeadTimeMaxDays: index % 3 === 0 ? 7 : 3,
      active: status !== 'archived',
      archivedAt: status === 'archived' ? new Date('2025-01-01T00:00:00.000Z') : null,
    }).onConflictDoUpdate({
      target: [product.productCategoryId, product.slug],
      set: {
        publicName: `${category.label} ${body.manufacturer} ${body.model} ${body.body}`,
        publicationStatus: status === 'draft' ? 'draft' : 'published',
        manufacturingStatus: index % 3 === 0 ? 'made_to_order' : 'active',
        active: status !== 'archived',
        archivedAt: status === 'archived' ? new Date('2025-01-01T00:00:00.000Z') : null,
      },
    }).returning({ id: product.id }));

    const side = category.code === 'fender-extension' ? index % 2 === 0 ? 'left' : 'right' : 'none';
    const sku = `DEMO-${body.body.toUpperCase()}-${String(index).padStart(3, '0')}`;
    const variantId = await getId(db.insert(productVariant).values({
      productId,
      sku,
      side,
      revision: 'dev-1',
      madeToOrder: index % 3 === 0,
      defaultProductionLeadTimeDays: index % 3 === 0 ? 7 : 3,
      manufacturingNotes: 'Демонстрационная запись каталога.',
    }).onConflictDoUpdate({
      target: productVariant.sku,
      set: { productId, side, active: true, archivedAt: null, madeToOrder: index % 3 === 0 },
    }).returning({ id: productVariant.id }));

    await db.insert(productFitment).values({ productVariantId: variantId, vehicleBodyId: body.id, status: 'verified' }).onConflictDoNothing();
    await db.insert(sellableItem).values({ itemType: 'variant', productVariantId: variantId }).onConflictDoNothing();
    await db.insert(stockItem).values({ stockItemType: 'individual_variant', sku: `${sku}-STOCK`, productVariantId: variantId }).onConflictDoNothing();

    const [sellable] = await db.select({ id: sellableItem.id }).from(sellableItem).where(eq(sellableItem.productVariantId, variantId)).limit(1);
    if (!sellable) throw new Error(`Missing sellable fixture for ${sku}.`);
    const [price] = await db.select({ id: warehousePrice.id }).from(warehousePrice).where(and(eq(warehousePrice.warehouseId, salesWarehouse.id), eq(warehousePrice.sellableItemId, sellable.id), eq(warehousePrice.status, 'active'))).limit(1);
    const amountMinor = (9_000 + index * 250) * 100;
    if (price) await db.update(warehousePrice).set({ amountMinor, approvedBySubject: 'development-catalog-intelligence' }).where(eq(warehousePrice.id, price.id));
    else await db.insert(warehousePrice).values({ warehouseId: salesWarehouse.id, sellableItemId: sellable.id, amountMinor, status: 'active', approvedBySubject: 'development-catalog-intelligence' });

    const [stock] = await db.select({ id: stockItem.id }).from(stockItem).where(eq(stockItem.productVariantId, variantId)).limit(1);
    if (!stock) throw new Error(`Missing stock fixture for ${sku}.`);
    const onHandQuantity = index % 3 === 0 ? 0 : (index % 4) + 1;
    await db.insert(inventoryBalance).values({ warehouseId: salesWarehouse.id, stockItemId: stock.id, onHandQuantity, reservedQuantity: index % 7 === 0 && onHandQuantity ? 1 : 0 })
      .onConflictDoUpdate({ target: [inventoryBalance.warehouseId, inventoryBalance.stockItemId], set: { onHandQuantity, reservedQuantity: index % 7 === 0 && onHandQuantity ? 1 : 0 } });
  }
}
