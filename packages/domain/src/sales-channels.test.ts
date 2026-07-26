import { describe, expect, it } from 'vitest';

import { avitoMockAdapter, farpostMockAdapter } from './sales-channels/mock-adapters.js';
import { resolveChannelPrice, type NormalizedExportRecord } from './sales-channels.js';

const record: NormalizedExportRecord = {
  internalItemId: 'item-1', sku: 'LC100-STD-L', title: 'Крыло Land Cruiser 100', description: 'Тест', priceMinor: 125_000, currency: 'RUB', quantity: 1, availabilityStatus: 'in_stock', condition: 'new', imageUrls: ['https://cdn.example.test/image.jpg'], canonicalProductUrl: 'https://okrylyaet.example/toyota/land-cruiser/100',
};

describe('sales channel foundation', () => {
  it('resolves a one-way channel price rule without circular references', () => {
    expect(resolveChannelPrice(100_000, { source: 'canonical_price', adjustment: 'percentage_markup', percentage: 10, rounding: 'nearest_10_rub' }).priceMinor).toBe(110_000);
  });

  it('creates escaped normalized CSV and XML exports', () => {
    expect(farpostMockAdapter.generateExport([{ ...record, title: 'Крыло, "левое"' }], 'csv').body).toContain('"Крыло, ""левое"""');
    expect(avitoMockAdapter.generateExport([{ ...record, title: 'Крыло & защита' }], 'xml').body).toContain('Крыло &amp; защита');
  });

  it('keeps mock API publication explicitly unsupported', async () => {
    await expect(farpostMockAdapter.publishListing(record, 'idempotency-key')).resolves.toEqual({ supported: false });
  });
});
