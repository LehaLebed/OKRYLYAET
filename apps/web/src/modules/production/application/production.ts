import {
  createProductionJob,
  listProductionJobs,
  listProductionProducts,
  productionJobDashboardSummary,
  resolveProductionJob,
  transitionProductionJob,
  type ProductionJobListInput,
  type ProductionJobWriteInput,
} from '@okrylyaet/db/production';

import { toolingRegistry } from '../../tooling';

export const productionRegistry = {
  create: createProductionJob,
  list: listProductionJobs,
  listProducts: listProductionProducts,
  listToolSelections: toolingRegistry.listProductionSelections,
  resolve: resolveProductionJob,
  summary: productionJobDashboardSummary,
  transition: transitionProductionJob,
};

export type { ProductionJobListInput, ProductionJobWriteInput };
export type ProductionJobListRecord = Awaited<
  ReturnType<typeof listProductionJobs>
>[number];
export type ProductionJobRecord = NonNullable<
  Awaited<ReturnType<typeof resolveProductionJob>>
>;
export type ProductionJobSummary = Awaited<
  ReturnType<typeof productionJobDashboardSummary>
>;
export type ProductionProductFilter = Awaited<
  ReturnType<typeof listProductionProducts>
>[number];
