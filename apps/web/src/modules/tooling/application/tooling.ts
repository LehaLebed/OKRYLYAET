import {
  archiveTool,
  createTool,
  listToolProducts,
  listTools,
  resolveTool,
  restoreTool,
  updateTool,
  type ToolListInput,
  type ToolWriteInput,
} from '@okrylyaet/db/tooling';

export const toolingRegistry = {
  archive: archiveTool,
  create: createTool,
  list: listTools,
  listProducts: listToolProducts,
  resolve: resolveTool,
  restore: restoreTool,
  update: updateTool,
};

export type { ToolListInput, ToolWriteInput };
export type ToolListRecord = Awaited<ReturnType<typeof listTools>>[number];
export type ToolProduct = Awaited<ReturnType<typeof listToolProducts>>[number];
export type ToolRecord = NonNullable<Awaited<ReturnType<typeof resolveTool>>>;
