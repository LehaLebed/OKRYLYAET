export const productionJobStatuses = [
  'draft',
  'ready',
  'in_progress',
  'paused',
  'completed',
  'cancelled',
] as const;

export type ProductionJobStatus = (typeof productionJobStatuses)[number];

const transitions: Record<ProductionJobStatus, readonly ProductionJobStatus[]> = {
  cancelled: [],
  completed: [],
  draft: ['ready', 'cancelled'],
  in_progress: ['paused', 'completed', 'cancelled'],
  paused: ['in_progress', 'cancelled'],
  ready: ['in_progress', 'cancelled'],
};

export function allowedProductionTransitions(status: ProductionJobStatus) {
  return transitions[status];
}

export function canTransitionProductionJob(
  current: ProductionJobStatus,
  next: ProductionJobStatus,
) {
  return transitions[current].includes(next);
}

export function transitionProductionJobLifecycle(
  current: {
    startedAt: Date | null;
    status: ProductionJobStatus;
  },
  nextStatus: ProductionJobStatus,
  occurredAt: Date,
) {
  if (!canTransitionProductionJob(current.status, nextStatus)) {
    throw new Error('Production status transition is not allowed.');
  }

  return {
    completedAt: nextStatus === 'completed' ? occurredAt : null,
    startedAt:
      nextStatus === 'in_progress' && current.startedAt === null
        ? occurredAt
        : current.startedAt,
    status: nextStatus,
  };
}

export function calculateProductionProgress(completedQuantity: number, quantity: number) {
  if (quantity <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((completedQuantity / quantity) * 100)));
}

export type ProductionToolState = {
  active: boolean;
  archivedAt: Date | null;
  currentShots: number;
  nextServiceAtShots: number | null;
  status: string;
};

export type ProductionToolEligibility =
  | { eligible: true }
  | {
      eligible: false;
      reason: 'inactive' | 'archived' | 'repair' | 'service_due';
    };

export function productionToolEligibility(
  state: ProductionToolState,
): ProductionToolEligibility {
  if (!state.active) return { eligible: false, reason: 'inactive' };
  if (state.archivedAt !== null || state.status === 'archived') {
    return { eligible: false, reason: 'archived' };
  }
  if (state.status === 'repair') return { eligible: false, reason: 'repair' };
  if (
    state.nextServiceAtShots !== null &&
    state.currentShots >= state.nextServiceAtShots
  ) {
    return { eligible: false, reason: 'service_due' };
  }
  return { eligible: true };
}
