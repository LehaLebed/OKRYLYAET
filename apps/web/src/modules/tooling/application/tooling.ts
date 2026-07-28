import {
  addToolMaintenance,
  archiveTool,
  createTool,
  incrementToolShots,
  listToolProducts,
  listTools,
  resolveTool,
  restoreTool,
  toolDashboardSummary,
  updateTool,
  type ToolAttentionFilter,
  type ToolListInput,
  type ToolMaintenanceInput,
  type ToolShotIncrementInput,
  type ToolWriteInput,
} from '@okrylyaet/db/tooling';

export const toolingRegistry = {
  addMaintenance: addToolMaintenance,
  archive: archiveTool,
  create: createTool,
  incrementShots: incrementToolShots,
  list: listTools,
  listProducts: listToolProducts,
  resolve: resolveTool,
  restore: restoreTool,
  summary: toolDashboardSummary,
  update: updateTool,
};

export type {
  ToolAttentionFilter,
  ToolListInput,
  ToolMaintenanceInput,
  ToolShotIncrementInput,
  ToolWriteInput,
};
export type ToolListRecord = Awaited<ReturnType<typeof listTools>>[number];
export type ToolProduct = Awaited<ReturnType<typeof listToolProducts>>[number];
export type ToolRecord = NonNullable<Awaited<ReturnType<typeof resolveTool>>>;
export type ToolDashboardSummary = Awaited<ReturnType<typeof toolDashboardSummary>>;
