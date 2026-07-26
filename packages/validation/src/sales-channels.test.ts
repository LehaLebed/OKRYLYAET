import { describe, expect, it } from 'vitest';

import { channelPriceRule } from './sales-channels.js';

describe('sales channel validation', () => {
  it('requires a warehouse for a warehouse price source', () => {
    expect(channelPriceRule.safeParse({ source: 'warehouse_price', adjustment: 'none', rounding: 'none' }).success).toBe(false);
  });

  it('accepts a fixed channel price without a circular source rule', () => {
    expect(channelPriceRule.safeParse({ source: 'canonical_price', adjustment: 'fixed_price', amountMinor: 100_000, rounding: 'nearest_1_rub' }).success).toBe(true);
  });
});
