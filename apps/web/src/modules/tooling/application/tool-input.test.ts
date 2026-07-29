import { describe, expect, it } from 'vitest';

import {
  toolActivationInputFromFormData,
  toolInputFromFormData,
  toolMaintenanceInputFromFormData,
  toolShotIncrementInputFromFormData,
} from './tool-input';

function validFormData() {
  const formData = new FormData();
  const entries = {
    currentShots: '120',
    internalNumber: 'M-001',
    manufacturedAt: '',
    manufacturer: '',
    maxShots: '1000',
    name: 'Матрица крыла',
    nextServiceAtShots: '250',
    notes: '',
    purchasePrice: '125000',
    purchasedAt: '',
    serviceInterval: '250',
    status: 'draft',
    storageLocation: 'М-01',
    version: '1',
  };

  for (const [key, value] of Object.entries(entries)) {
    formData.set(key, value);
  }
  formData.append('variantIds', 'ecb98eb4-cdf5-441d-84a5-4b77664a9904');
  formData.append('variantIds', 'f3649e75-2d5b-4fb5-9fea-2f98efcb5398');

  return formData;
}

describe('tool input boundary', () => {
  it('normalizes the form and stores money in minor units', () => {
    const result = toolInputFromFormData(validFormData());
    expect(result).toMatchObject({
      data: {
        currentShots: 120,
        purchasePriceMinor: 12_500_000,
        status: 'draft',
        variantIds: [
          'ecb98eb4-cdf5-441d-84a5-4b77664a9904',
          'f3649e75-2d5b-4fb5-9fea-2f98efcb5398',
        ],
      },
    });
  });

  it('rejects archived as an editable status', () => {
    const formData = validFormData();
    formData.set('status', 'archived');
    expect(toolInputFromFormData(formData)).toHaveProperty('fieldErrors.status');
  });

  it('rejects a zero maximum resource', () => {
    const formData = validFormData();
    formData.set('maxShots', '0');
    expect(toolInputFromFormData(formData)).toHaveProperty('fieldErrors.maxShots');
  });

  it('validates a maintenance event and keeps its recorder separate from performer', () => {
    const formData = new FormData();
    formData.set('comment', 'Проверены рабочие поверхности');
    formData.set('idempotencyKey', 'e0283d19-e1c6-4d75-a948-659b8123c360');
    formData.set('occurredOn', '2026-07-29');
    formData.set('performedBy', 'Алексей');
    formData.set('shotCountAtEvent', '620');
    formData.set('type', 'diagnostics');

    expect(toolMaintenanceInputFromFormData(formData, 'owner@example.test')).toMatchObject({
      data: {
        performedBy: 'Алексей',
        recordedBySubject: 'owner@example.test',
        shotCountAtEvent: 620,
        type: 'diagnostics',
      },
    });
  });

  it('requires a positive whole shot increment', () => {
    const formData = new FormData();
    formData.set('idempotencyKey', 'e0283d19-e1c6-4d75-a948-659b8123c360');
    formData.set('quantity', '0');

    expect(
      toolShotIncrementInputFromFormData(
        formData,
        '2026-07-29',
        'owner@example.test',
      ),
    ).toHaveProperty('fieldErrors.quantity');
  });

  it('validates a product-scoped activation request', () => {
    const formData = new FormData();
    formData.set('idempotencyKey', 'e0283d19-e1c6-4d75-a948-659b8123c360');
    formData.set('productVariantId', 'ecb98eb4-cdf5-441d-84a5-4b77664a9904');
    formData.set('replacementToolId', 'f3649e75-2d5b-4fb5-9fea-2f98efcb5398');

    expect(
      toolActivationInputFromFormData(
        formData,
        '72cc8300-6fd9-43db-90d3-931b2a318e1d',
        {
          occurredOn: '2026-07-29',
          recordedBySubject: 'owner@example.test',
        },
      ),
    ).toMatchObject({
      data: {
        productId: '72cc8300-6fd9-43db-90d3-931b2a318e1d',
        replacementToolId: 'f3649e75-2d5b-4fb5-9fea-2f98efcb5398',
      },
    });
  });
});
