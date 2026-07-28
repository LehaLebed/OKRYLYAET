import { describe, expect, it } from 'vitest';

import { listCatalogIntelligence } from './catalog-intelligence';
import { seedCatalogFoundation, seedCatalogIntelligenceFixtures, seedVehicleTaxonomy } from './seed/index';

const databaseAvailable = Boolean(process.env.DATABASE_URL);

describe.skipIf(!databaseAvailable)('catalog intelligence PostgreSQL integration', () => {
  it('projects an idempotent, searchable canonical catalog without a second search store', async () => {
    await seedVehicleTaxonomy();
    await seedCatalogFoundation();
    await seedCatalogIntelligenceFixtures();
    await seedCatalogIntelligenceFixtures();

    const rows = await listCatalogIntelligence();
    const lc100 = rows.find((row) => row.sku === 'LC100-FENDER-L');
    const fixtures = rows.filter((row) => row.sku.startsWith('DEMO-'));

    expect(fixtures).toHaveLength(49);
    expect(lc100).toMatchObject({ manufacturer: 'Toyota', model: 'Land Cruiser', body: '100' });
    expect(lc100?.aliases).toContain('UZJ100');
    expect(lc100?.oemNumbers).toContain('53802-60080');
    expect(rows.some((row) => row.catalogStatus === 'published')).toBe(true);
    expect(rows.some((row) => row.catalogStatus === 'draft')).toBe(true);
    expect(rows.some((row) => row.catalogStatus === 'archived')).toBe(true);
    expect(rows.some((row) => row.inventory > 0)).toBe(true);
    expect(rows.some((row) => row.inventory === 0)).toBe(true);
  });
});
