import { describe, expect, it } from 'vitest';

import { canChangeProductionConfiguration, isProductionGroupComplete } from './production-jobs.js';

describe('production group policy', () => {
  it('keeps physical left and right jobs independent while summarising the group', () => {
    expect(isProductionGroupComplete([
      { jobId: 'left', stageCode: 'completed', completed: true },
      { jobId: 'right', stageCode: 'forming', completed: false },
    ])).toBe(false);
  });

  it('locks an incompatible change after an irreversible operation completes', () => {
    expect(canChangeProductionConfiguration({ hasCompletedIrreversibleOperation: false })).toBe(true);
    expect(canChangeProductionConfiguration({ hasCompletedIrreversibleOperation: true })).toBe(false);
  });
});
