import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm';

import { database } from './client';
import {
  mediaAsset,
  productOption,
  productOptionAssignment,
  productOptionAssignmentChoice,
  productOptionChoice,
  productOptionMedia,
  productOptionPriceEffectRevision,
  productOptionRule,
  productVariant,
} from './schema';

/** Public catalog contract for configuration UI; it deliberately excludes pricing and inventory tables. */
export async function resolveProductOptionsForVariant(productVariantId: string) {
  const db = database();
  const [variant] = await db.select({ productId: productVariant.productId, side: productVariant.side }).from(productVariant).where(and(eq(productVariant.id, productVariantId), eq(productVariant.active, true), isNull(productVariant.archivedAt))).limit(1);
  if (!variant) return null;
  const assignments = await db.select({ assignmentId: productOptionAssignment.id, productOptionId: productOption.id, groupId: productOptionAssignment.productConfigurationGroupId, code: productOption.code, publicName: productOption.publicName, customerActionLabel: productOptionAssignment.customerActionLabel, customerSelectedLabel: productOptionAssignment.customerSelectedLabel, managerSummaryLabel: productOptionAssignment.managerSummaryLabel, productionInstructionLabel: productOptionAssignment.productionInstructionLabel, configurationScope: productOptionAssignment.configurationScope, extensionClass: productOptionAssignment.extensionClass, shortExplanation: productOption.shortExplanation, detailedExplanation: productOption.detailedExplanation, customerReceivesText: productOption.customerReceivesText, recommendedWhenText: productOption.recommendedWhenText, inputType: productOption.inputType, required: productOptionAssignment.required, chargeScope: productOptionAssignment.chargeScope, defaultChoiceId: productOptionAssignment.defaultChoiceId, recommendedChoiceId: productOptionAssignment.recommendedChoiceId }).from(productOptionAssignment).innerJoin(productOption, eq(productOptionAssignment.productOptionId, productOption.id)).where(and(eq(productOptionAssignment.productId, variant.productId), eq(productOptionAssignment.active, true), isNull(productOptionAssignment.archivedAt), eq(productOption.active, true), isNull(productOption.archivedAt))).orderBy(asc(productOptionAssignment.sortOrder));
  if (assignments.length === 0) return { side: variant.side, assignments: [] };

  const optionIds = assignments.map((assignment) => assignment.productOptionId);
  const assignmentIds = assignments.map((assignment) => assignment.assignmentId);
  const [choices, overrides, revisions, rules, media] = await Promise.all([
    db.select({ optionId: productOptionChoice.productOptionId, id: productOptionChoice.id, code: productOptionChoice.code, publicName: productOptionChoice.publicName, shortExplanation: productOptionChoice.shortExplanation, detailedExplanation: productOptionChoice.detailedExplanation, internalProductionName: productOptionChoice.internalProductionName, priceAdjustmentMinor: productOptionChoice.priceAdjustmentMinor, weightAdjustmentGrams: productOptionChoice.weightAdjustmentGrams, leadTimeAdjustmentDays: productOptionChoice.leadTimeAdjustmentDays, productionTimeMinutes: productOptionChoice.productionTimeMinutes }).from(productOptionChoice).where(and(inArray(productOptionChoice.productOptionId, optionIds), eq(productOptionChoice.active, true), isNull(productOptionChoice.archivedAt))).orderBy(asc(productOptionChoice.sortOrder)),
    db.select({ assignmentId: productOptionAssignmentChoice.productOptionAssignmentId, choiceId: productOptionAssignmentChoice.productOptionChoiceId, priceAdjustmentMinor: productOptionAssignmentChoice.priceAdjustmentMinor, weightAdjustmentGrams: productOptionAssignmentChoice.weightAdjustmentGrams, leadTimeAdjustmentDays: productOptionAssignmentChoice.leadTimeAdjustmentDays, productionTimeMinutes: productOptionAssignmentChoice.productionTimeMinutes }).from(productOptionAssignmentChoice).where(inArray(productOptionAssignmentChoice.productOptionAssignmentId, assignmentIds)),
    db.select({ assignmentId: productOptionPriceEffectRevision.productOptionAssignmentId, choiceId: productOptionPriceEffectRevision.productOptionChoiceId, effectType: productOptionPriceEffectRevision.effectType, amountMinor: productOptionPriceEffectRevision.amountMinor, percentageBasisPoints: productOptionPriceEffectRevision.percentageBasisPoints }).from(productOptionPriceEffectRevision).where(and(inArray(productOptionPriceEffectRevision.productOptionAssignmentId, assignmentIds), eq(productOptionPriceEffectRevision.status, 'active'), isNull(productOptionPriceEffectRevision.archivedAt))).orderBy(desc(productOptionPriceEffectRevision.validFrom)),
    db.select({ assignmentId: productOptionRule.productOptionAssignmentId, effect: productOptionRule.effect, subjectType: productOptionRule.subjectType, operator: productOptionRule.operator, variantSide: productOptionRule.subjectVariantSide, vehicleBodyId: productOptionRule.subjectVehicleBodyId, fitmentAttributeValueId: productOptionRule.subjectFitmentAttributeValueId, productCategoryId: productOptionRule.subjectProductCategoryId, optionChoiceId: productOptionRule.subjectProductOptionChoiceId }).from(productOptionRule).where(and(inArray(productOptionRule.productOptionAssignmentId, assignmentIds), eq(productOptionRule.active, true), isNull(productOptionRule.archivedAt))).orderBy(asc(productOptionRule.sortOrder)),
    db.select({ optionId: productOptionMedia.productOptionId, objectKey: mediaAsset.objectKey, altText: productOptionMedia.altText, caption: productOptionMedia.caption, presentationType: productOptionMedia.presentationType }).from(productOptionMedia).innerJoin(mediaAsset, eq(productOptionMedia.mediaAssetId, mediaAsset.id)).where(and(inArray(productOptionMedia.productOptionId, optionIds), eq(mediaAsset.processingStatus, 'ready'), isNull(mediaAsset.archivedAt))).orderBy(asc(productOptionMedia.sortOrder)),
  ]);

  return {
    side: variant.side,
    assignments: assignments.map((assignment) => ({
      ...assignment,
      choices: choices.filter((choice) => choice.optionId === assignment.productOptionId).map((choice) => {
        const override = overrides.find((candidate) => candidate.assignmentId === assignment.assignmentId && candidate.choiceId === choice.id);
        const revision = revisions.find((candidate) => candidate.assignmentId === assignment.assignmentId && candidate.choiceId === choice.id);
        return {
          ...choice,
          priceAdjustmentMinor: revision?.effectType === 'fixed_amount' ? revision.amountMinor : revision?.effectType === 'none' ? 0 : override?.priceAdjustmentMinor ?? choice.priceAdjustmentMinor,
          priceEffectType: (revision?.effectType === 'none' || revision?.effectType === 'percentage' ? revision.effectType : 'fixed_amount') as 'none' | 'fixed_amount' | 'percentage',
          percentageBasisPoints: revision?.percentageBasisPoints ?? null,
          weightAdjustmentGrams: override?.weightAdjustmentGrams ?? choice.weightAdjustmentGrams,
          leadTimeAdjustmentDays: override?.leadTimeAdjustmentDays ?? choice.leadTimeAdjustmentDays,
          productionTimeMinutes: override?.productionTimeMinutes ?? choice.productionTimeMinutes,
        };
      }),
      rules: rules.filter((rule) => rule.assignmentId === assignment.assignmentId),
      media: media.filter((item) => item.optionId === assignment.productOptionId),
    })),
  };
}

export async function resolveOptionHelpMedia(productOptionId: string, productOptionChoiceId?: string) {
  const db = database();
  return db.select({ id: productOptionMedia.id, presentationType: productOptionMedia.presentationType, altText: productOptionMedia.altText, caption: productOptionMedia.caption, objectKey: mediaAsset.objectKey, mediaType: mediaAsset.mediaType }).from(productOptionMedia).innerJoin(mediaAsset, eq(productOptionMedia.mediaAssetId, mediaAsset.id)).where(and(productOptionChoiceId ? eq(productOptionMedia.productOptionChoiceId, productOptionChoiceId) : eq(productOptionMedia.productOptionId, productOptionId), eq(mediaAsset.processingStatus, 'ready'), isNull(mediaAsset.archivedAt))).orderBy(asc(productOptionMedia.sortOrder));
}
