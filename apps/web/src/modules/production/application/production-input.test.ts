import { describe, expect, it } from 'vitest';

import {
  productionJobInputFromFormData,
  productionJobListQuerySchema,
  productionTransitionFromFormData,
} from './production-input';

function validFormData() {
  const data = new FormData();
  data.set('internalNumber', 'PRD-001');
  data.set('notes', 'Пробный выпуск');
  data.set('productVariantId', 'ecb98eb4-cdf5-441d-84a5-4b77664a9904');
  data.set('quantity', '12');
  data.set('toolId', 'f3649e75-2d5b-4fb5-9fea-2f98efcb5398');
  return data;
}

describe('production input boundary', () => {
  it('normalizes a valid creation request', () => {
    expect(productionJobInputFromFormData(validFormData())).toEqual({
      data: {
        internalNumber: 'PRD-001',
        notes: 'Пробный выпуск',
        productVariantId: 'ecb98eb4-cdf5-441d-84a5-4b77664a9904',
        quantity: 12,
        toolId: 'f3649e75-2d5b-4fb5-9fea-2f98efcb5398',
      },
    });
  });

  it('rejects a non-positive quantity', () => {
    const data = validFormData();
    data.set('quantity', '0');
    expect(productionJobInputFromFormData(data)).toHaveProperty(
      'fieldErrors.quantity',
    );
  });

  it('accepts only known status transitions', () => {
    const data = new FormData();
    data.set('nextStatus', 'completed');
    expect(productionTransitionFromFormData(data)).toBe('completed');
    data.set('nextStatus', 'invented');
    expect(productionTransitionFromFormData(data)).toBeNull();
  });

  it('normalizes invalid registry filters to safe defaults', () => {
    expect(
      productionJobListQuerySchema.parse({
        productId: 'wrong',
        sort: 'wrong',
        status: 'wrong',
      }),
    ).toEqual({ sort: 'newest', status: 'all' });
  });
});
