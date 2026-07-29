import { describe, expect, it } from 'vitest';

import {
  allowedProductionTransitions,
  calculateProductionProgress,
  canTransitionProductionJob,
  productionToolEligibility,
  transitionProductionJobLifecycle,
} from './production.js';

describe('production job lifecycle', () => {
  it('allows only the declared forward and cancellation transitions', () => {
    expect(allowedProductionTransitions('draft')).toEqual(['ready', 'cancelled']);
    expect(allowedProductionTransitions('in_progress')).toEqual([
      'paused',
      'completed',
      'cancelled',
    ]);
    expect(canTransitionProductionJob('paused', 'in_progress')).toBe(true);
    expect(canTransitionProductionJob('ready', 'completed')).toBe(false);
    expect(canTransitionProductionJob('completed', 'cancelled')).toBe(false);
  });

  it('calculates bounded completion progress', () => {
    expect(calculateProductionProgress(25, 100)).toBe(25);
    expect(calculateProductionProgress(110, 100)).toBe(100);
    expect(calculateProductionProgress(1, 0)).toBe(0);
  });

  it('sets execution timestamps without resetting the first start', () => {
    const firstStart = new Date('2026-07-29T01:00:00Z');
    expect(
      transitionProductionJobLifecycle(
        { startedAt: null, status: 'ready' },
        'in_progress',
        firstStart,
      ),
    ).toEqual({
      completedAt: null,
      startedAt: firstStart,
      status: 'in_progress',
    });

    const completedAt = new Date('2026-07-29T02:00:00Z');
    expect(
      transitionProductionJobLifecycle(
        { startedAt: firstStart, status: 'in_progress' },
        'completed',
        completedAt,
      ),
    ).toEqual({
      completedAt,
      startedAt: firstStart,
      status: 'completed',
    });
  });

  it.each([
    [{ active: false, archivedAt: null, currentShots: 0, nextServiceAtShots: null, status: 'production' }, 'inactive'],
    [{ active: true, archivedAt: new Date(), currentShots: 0, nextServiceAtShots: null, status: 'archived' }, 'archived'],
    [{ active: true, archivedAt: null, currentShots: 0, nextServiceAtShots: null, status: 'repair' }, 'repair'],
    [{ active: true, archivedAt: null, currentShots: 500, nextServiceAtShots: 500, status: 'production' }, 'service_due'],
  ] as const)('rejects an unavailable tool because it is %s', (state, reason) => {
    expect(productionToolEligibility(state)).toEqual({ eligible: false, reason });
  });

  it('accepts an active serviceable tool', () => {
    expect(
      productionToolEligibility({
        active: true,
        archivedAt: null,
        currentShots: 499,
        nextServiceAtShots: 500,
        status: 'maintenance',
      }),
    ).toEqual({ eligible: true });
  });
});
