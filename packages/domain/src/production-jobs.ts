export type ProductionJobState = {
  jobId: string;
  stageCode: string;
  completed: boolean;
};

/** A group summarizes independent physical jobs; it never overwrites their state. */
export function isProductionGroupComplete(jobs: readonly ProductionJobState[]) {
  return jobs.length > 0 && jobs.every((job) => job.completed || job.stageCode === 'completed');
}

export function canChangeProductionConfiguration(input: { hasCompletedIrreversibleOperation: boolean }) {
  return !input.hasCompletedIrreversibleOperation;
}
