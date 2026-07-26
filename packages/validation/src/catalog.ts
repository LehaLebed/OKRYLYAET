import { z } from 'zod';

export const productSlug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const productVariantInput = z.object({ sku: z.string().min(3).max(100), side: z.enum(['left', 'right', 'none']), madeToOrder: z.boolean(), defaultProductionLeadTimeDays: z.number().int().min(0).max(365).optional() }).strict();
export const bundleItemInput = z.object({ productVariantId: z.string().uuid(), quantity: z.number().int().positive() });
export const warehousePriceInput = z.object({ warehouseId: z.string().uuid(), sellableItemId: z.string().uuid(), amountMinor: z.number().int().min(0), compareAtAmountMinor: z.number().int().min(0).optional(), currency: z.literal('RUB') }).superRefine((value, context) => {
  if (value.compareAtAmountMinor !== undefined && value.compareAtAmountMinor < value.amountMinor) context.addIssue({ code: z.ZodIssueCode.custom, message: 'Compare-at price cannot be lower than sale price.' });
});

const catalogSlug = productSlug;

export const vehicleBuilderInput = z.object({
  manufacturerName: z.string().trim().min(2).max(120),
  manufacturerSlug: catalogSlug,
  modelName: z.string().trim().min(2).max(160),
  modelSlug: catalogSlug,
  bodyCode: z.string().trim().min(1).max(64),
  bodySlug: catalogSlug,
  productionYearFrom: z.number().int().min(1886).max(2200).nullable(),
  productionYearTo: z.number().int().min(1886).max(2200).nullable(),
  description: z.string().trim().max(4_000).nullable(),
}).superRefine((value, context) => {
  if (value.productionYearFrom && value.productionYearTo && value.productionYearTo < value.productionYearFrom) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: 'Production year range is invalid.', path: ['productionYearTo'] });
  }
});

export const productBuilderInput = z.object({
  categoryId: z.string().uuid(),
  vehicleBodyId: z.string().uuid(),
  internalName: z.string().trim().min(2).max(240),
  publicName: z.string().trim().min(2).max(240),
  slug: catalogSlug,
  sku: z.string().trim().min(3).max(100),
  side: z.enum(['left', 'right', 'none']),
  shortDescription: z.string().trim().max(1_000).nullable(),
  fullDescription: z.string().trim().max(8_000).nullable(),
  defaultLeadTimeMinDays: z.number().int().min(0).max(365).nullable(),
  defaultLeadTimeMaxDays: z.number().int().min(0).max(365).nullable(),
  warehouseId: z.string().uuid(),
  basePriceMinor: z.number().int().min(0),
}).superRefine((value, context) => {
  if (value.defaultLeadTimeMinDays !== null && value.defaultLeadTimeMaxDays !== null && value.defaultLeadTimeMaxDays < value.defaultLeadTimeMinDays) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: 'Lead-time range is invalid.', path: ['defaultLeadTimeMaxDays'] });
  }
});

export const mediaRegistrationInput = z.object({
  fileName: z.string().trim().min(1).max(240),
  mediaRole: z.enum(['MAIN_PRODUCT', 'ON_VEHICLE', 'WHITE_GELCOAT', 'BLACK_GELCOAT', 'INNER_STRUCTURE', 'FIBERGLASS', 'REINFORCEMENT', 'MOUNTING_HOLES', 'ANTENNA_OPENING', 'SIDE_REPEATER', 'MIRROR_INSERT', 'PACKAGING', 'PAIR', 'VIDEO', '360_VIEW']),
  altText: z.string().trim().min(3).max(500),
});

export function publicationIssues(input: { hasFitment: boolean; hasMedia: boolean; hasPrice: boolean; scenarioStatus: string | null; hasAssignments: boolean }) {
  const issues: string[] = [];
  if (!input.hasFitment) issues.push('Добавьте совместимость с автомобилем.');
  if (!input.hasMedia) issues.push('Назначьте главное изображение.');
  if (!input.hasPrice) issues.push('Укажите активную базовую цену.');
  if (input.hasAssignments && input.scenarioStatus !== 'published') issues.push('Опубликуйте сценарий конфигурации или отключите неиспользуемые опции.');
  return issues;
}
