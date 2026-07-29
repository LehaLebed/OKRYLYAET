import {
  activateToolForVariant,
  addToolMaintenance,
  archiveTool,
  createTool,
  incrementToolShots,
  listToolProducts,
  listTools,
  resolveProductTooling,
  resolveTool,
  restoreTool,
  toolDashboardSummary,
  updateTool,
  type ToolActivationInput,
  type ToolAttentionFilter,
  type ToolLifecycleAudit,
  type ToolListInput,
  type ToolMaintenanceInput,
  type ToolShotIncrementInput,
  type ToolWriteInput,
} from '@okrylyaet/db/tooling';

export const toolingRegistry = {
  activate: activateToolForVariant,
  addMaintenance: addToolMaintenance,
  archive: archiveTool,
  create: createTool,
  incrementShots: incrementToolShots,
  list: listTools,
  listProducts: listToolProducts,
  resolveProduct: resolveProductTooling,
  resolve: resolveTool,
  restore: restoreTool,
  summary: toolDashboardSummary,
  update: updateTool,
};

export type {
  ToolActivationInput,
  ToolAttentionFilter,
  ToolLifecycleAudit,
  ToolListInput,
  ToolMaintenanceInput,
  ToolShotIncrementInput,
  ToolWriteInput,
};
export type ToolListRecord = Awaited<ReturnType<typeof listTools>>[number];
export type ToolProduct = Awaited<ReturnType<typeof listToolProducts>>[number];
export type ToolRecord = NonNullable<Awaited<ReturnType<typeof resolveTool>>>;
export type ToolDashboardSummary = Awaited<ReturnType<typeof toolDashboardSummary>>;
export type ProductToolingCompatibility = Awaited<ReturnType<typeof resolveProductTooling>>;
