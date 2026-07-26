import { z } from 'zod';

export const productSlug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const productVariantInput = z.object({ sku: z.string().min(3).max(100), side: z.enum(['left', 'right', 'none']), madeToOrder: z.boolean(), defaultProductionLeadTimeDays: z.number().int().min(0).max(365).optional() }).strict();
export const bundleItemInput = z.object({ productVariantId: z.string().uuid(), quantity: z.number().int().positive() });
export const warehousePriceInput = z.object({ warehouseId: z.string().uuid(), sellableItemId: z.string().uuid(), amountMinor: z.number().int().min(0), compareAtAmountMinor: z.number().int().min(0).optional(), currency: z.literal('RUB') }).superRefine((value, context) => {
  if (value.compareAtAmountMinor !== undefined && value.compareAtAmountMinor < value.amountMinor) context.addIssue({ code: z.ZodIssueCode.custom, message: 'Compare-at price cannot be lower than sale price.' });
});
