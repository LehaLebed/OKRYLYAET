import { and, asc, eq, gt, inArray, isNull, lte, or } from 'drizzle-orm';

import { resolvePriceDisplay } from './catalog-read-model';
import { database } from './client';
import { resolveProductOptionsForVariant } from './product-option-read-model';
import {
  product,
  productConfigurationGroup,
  productConfigurationGroupOption,
  productConfigurationScenario,
  productVariant,
  sellableItem,
  shippingPackage,
  shippingProfile,
  warehouse,
} from './schema';

/** Public configuration projection. It composes catalog facts and option facts without exposing write models. */
export async function resolveProductConfiguratorForSku(sku: string, warehouseCode: string, at = new Date()) {
  const db = database();
  const [variant] = await db.select({
    id: productVariant.id,
    productId: productVariant.productId,
    sku: productVariant.sku,
    side: productVariant.side,
    productName: product.publicName,
    defaultLeadTimeMinDays: product.defaultLeadTimeMinDays,
    defaultLeadTimeMaxDays: product.defaultLeadTimeMaxDays,
  }).from(productVariant)
    .innerJoin(product, eq(productVariant.productId, product.id))
    .where(and(eq(productVariant.sku, sku), eq(productVariant.active, true), isNull(productVariant.archivedAt), eq(product.publicationStatus, 'published'), isNull(product.archivedAt)))
    .limit(1);
  if (!variant) return null;

  const [targetWarehouse, sellable] = await Promise.all([
    db.select({ id: warehouse.id, name: warehouse.name }).from(warehouse).where(and(eq(warehouse.code, warehouseCode), eq(warehouse.active, true), isNull(warehouse.archivedAt))).limit(1).then(([row]) => row ?? null),
    db.select({ id: sellableItem.id }).from(sellableItem).where(and(eq(sellableItem.productVariantId, variant.id), eq(sellableItem.itemType, 'variant'), eq(sellableItem.active, true), isNull(sellableItem.archivedAt))).limit(1).then(([row]) => row ?? null),
  ]);
  if (!targetWarehouse || !sellable) return null;

  const [optionData, price, profile] = await Promise.all([
    resolveProductOptionsForVariant(variant.id),
    resolvePriceDisplay(sellable.id, targetWarehouse.id, at),
    db.select({ id: shippingProfile.id }).from(shippingProfile).where(and(eq(shippingProfile.productVariantId, variant.id), eq(shippingProfile.warehouseId, targetWarehouse.id), or(eq(shippingProfile.status, 'estimated'), eq(shippingProfile.status, 'verified')), isNull(shippingProfile.archivedAt), lte(shippingProfile.effectiveFrom, at), or(isNull(shippingProfile.effectiveTo), gt(shippingProfile.effectiveTo, at)))).orderBy(asc(shippingProfile.revision)).limit(1).then(([row]) => row ?? null),
  ]);
  if (!optionData) return null;

  const groups = await db.select({ id: productConfigurationGroup.id, code: productConfigurationGroup.code, title: productConfigurationGroup.customerTitle, description: productConfigurationGroup.customerDescription, presentationType: productConfigurationGroup.presentationType, displayScope: productConfigurationGroup.displayScope, sortOrder: productConfigurationGroup.sortOrder }).from(productConfigurationGroup).innerJoin(productConfigurationScenario, eq(productConfigurationGroup.productConfigurationScenarioId, productConfigurationScenario.id)).where(and(eq(productConfigurationScenario.productId, variant.productId), eq(productConfigurationScenario.status, 'published'), isNull(productConfigurationScenario.archivedAt), eq(productConfigurationGroup.active, true), isNull(productConfigurationGroup.archivedAt))).orderBy(asc(productConfigurationGroup.sortOrder));
  const groupOptionRows = groups.length ? await db.select({ groupId: productConfigurationGroupOption.productConfigurationGroupId, assignmentId: productConfigurationGroupOption.productOptionAssignmentId, sortOrder: productConfigurationGroupOption.sortOrder }).from(productConfigurationGroupOption).where(and(inArray(productConfigurationGroupOption.productConfigurationGroupId, groups.map((group) => group.id)), eq(productConfigurationGroupOption.active, true), isNull(productConfigurationGroupOption.archivedAt))).orderBy(asc(productConfigurationGroupOption.sortOrder)) : [];
  const explicitGroupForAssignment = new Map(groupOptionRows.map((row) => [row.assignmentId, row.groupId]));

  const packages = profile
    ? await db.select({ grossWeightGrams: shippingPackage.grossWeightGrams }).from(shippingPackage).where(eq(shippingPackage.shippingProfileId, profile.id))
    : [];

  return {
    variant,
    warehouse: targetWarehouse,
    basePriceMinor: price?.amountMinor ?? null,
    currency: price?.currency ?? 'RUB',
    estimatedGrossWeightGrams: packages.length > 0 ? packages.reduce((total, item) => total + item.grossWeightGrams, 0) : null,
    options: optionData.assignments.filter((assignment) => explicitGroupForAssignment.has(assignment.assignmentId) || assignment.groupId !== null).map((assignment) => ({
      assignmentId: assignment.assignmentId,
      groupId: explicitGroupForAssignment.get(assignment.assignmentId) ?? assignment.groupId,
      code: assignment.code,
      publicName: assignment.customerActionLabel ?? assignment.publicName,
      selectedResultLabel: assignment.customerSelectedLabel ?? assignment.publicName,
      description: assignment.detailedExplanation ?? assignment.shortExplanation,
      inputType: assignment.inputType,
      required: assignment.required,
      chargeScope: assignment.chargeScope,
      defaultChoiceId: assignment.defaultChoiceId,
      choices: assignment.choices,
      rules: assignment.rules.map((rule) => ({
        effect: rule.effect,
        subject: rule.subjectType,
        operator: rule.operator,
        values: [rule.variantSide, rule.vehicleBodyId, rule.fitmentAttributeValueId, rule.productCategoryId, rule.optionChoiceId].filter((value): value is string => value !== null),
      })),
      media: assignment.media,
    })),
    groups,
  };
}
