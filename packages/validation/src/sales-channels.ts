import { z } from 'zod';

const uuid = z.string().uuid();
const nonNegativeMoney = z.number().int().min(0);

export const salesChannelCode = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const exportFormat = z.enum(['csv', 'xml', 'xlsx', 'yml', 'json']);
export const availabilityPolicy = z.enum(['exact_quantity', 'in_stock_boolean', 'made_to_order', 'hide_when_out_of_stock']);

export const channelPriceRule = z.object({
  source: z.enum(['canonical_price', 'warehouse_price']),
  warehouseId: uuid.optional(),
  adjustment: z.enum(['none', 'fixed_price', 'fixed_markup', 'percentage_markup']),
  amountMinor: nonNegativeMoney.optional(),
  percentage: z.number().finite().min(-100).max(1_000).optional(),
  rounding: z.enum(['none', 'nearest_1_rub', 'nearest_10_rub', 'nearest_100_rub', 'up_to_10_rub']),
}).superRefine((value, context) => {
  if (value.source === 'warehouse_price' && !value.warehouseId) context.addIssue({ code: z.ZodIssueCode.custom, message: 'Warehouse price source requires warehouseId.' });
  if (value.adjustment === 'fixed_price' && value.amountMinor === undefined) context.addIssue({ code: z.ZodIssueCode.custom, message: 'Fixed price requires amountMinor.' });
  if (value.adjustment === 'fixed_markup' && value.amountMinor === undefined) context.addIssue({ code: z.ZodIssueCode.custom, message: 'Fixed markup requires amountMinor.' });
  if (value.adjustment === 'percentage_markup' && value.percentage === undefined) context.addIssue({ code: z.ZodIssueCode.custom, message: 'Percentage markup requires percentage.' });
});

export const channelListingInput = z.object({
  accountId: uuid,
  sellableItemId: uuid,
  enabled: z.boolean(),
  titleOverride: z.string().max(500).optional(),
  descriptionOverride: z.string().max(50_000).optional(),
  availabilityPolicy,
  safetyStock: z.number().int().min(0).default(0),
  warehouseIds: z.array(uuid).max(20),
  leadTimeText: z.string().max(500).optional(),
  priceRule: channelPriceRule,
});
