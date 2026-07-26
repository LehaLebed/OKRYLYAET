import { describe, expect, it } from 'vitest';
import { productVariantInput, warehousePriceInput } from './catalog.js';

describe('catalog validation', () => {
  it('keeps only physical left/right variants', () => {
    expect(productVariantInput.parse({ sku: 'LC100-FENDER-L', side: 'left', madeToOrder: false }).side).toBe('left');
    expect(productVariantInput.safeParse({ sku: 'LC100-REINF-L', side: 'left', execution: 'reinforced', madeToOrder: true }).success).toBe(false);
  });
  it('rejects an invalid compare-at price', () => {
    expect(warehousePriceInput.safeParse({ warehouseId: '11111111-1111-4111-8111-111111111111', sellableItemId: '22222222-2222-4222-8222-222222222222', amountMinor: 100, compareAtAmountMinor: 99, currency: 'RUB' }).success).toBe(false);
  });
});
