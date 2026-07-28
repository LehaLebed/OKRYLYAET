import { describe, expect, it } from 'vitest';

import { calculateNextServiceThreshold } from './tooling';

describe('tooling service threshold policy', () => {
  it('initializes a missing threshold from the current counter', () => {
    expect(calculateNextServiceThreshold({
      currentShots: 620,
      nextServiceAtShots: null,
      serviceInterval: 500,
    })).toBe(1_120);
  });

  it('keeps an existing due threshold until planned maintenance is recorded', () => {
    expect(calculateNextServiceThreshold({
      currentShots: 1_020,
      nextServiceAtShots: 1_000,
      serviceInterval: 500,
    })).toBe(1_000);
  });

  it('moves the threshold after planned maintenance', () => {
    expect(calculateNextServiceThreshold({
      afterScheduledMaintenance: true,
      currentShots: 1_020,
      nextServiceAtShots: 1_000,
      serviceInterval: 500,
    })).toBe(1_520);
  });
});
