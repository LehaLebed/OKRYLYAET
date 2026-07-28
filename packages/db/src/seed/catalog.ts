import { and, eq } from 'drizzle-orm';

import { database } from '../client';
import {
  bundle, bundleItem, inventoryBalance, mediaAsset, mold, product, productCategory, productFitment,
  productOption, productOptionAssignment, productOptionAssignmentChoice, productOptionChoice, productOptionMedia, productOptionPreset,
  productOptionPresetItem, productOptionRule, productVariant, productVariantMedia, productVariantMold,
  sellableItem, shippingPackage, shippingProfile, stockItem, vehicleBody, vehicleModel, manufacturer,
  warehouse, warehousePrice,
} from '../schema';

async function idFor<T extends { id: string }>(promise: Promise<T[]>): Promise<string> {
  const [row] = await promise;
  if (!row) throw new Error('Expected seeded catalog record was not returned.');
  return row.id;
}

export async function seedCatalogFoundation(): Promise<void> {
  const db = database();
  const [lc100] = await db.select({ id: vehicleBody.id }).from(vehicleBody).innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id)).where(and(eq(manufacturer.slug, 'toyota'), eq(vehicleModel.slug, 'land-cruiser'), eq(vehicleBody.slug, '100')));
  if (!lc100) throw new Error('Vehicle taxonomy must be seeded before catalog seed data.');

  const categoryId = await idFor(db.insert(productCategory).values({ code: 'front-fender', name: 'Передние крылья', slug: 'front-fenders' }).onConflictDoUpdate({ target: productCategory.code, set: { name: 'Передние крылья', slug: 'front-fenders', active: true, archivedAt: null } }).returning({ id: productCategory.id }));
  const productId = await idFor(db.insert(product).values({ productCategoryId: categoryId, internalName: 'LC100 front fender', publicName: 'Переднее крыло Toyota Land Cruiser 100', slug: 'front-fender', shortDescription: 'Кузовная деталь для Toyota Land Cruiser 100.', seoTitle: 'Переднее крыло Toyota Land Cruiser 100 — ОКРЫЛЯЕТ', seoDescription: 'Стеклопластиковое переднее крыло для Toyota Land Cruiser 100 собственного производства.', publicationStatus: 'published', developmentStatus: 'active', manufacturingStatus: 'active', defaultLeadTimeMinDays: 5, defaultLeadTimeMaxDays: 7 }).onConflictDoUpdate({ target: [product.productCategoryId, product.slug], set: { publicName: 'Переднее крыло Toyota Land Cruiser 100', shortDescription: 'Кузовная деталь для Toyota Land Cruiser 100.', seoTitle: 'Переднее крыло Toyota Land Cruiser 100 — ОКРЫЛЯЕТ', seoDescription: 'Стеклопластиковое переднее крыло для Toyota Land Cruiser 100 собственного производства.', publicationStatus: 'published', active: true, archivedAt: null } }).returning({ id: product.id }));

  const variants = [{ sku: 'LC100-FENDER-L', side: 'left' }, { sku: 'LC100-FENDER-R', side: 'right' }] as const;
  const variantIds = new Map<string, string>();
  for (const item of variants) {
    const variantId = await idFor(db.insert(productVariant).values({ productId, ...item, revision: '1', madeToOrder: false, defaultProductionLeadTimeDays: 7 }).onConflictDoUpdate({ target: productVariant.sku, set: { active: true, archivedAt: null, madeToOrder: false } }).returning({ id: productVariant.id }));
    variantIds.set(item.sku, variantId);
    await db.insert(productFitment).values({ productVariantId: variantId, vehicleBodyId: lc100.id, status: 'verified' }).onConflictDoNothing();
    await db.insert(sellableItem).values({ itemType: 'variant', productVariantId: variantId }).onConflictDoNothing();
    await db.insert(stockItem).values({ stockItemType: 'individual_variant', sku: `${item.sku}-STOCK`, productVariantId: variantId }).onConflictDoNothing();
    const moldId = await idFor(db.insert(mold).values({ code: `${item.sku}-MOLD`, name: `Land Cruiser 100: ${item.side === 'left' ? 'левое' : 'правое'} крыло` }).onConflictDoUpdate({ target: mold.code, set: { active: true, archivedAt: null } }).returning({ id: mold.id }));
    await db.insert(productVariantMold).values({ productVariantId: variantId, moldId }).onConflictDoNothing();
  }

  const bundleId = await idFor(db.insert(bundle).values({ code: 'LC100-FENDER-PAIR', name: 'Комплект передних крыльев Land Cruiser 100', slug: 'fender-pair', status: 'active' }).onConflictDoUpdate({ target: bundle.code, set: { name: 'Комплект передних крыльев Land Cruiser 100', status: 'active', active: true, archivedAt: null } }).returning({ id: bundle.id }));
  for (const [sortOrder, sku] of ['LC100-FENDER-L', 'LC100-FENDER-R'].entries()) await db.insert(bundleItem).values({ bundleId, productVariantId: variantIds.get(sku)!, quantity: 1, sortOrder }).onConflictDoNothing();
  await db.insert(sellableItem).values({ itemType: 'bundle', bundleId }).onConflictDoNothing();
  await db.insert(stockItem).values({ stockItemType: 'prepacked_bundle', sku: 'LC100-FENDER-PAIR-PACK', bundleId }).onConflictDoNothing();

  const warehouseDefinitions = [{ code: 'VVO-PROD', name: 'Производство Владивосток', warehouseType: 'production', city: 'Vladivostok' }, { code: 'VVO-SALES', name: 'Склад продаж Владивосток', warehouseType: 'sales', city: 'Vladivostok' }, { code: 'UUS-SALES', name: 'Склад продаж Южно-Сахалинск', warehouseType: 'sales', city: 'Yuzhno-Sakhalinsk' }] as const;
  const warehouseIds = new Map<string, string>();
  for (const item of warehouseDefinitions) warehouseIds.set(item.code, await idFor(db.insert(warehouse).values(item).onConflictDoUpdate({ target: warehouse.code, set: { name: item.name, active: true, archivedAt: null } }).returning({ id: warehouse.id })));
  const vvoSales = warehouseIds.get('VVO-SALES')!;
  const sellables = await db.select({ id: sellableItem.id, variantId: sellableItem.productVariantId, bundleId: sellableItem.bundleId }).from(sellableItem);
  const publicSlugs = [
    [sellables.find((item) => item.variantId === variantIds.get('LC100-FENDER-L'))?.id, 'front-left-fender'],
    [sellables.find((item) => item.variantId === variantIds.get('LC100-FENDER-R'))?.id, 'front-right-fender'],
    [sellables.find((item) => item.bundleId === bundleId)?.id, 'front-fender-pair'],
  ] as const;
  for (const [sellableId, publicSlug] of publicSlugs) if (sellableId) {
    await db.update(sellableItem).set({ publicSlug }).where(eq(sellableItem.id, sellableId));
  }
  const priceTargets = [[sellables.find((item) => item.variantId === variantIds.get('LC100-FENDER-L'))?.id, 1_400_000], [sellables.find((item) => item.variantId === variantIds.get('LC100-FENDER-R'))?.id, 1_400_000], [sellables.find((item) => item.bundleId === bundleId)?.id, 2_700_000]] as const;
  for (const [sellableId, amountMinor] of priceTargets) if (sellableId) {
    const [existing] = await db.select({ id: warehousePrice.id }).from(warehousePrice).where(and(eq(warehousePrice.warehouseId, vvoSales), eq(warehousePrice.sellableItemId, sellableId), eq(warehousePrice.status, 'active'))).limit(1);
    if (existing) await db.update(warehousePrice).set({ amountMinor, approvedBySubject: 'development-demo-pricing' }).where(eq(warehousePrice.id, existing.id));
    else await db.insert(warehousePrice).values({ warehouseId: vvoSales, sellableItemId: sellableId, amountMinor, status: 'active', approvedBySubject: 'development-demo-pricing' });
  }
  const stocks = await db.select({ id: stockItem.id, variantId: stockItem.productVariantId }).from(stockItem);
  for (const sku of ['LC100-FENDER-L', 'LC100-FENDER-R']) {
    const stockId = stocks.find((item) => item.variantId === variantIds.get(sku))?.id;
    if (stockId) await db.insert(inventoryBalance).values({ warehouseId: vvoSales, stockItemId: stockId, onHandQuantity: 2, reservedQuantity: 0 }).onConflictDoUpdate({ target: [inventoryBalance.warehouseId, inventoryBalance.stockItemId], set: { onHandQuantity: 2, reservedQuantity: 0 } });
  }

  const mediaId = await idFor(db.insert(mediaAsset).values({ objectKey: 'development/catalog/lc100/front-fender-placeholder.jpg', mediaType: 'image', contentType: 'image/jpeg', fileName: 'lc100-front-fender-placeholder.jpg', processingStatus: 'ready' }).onConflictDoUpdate({ target: mediaAsset.objectKey, set: { processingStatus: 'ready', archivedAt: null } }).returning({ id: mediaAsset.id }));
  for (const variantId of variantIds.values()) await db.insert(productVariantMedia).values({ productVariantId: variantId, mediaAssetId: mediaId, sortOrder: 0, altText: 'Development placeholder for LC100 fender' }).onConflictDoNothing();
  for (const sku of variants.map((item) => item.sku)) {
    const variantId = variantIds.get(sku)!;
    const [existingProfile] = await db.select({ id: shippingProfile.id }).from(shippingProfile).where(and(eq(shippingProfile.productVariantId, variantId), eq(shippingProfile.warehouseId, vvoSales), eq(shippingProfile.fulfillmentForm, 'individual_variant'), eq(shippingProfile.status, 'estimated'))).limit(1);
    const profileId = existingProfile?.id ?? await idFor(db.insert(shippingProfile).values({ productVariantId: variantId, warehouseId: vvoSales, fulfillmentForm: 'individual_variant', status: 'estimated', packageCount: 1, bubbleWrapMetersEstimate: 3 }).returning({ id: shippingProfile.id }));
    await db.insert(shippingPackage).values({ shippingProfileId: profileId, placeNumber: 1, grossWeightGrams: 4_500, lengthMm: 1_300, widthMm: 600, heightMm: 250, packagingType: 'protective_wrap' }).onConflictDoNothing();
  }

  const optionDefinitions = [
    { code: 'THICKNESS', name: 'Толщина', inputType: 'single_choice' as const, choices: [{ code: 'STANDARD', name: 'Стандартная толщина', price: 0 }, { code: 'REINFORCED', name: 'Усиленное исполнение', price: 400_000 }] },
    { code: 'MOUNTING_HOLES', name: 'Монтажные отверстия', inputType: 'boolean' as const, choices: [{ code: 'YES', name: 'Подготовить отверстия', price: 100_000 }] },
    { code: 'ANTENNA_HOLE', name: 'Отверстие под антенну', inputType: 'boolean' as const, choices: [{ code: 'YES', name: 'Сделать отверстие под антенну', price: 70_000 }] },
    { code: 'SIDE_REPEATER_OPENING', name: 'Отверстие повторителя', inputType: 'boolean' as const, choices: [{ code: 'YES', name: 'Сделать отверстие повторителя', price: 70_000 }] },
    { code: 'MOLDING_TYPE', name: 'Тип молдинга', inputType: 'single_choice' as const, choices: [{ code: 'NONE', name: 'Не делать', price: 0 }, { code: 'NARROW', name: 'Под узкий молдинг', price: 90_000 }, { code: 'WIDE', name: 'Под широкий молдинг', price: 90_000 }] },
    { code: 'MIRROR_EMBEDDED_MOUNTS', name: 'Закладные для зеркала', inputType: 'boolean' as const, choices: [{ code: 'YES', name: 'Установить закладные', price: 120_000 }] },
  ];
  const assignmentIds = new Map<string, string>();
  const choiceIds = new Map<string, string>();
  for (const [sortOrder, definition] of optionDefinitions.entries()) {
    const optionId = await idFor(db.insert(productOption).values({ code: definition.code, publicName: definition.name, internalProductionName: definition.name, inputType: definition.inputType, sortOrder }).onConflictDoUpdate({ target: productOption.code, set: { active: true, archivedAt: null } }).returning({ id: productOption.id }));
    for (const [choiceSortOrder, choice] of definition.choices.entries()) {
      const choiceId = await idFor(db.insert(productOptionChoice).values({ productOptionId: optionId, code: choice.code, publicName: choice.name, internalProductionName: choice.name, priceAdjustmentMinor: choice.price, sortOrder: choiceSortOrder }).onConflictDoUpdate({ target: [productOptionChoice.productOptionId, productOptionChoice.code], set: { publicName: choice.name, priceAdjustmentMinor: choice.price, active: true, archivedAt: null } }).returning({ id: productOptionChoice.id }));
      choiceIds.set(`${definition.code}:${choice.code}`, choiceId);
    }
    const assignmentId = await idFor(db.insert(productOptionAssignment).values({ productId, productOptionId: optionId, defaultChoiceId: choiceIds.get(`${definition.code}:${definition.choices[0]!.code}`), recommendedChoiceId: choiceIds.get(`${definition.code}:${definition.choices[0]!.code}`), sortOrder }).onConflictDoUpdate({ target: [productOptionAssignment.productId, productOptionAssignment.productOptionId], set: { active: true, archivedAt: null } }).returning({ id: productOptionAssignment.id }));
    assignmentIds.set(definition.code, assignmentId);
    for (const choice of definition.choices) await db.insert(productOptionAssignmentChoice).values({ productOptionAssignmentId: assignmentId, productOptionChoiceId: choiceIds.get(`${definition.code}:${choice.code}`)!, priceAdjustmentMinor: choice.price }).onConflictDoUpdate({ target: [productOptionAssignmentChoice.productOptionAssignmentId, productOptionAssignmentChoice.productOptionChoiceId], set: { priceAdjustmentMinor: choice.price, active: true } });
    await db.insert(productOptionMedia).values({ productOptionId: optionId, mediaAssetId: mediaId, altText: `Справочное изображение: ${definition.name}` }).onConflictDoNothing();
  }
  const [antennaRule] = await db.select({ id: productOptionRule.id }).from(productOptionRule).where(eq(productOptionRule.productOptionAssignmentId, assignmentIds.get('ANTENNA_HOLE')!)).limit(1);
  if (!antennaRule) await db.insert(productOptionRule).values({ productOptionAssignmentId: assignmentIds.get('ANTENNA_HOLE')!, effect: 'visibility', subjectType: 'variant_side', operator: 'equals', subjectVariantSide: 'left' });
  const basicPresetId = await idFor(db.insert(productOptionPreset).values({ productId, code: 'BASIC', internalName: 'Базовая подготовка' }).onConflictDoUpdate({ target: [productOptionPreset.productId, productOptionPreset.code], set: { active: true, archivedAt: null } }).returning({ id: productOptionPreset.id }));
  await db.insert(productOptionPresetItem).values({ productOptionPresetId: basicPresetId, productOptionAssignmentId: assignmentIds.get('THICKNESS')!, productOptionChoiceId: choiceIds.get('THICKNESS:STANDARD')! }).onConflictDoNothing();
}
