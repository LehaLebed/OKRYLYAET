import { describe, expect, it } from 'vitest';

import { getInventoryDashboard, getReceiptEligibleProductionJobs, getPhysicalInventoryItemWorkspace, receiveProductionJob } from './physical-inventory';
import { seedCatalogFoundation, seedVehicleTaxonomy } from './seed/index';
import { seedPhysicalInventory } from './seed/physical-inventory';
import { seedProductionJobs } from './seed/production-jobs';

const databaseAvailable = Boolean(process.env.DATABASE_URL);

describe.skipIf(!databaseAvailable)('physical inventory PostgreSQL integration', () => {
  it('keeps individual physical passports and receives a job only once', async () => {
    await seedVehicleTaxonomy();
    await seedCatalogFoundation();
    await seedProductionJobs();
    await seedPhysicalInventory();

    const dashboard = await getInventoryDashboard();
    expect(dashboard.items.some((item) => item.preparationState === 'prepared_configured')).toBe(true);
    expect(dashboard.items.some((item) => item.inventoryStatus === 'reserved')).toBe(true);
    expect(dashboard.items.some((item) => item.inventoryStatus === 'quarantined')).toBe(true);
    const item = dashboard.items.find((candidate) => candidate.preparationState === 'prepared_configured');
    expect(item?.inventoryNumber).toMatch(/^OKR-\d{6}$/);
    const workspace = await getPhysicalInventoryItemWorkspace(item!.id);
    expect(workspace?.qrPayload).toBe(`/control/inventory/items/${item!.id}`);

    expect(await getReceiptEligibleProductionJobs()).not.toHaveLength(0);
    const sourceJobId = workspace!.productionJobId!;
    await expect(receiveProductionJob({ jobId: sourceJobId, warehouseId: dashboard.items[0]!.warehouseId, actorSubject: 'integration-test' })).rejects.toThrow('уже');
  });
});
