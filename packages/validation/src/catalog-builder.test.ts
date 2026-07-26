import { describe, expect, it } from 'vitest';

import { productBuilderInput, publicationIssues, vehicleBuilderInput } from './catalog.js';

describe('Catalog Builder validation', () => {
  it('accepts a canonical vehicle creation payload without adding public taxonomy levels', () => {
    const result = vehicleBuilderInput.parse({ manufacturerName: 'Toyota', manufacturerSlug: 'toyota', modelName: 'Land Cruiser', modelSlug: 'land-cruiser', bodyCode: '100', bodySlug: '100', productionYearFrom: 1998, productionYearTo: 2007, description: null });
    expect(result.bodyCode).toBe('100');
  });

  it('rejects an invalid vehicle year range', () => {
    expect(() => vehicleBuilderInput.parse({ manufacturerName: 'Toyota', manufacturerSlug: 'toyota', modelName: 'Land Cruiser', modelSlug: 'land-cruiser', bodyCode: '100', bodySlug: '100', productionYearFrom: 2007, productionYearTo: 1998, description: null })).toThrow();
  });

  it('requires a canonical product identity and one physical base variant on creation', () => {
    expect(() => productBuilderInput.parse({ categoryId: 'not-a-uuid', vehicleBodyId: 'not-a-uuid', internalName: '', publicName: '', slug: 'Bad Slug', sku: '', side: 'middle', shortDescription: null, fullDescription: null, defaultLeadTimeMinDays: null, defaultLeadTimeMaxDays: null, warehouseId: 'not-a-uuid', basePriceMinor: -1 })).toThrow();
  });

  it('blocks publication when a required canonical fact is missing', () => {
    expect(publicationIssues({ hasFitment: true, hasMedia: false, hasPrice: true, hasAssignments: false, scenarioStatus: null })).toContain('Назначьте главное изображение.');
  });

  it('requires a published scenario when a product has active configuration assignments', () => {
    expect(publicationIssues({ hasFitment: true, hasMedia: true, hasPrice: true, hasAssignments: true, scenarioStatus: 'draft' })).toHaveLength(1);
    expect(publicationIssues({ hasFitment: true, hasMedia: true, hasPrice: true, hasAssignments: true, scenarioStatus: 'published' })).toHaveLength(0);
  });
});
