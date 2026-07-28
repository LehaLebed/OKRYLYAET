import { z } from 'zod';

const code = z.string().trim().toUpperCase().regex(/^[A-Z][A-Z0-9_]{1,79}$/);
const uuid = z.string().uuid();

export const configurationGroupInput = z.object({
  productId: uuid,
  customerTitle: z.string().trim().min(2).max(200),
  customerDescription: z.string().trim().max(1_000).nullable().optional(),
  internalDescription: z.string().trim().max(1_000).nullable().optional(),
  presentationType: z.enum(['segmented_control', 'radio_cards', 'image_cards', 'checkbox_list', 'switch_list', 'select']),
  displayScope: z.enum(['whole_item', 'whole_bundle', 'each_component', 'left_component', 'right_component', 'selected_component']),
  required: z.boolean(),
});

export const configurationOptionInput = z.object({
  code,
  customerName: z.string().trim().min(2).max(200),
  productionName: z.string().trim().min(2).max(200),
  description: z.string().trim().max(5_000).nullable().optional(),
  helpText: z.string().trim().max(5_000).nullable().optional(),
  inputType: z.enum(['boolean', 'single_choice', 'multiple_choice']),
  choiceName: z.string().trim().min(2).max(200),
  choiceProductionName: z.string().trim().min(2).max(200),
});

export const optionEffectInput = z.object({
  assignmentId: uuid,
  choiceId: uuid,
  effectType: z.enum(['none', 'fixed_amount', 'percentage']),
  amountMinor: z.number().int().min(0).default(0),
  percentageBasisPoints: z.number().int().min(0).max(100_000).nullable().optional(),
}).superRefine((value, context) => {
  if (value.effectType === 'percentage' && value.percentageBasisPoints == null) context.addIssue({ code: z.ZodIssueCode.custom, message: 'Процентный эффект требует значение.' });
});

export const optionRuleInput = z.object({ assignmentId: uuid, effect: z.enum(['visibility', 'requirement', 'prohibition']), subjectVariantSide: z.enum(['left', 'right', 'none']) });
export const operationMappingInput = z.object({ assignmentId: uuid, choiceId: uuid, operationId: uuid, appliesScope: z.enum(['whole_item', 'whole_bundle', 'each_component', 'left_component', 'right_component', 'selected_component']), irreversibleOnCompletion: z.boolean() });
