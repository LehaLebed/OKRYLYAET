import { z } from 'zod';

export const optionInputType = z.enum(['boolean', 'single_choice', 'multiple_choice']);
export const optionRuleOperator = z.enum(['equals', 'not_equals', 'in', 'not_in', 'selected', 'not_selected']);
export const optionRuleSubject = z.enum(['variant_side', 'vehicle_body', 'fitment_attribute', 'option_choice', 'product_category']);
export const optionHelpMediaInput = z.object({ mediaAssetId: z.string().uuid(), presentationType: z.enum(['static_image', 'gallery', 'video', 'overlay', 'before_after', 'three_d']), altText: z.string().trim().min(3).max(500), caption: z.string().trim().max(1_000).optional() });
export const productOptionInput = z.object({ code: z.string().regex(/^[A-Z][A-Z0-9_]{1,79}$/), publicName: z.string().trim().min(2).max(200), internalProductionName: z.string().trim().min(2).max(200), inputType: optionInputType, shortExplanation: z.string().trim().max(500).optional(), detailedExplanation: z.string().trim().max(10_000).optional() });
export const productConfigurationSelectionInput = z.object({ assignmentId: z.string().uuid(), choiceIds: z.array(z.string().uuid()).max(20), appliesTo: z.enum(['configuration', 'bundle', 'component']).default('configuration'), productVariantId: z.string().uuid().optional() });
export const productConfigurationInput = z.object({ productVariantId: z.string().uuid().optional(), bundleId: z.string().uuid().optional(), vehicleBodyId: z.string().uuid().optional(), selections: z.array(productConfigurationSelectionInput).max(100) }).superRefine((value, context) => {
  if (Boolean(value.productVariantId) === Boolean(value.bundleId)) context.addIssue({ code: z.ZodIssueCode.custom, message: 'Select exactly one base variant or bundle.' });
  for (const selection of value.selections) if (selection.appliesTo === 'component' && !selection.productVariantId) context.addIssue({ code: z.ZodIssueCode.custom, message: 'A component selection requires a physical variant.' });
});
