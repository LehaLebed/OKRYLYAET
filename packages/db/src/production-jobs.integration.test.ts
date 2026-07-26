import { describe, expect, it } from 'vitest';

import { listProductionBoard } from './production-jobs';
import { seedCatalogFoundation, seedVehicleTaxonomy } from './seed/index';
import { seedProductionJobs } from './seed/production-jobs';

const databaseAvailable = Boolean(process.env.DATABASE_URL);

describe.skipIf(!databaseAvailable)('production jobs PostgreSQL integration', () => {
  it('seeds a pair group with two independent physical jobs and configured stages', async () => {
    await seedVehicleTaxonomy();
    await seedCatalogFoundation();
    await seedProductionJobs();
    await seedProductionJobs();

    const board = await listProductionBoard();
    const pairJobs = board.jobs.filter((job) => job.groupTitle === 'Комплект передних крыльев LC100');
    expect(pairJobs).toHaveLength(2);
    expect(pairJobs.map((job) => job.side).sort()).toEqual(['left', 'right']);
    expect(pairJobs[0]!.id).not.toBe(pairJobs[1]!.id);
    expect(board.stages.map((stage) => stage.code)).toContain('quality_control');
  });
});
