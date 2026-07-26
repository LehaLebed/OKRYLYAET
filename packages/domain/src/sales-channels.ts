export const salesChannelCodes = ['farpost', 'avito', 'japancar'] as const;
export type SalesChannelCode = (typeof salesChannelCodes)[number] | (string & {});

export const exportFormats = ['csv', 'xml', 'xlsx', 'yml', 'json'] as const;
export type ExportFormat = (typeof exportFormats)[number];

export const availabilityPolicies = ['exact_quantity', 'in_stock_boolean', 'made_to_order', 'hide_when_out_of_stock'] as const;
export type AvailabilityPolicy = (typeof availabilityPolicies)[number];

export type NormalizedExportRecord = {
  internalItemId: string;
  sku: string;
  title: string;
  description: string;
  priceMinor: number;
  currency: 'RUB';
  quantity: number;
  availabilityStatus: 'in_stock' | 'made_to_order' | 'out_of_stock';
  manufacturer?: string;
  model?: string;
  bodyCode?: string;
  productCategory?: string;
  condition: 'new';
  leadTimeText?: string;
  imageUrls: string[];
  warehouse?: string;
  weightKg?: number;
  packageDimensionsMm?: { length: number; width: number; height: number };
  canonicalProductUrl: string;
};

export type ChannelPriceRule = {
  source: 'canonical_price' | 'warehouse_price';
  warehouseId?: string;
  adjustment: 'none' | 'fixed_price' | 'fixed_markup' | 'percentage_markup';
  amountMinor?: number;
  percentage?: number;
  rounding: 'none' | 'nearest_1_rub' | 'nearest_10_rub' | 'nearest_100_rub' | 'up_to_10_rub';
};

export type PriceResolution = { priceMinor: number; trace: string[] };

export function resolveChannelPrice(basePriceMinor: number, rule: ChannelPriceRule): PriceResolution {
  if (!Number.isInteger(basePriceMinor) || basePriceMinor < 0) {
    throw new Error('Base price must be a non-negative integer in kopeks.');
  }

  let priceMinor = basePriceMinor;
  const trace = [`source:${rule.source}`];

  if (rule.adjustment === 'fixed_price') {
    if (rule.amountMinor === undefined || !Number.isInteger(rule.amountMinor) || rule.amountMinor < 0) throw new Error('Fixed channel price is required.');
    priceMinor = rule.amountMinor;
    trace.push('adjustment:fixed_price');
  }

  if (rule.adjustment === 'fixed_markup') {
    if (rule.amountMinor === undefined || !Number.isInteger(rule.amountMinor)) throw new Error('Fixed markup is required.');
    priceMinor += rule.amountMinor;
    trace.push('adjustment:fixed_markup');
  }

  if (rule.adjustment === 'percentage_markup') {
    if (typeof rule.percentage !== 'number' || !Number.isFinite(rule.percentage)) throw new Error('Percentage markup is required.');
    priceMinor = Math.round(priceMinor * (1 + rule.percentage / 100));
    trace.push('adjustment:percentage_markup');
  }

  if (priceMinor < 0) throw new Error('A channel price cannot be negative.');

  const roundingDivisor = {
    none: 0,
    nearest_1_rub: 100,
    nearest_10_rub: 1_000,
    nearest_100_rub: 10_000,
    up_to_10_rub: 1_000,
  }[rule.rounding];

  if (roundingDivisor) {
    priceMinor = rule.rounding === 'up_to_10_rub'
      ? Math.ceil(priceMinor / roundingDivisor) * roundingDivisor
      : Math.round(priceMinor / roundingDivisor) * roundingDivisor;
    trace.push(`rounding:${rule.rounding}`);
  }

  return { priceMinor, trace };
}

export type ChannelValidationResult = { valid: true; errors: string[] } | { valid: false; errors: string[] };

export type GeneratedChannelExport = {
  format: ExportFormat;
  contentType: string;
  filename: string;
  body: string;
  recordCount: number;
};

export interface SalesChannelAdapter {
  readonly channelCode: SalesChannelCode;
  validateListing(record: NormalizedExportRecord): ChannelValidationResult;
  generateExport(records: NormalizedExportRecord[], format: Extract<ExportFormat, 'csv' | 'xml'>): GeneratedChannelExport;
  publishListing(record: NormalizedExportRecord, idempotencyKey: string): Promise<{ supported: boolean; externalListingId?: string }>;
  updateListing(externalListingId: string, record: NormalizedExportRecord, idempotencyKey: string): Promise<{ supported: boolean }>;
  deactivateListing(externalListingId: string, idempotencyKey: string): Promise<{ supported: boolean }>;
  getListingStatus(externalListingId: string): Promise<{ supported: boolean; status?: string }>;
}
