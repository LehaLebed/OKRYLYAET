import { and, asc, eq, isNull, sql } from 'drizzle-orm';

import { database } from './client';
import {
  auditEvent,
  manufacturer,
  mediaAsset,
  product,
  productCategory,
  productConfigurationScenario,
  productFitment,
  productVariant,
  productVariantMedia,
  sellableItem,
  stockItem,
  vehicleBody,
  vehicleModel,
  warehouse,
  warehousePrice,
} from './schema';

export type PublicationReadiness = { ready: boolean; blockers: string[] };

export async function listCatalogLifecycleProducts() {
  const db = database();
  const rows = await db.select({
    id: product.id,
    name: product.publicName,
    slug: product.slug,
    publicationStatus: product.publicationStatus,
    archivedAt: product.archivedAt,
    updatedAt: product.updatedAt,
    category: productCategory.name,
    variantCount: sql<number>`(select count(*) from product_variant pv where pv.product_id = ${product.id} and pv.archived_at is null)`,
  }).from(product).innerJoin(productCategory, eq(product.productCategoryId, productCategory.id)).orderBy(asc(product.archivedAt), asc(product.publicName));
  return Promise.all(rows.map(async (row) => ({ ...row, readiness: await getPublicationReadiness(row.id) })));
}

export async function listCatalogCreationOptions() {
  const db = database();
  const [categories, vehicles, warehouses] = await Promise.all([
    db.select({ id: productCategory.id, name: productCategory.name }).from(productCategory).where(and(eq(productCategory.active, true), isNull(productCategory.archivedAt))).orderBy(asc(productCategory.name)),
    db.select({ id: vehicleBody.id, label: sql<string>`${manufacturer.name} || ' ' || ${vehicleModel.name} || ' ' || ${vehicleBody.code}` }).from(vehicleBody).innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id)).where(and(eq(vehicleBody.active, true), isNull(vehicleBody.archivedAt))).orderBy(asc(manufacturer.name), asc(vehicleModel.name), asc(vehicleBody.sortOrder)),
    db.select({ id: warehouse.id, name: warehouse.name }).from(warehouse).where(and(eq(warehouse.active, true), isNull(warehouse.archivedAt))).orderBy(asc(warehouse.name)),
  ]);
  return { categories, vehicles, warehouses };
}

export async function getPublicationReadiness(productId: string): Promise<PublicationReadiness> {
  const db = database();
  const [[item], fitment, scenario, hero, priced] = await Promise.all([
    db.select({ publicName: product.publicName, shortDescription: product.shortDescription, seoTitle: product.seoTitle, seoDescription: product.seoDescription }).from(product).where(eq(product.id, productId)).limit(1),
    db.select({ id: productFitment.id }).from(productFitment).innerJoin(productVariant, eq(productFitment.productVariantId, productVariant.id)).where(and(eq(productVariant.productId, productId), eq(productFitment.status, 'verified'), isNull(productFitment.archivedAt), isNull(productVariant.archivedAt))).limit(1),
    db.select({ id: productConfigurationScenario.id }).from(productConfigurationScenario).where(and(eq(productConfigurationScenario.productId, productId), eq(productConfigurationScenario.status, 'published'), isNull(productConfigurationScenario.archivedAt))).limit(1),
    db.select({ id: productVariantMedia.productVariantId }).from(productVariantMedia).innerJoin(productVariant, eq(productVariantMedia.productVariantId, productVariant.id)).innerJoin(mediaAsset, eq(productVariantMedia.mediaAssetId, mediaAsset.id)).where(and(eq(productVariant.productId, productId), eq(productVariantMedia.mediaRole, 'MAIN_PRODUCT'), isNull(productVariant.archivedAt), isNull(mediaAsset.archivedAt))).limit(1),
    db.select({ id: warehousePrice.id }).from(warehousePrice).innerJoin(sellableItem, eq(warehousePrice.sellableItemId, sellableItem.id)).innerJoin(productVariant, eq(sellableItem.productVariantId, productVariant.id)).where(and(eq(productVariant.productId, productId), eq(warehousePrice.status, 'active'), isNull(warehousePrice.archivedAt), isNull(productVariant.archivedAt))).limit(1),
  ]);
  const blockers = [
    !fitment ? 'Назначьте проверенную совместимость с автомобилем.' : null,
    !scenario ? 'Опубликуйте сценарий конфигурации.' : null,
    !hero ? 'Назначьте главное изображение товара.' : null,
    !priced ? 'Укажите активную базовую цену на складе.' : null,
    !item?.publicName?.trim() ? 'Укажите публичное название.' : null,
    !item?.shortDescription?.trim() ? 'Добавьте краткое описание.' : null,
    !item?.seoTitle?.trim() || !item?.seoDescription?.trim() ? 'Заполните SEO title и description.' : null,
  ].filter((item): item is string => Boolean(item));
  return { ready: blockers.length === 0, blockers };
}

export type CreateCatalogProductInput = {
  categoryId: string; vehicleBodyId: string; warehouseId: string; publicName: string; slug: string; sku: string; side: 'left' | 'right' | 'none';
  shortDescription: string; seoTitle: string; seoDescription: string; heroObjectKey: string; priceMinor: number;
};

export async function createCatalogProduct(input: CreateCatalogProductInput, actorSubject = 'development-owner') {
  const db = database();
  return db.transaction(async (tx) => {
    const [created] = await tx.insert(product).values({
      productCategoryId: input.categoryId,
      internalName: input.publicName,
      publicName: input.publicName,
      slug: input.slug,
      shortDescription: input.shortDescription,
      seoTitle: input.seoTitle,
      seoDescription: input.seoDescription,
      publicationStatus: 'draft',
      developmentStatus: 'active',
      manufacturingStatus: 'made_to_order',
    }).returning({ id: product.id });
    if (!created) throw new Error('Не удалось создать товар.');
    const [variant] = await tx.insert(productVariant).values({ productId: created.id, sku: input.sku, side: input.side, madeToOrder: true }).returning({ id: productVariant.id });
    if (!variant) throw new Error('Не удалось создать физический вариант.');
    await tx.insert(productFitment).values({ productVariantId: variant.id, vehicleBodyId: input.vehicleBodyId, status: 'verified' });
    const [sellable] = await tx.insert(sellableItem).values({ itemType: 'variant', productVariantId: variant.id, publicSlug: input.slug }).returning({ id: sellableItem.id });
    if (!sellable) throw new Error('Не удалось создать коммерческую позицию.');
    await tx.insert(stockItem).values({ stockItemType: 'individual_variant', sku: `${input.sku}-STOCK`, productVariantId: variant.id });
    await tx.insert(warehousePrice).values({ warehouseId: input.warehouseId, sellableItemId: sellable.id, amountMinor: input.priceMinor, status: 'active', approvedBySubject: actorSubject });
    const [hero] = await tx.insert(mediaAsset).values({ objectKey: input.heroObjectKey, mediaType: 'image', contentType: 'image/*', processingStatus: 'ready' }).onConflictDoUpdate({ target: mediaAsset.objectKey, set: { archivedAt: null, processingStatus: 'ready' } }).returning({ id: mediaAsset.id });
    if (!hero) throw new Error('Не удалось назначить главное изображение.');
    await tx.insert(productVariantMedia).values({ productVariantId: variant.id, mediaAssetId: hero.id, mediaRole: 'MAIN_PRODUCT', sortOrder: 0 }).onConflictDoNothing();
    await tx.insert(productConfigurationScenario).values({ productId: created.id, code: 'BASE', internalName: 'Базовый сценарий', status: 'published', version: 1 });
    await tx.insert(auditEvent).values({ id: crypto.randomUUID(), actorSubject, action: 'catalog.product_created', payload: { productId: created.id, source: 'control' }, occurredAt: new Date() });
    return created.id;
  });
}

export async function publishCatalogProduct(productId: string, actorSubject = 'development-owner') {
  const readiness = await getPublicationReadiness(productId);
  if (!readiness.ready) return { published: false as const, blockers: readiness.blockers };
  const db = database();
  await db.transaction(async (tx) => {
    await tx.update(product).set({ publicationStatus: 'published', active: true, updatedAt: new Date() }).where(and(eq(product.id, productId), isNull(product.archivedAt)));
    await tx.insert(auditEvent).values({ id: crypto.randomUUID(), actorSubject, action: 'catalog.product_published', payload: { productId }, occurredAt: new Date() });
  });
  return { published: true as const, blockers: [] };
}

export async function unpublishCatalogProduct(productId: string, actorSubject = 'development-owner') {
  const db = database();
  await db.transaction(async (tx) => {
    await tx.update(product).set({ publicationStatus: 'draft', updatedAt: new Date() }).where(and(eq(product.id, productId), isNull(product.archivedAt)));
    await tx.insert(auditEvent).values({ id: crypto.randomUUID(), actorSubject, action: 'catalog.product_unpublished', payload: { productId }, occurredAt: new Date() });
  });
}

export async function archiveCatalogProduct(productId: string, actorSubject = 'development-owner') {
  const db = database();
  await db.transaction(async (tx) => {
    await tx.update(product).set({ active: false, archivedAt: new Date(), updatedAt: new Date() }).where(and(eq(product.id, productId), isNull(product.archivedAt)));
    await tx.insert(auditEvent).values({ id: crypto.randomUUID(), actorSubject, action: 'catalog.product_archived', payload: { productId }, occurredAt: new Date() });
  });
}

export async function restoreCatalogProduct(productId: string, actorSubject = 'development-owner') {
  const db = database();
  await db.transaction(async (tx) => {
    await tx.update(product).set({ active: true, archivedAt: null, publicationStatus: 'draft', updatedAt: new Date() }).where(eq(product.id, productId));
    await tx.insert(auditEvent).values({ id: crypto.randomUUID(), actorSubject, action: 'catalog.product_restored', payload: { productId }, occurredAt: new Date() });
  });
}

export async function duplicateCatalogProduct(productId: string, actorSubject = 'development-owner') {
  const db = database();
  return db.transaction(async (tx) => {
    const [source] = await tx.select().from(product).where(and(eq(product.id, productId), isNull(product.archivedAt))).limit(1);
    if (!source) throw new Error('Товар для дублирования не найден.');
    const suffix = `copy-${Date.now().toString(36)}`;
    const [copy] = await tx.insert(product).values({ ...source, id: undefined, internalName: `${source.internalName} (${suffix})`, publicName: `${source.publicName} — копия`, slug: `${source.slug}-${suffix}`, publicationStatus: 'draft', active: true, archivedAt: null, createdAt: undefined, updatedAt: new Date() }).returning({ id: product.id });
    if (!copy) throw new Error('Не удалось создать копию товара.');
    const variants = await tx.select().from(productVariant).where(and(eq(productVariant.productId, productId), isNull(productVariant.archivedAt)));
    for (const sourceVariant of variants) {
      const [variant] = await tx.insert(productVariant).values({ ...sourceVariant, id: undefined, productId: copy.id, sku: `${sourceVariant.sku}-${suffix}`.toUpperCase(), archivedAt: null, createdAt: undefined, updatedAt: new Date() }).returning({ id: productVariant.id });
      if (!variant) continue;
      const fitments = await tx.select({ vehicleBodyId: productFitment.vehicleBodyId, status: productFitment.status, notes: productFitment.notes }).from(productFitment).where(and(eq(productFitment.productVariantId, sourceVariant.id), isNull(productFitment.archivedAt)));
      for (const fitment of fitments) await tx.insert(productFitment).values({ productVariantId: variant.id, ...fitment });
      await tx.insert(sellableItem).values({ itemType: 'variant', productVariantId: variant.id });
      await tx.insert(stockItem).values({ stockItemType: 'individual_variant', sku: `${sourceVariant.sku}-${suffix}-STOCK`.toUpperCase(), productVariantId: variant.id });
    }
    await tx.insert(productConfigurationScenario).values({ productId: copy.id, code: 'BASE', internalName: 'Базовый сценарий', status: 'published', version: 1 });
    await tx.insert(auditEvent).values({ id: crypto.randomUUID(), actorSubject, action: 'catalog.product_duplicated', payload: { sourceProductId: productId, productId: copy.id }, occurredAt: new Date() });
    return copy.id;
  });
}
