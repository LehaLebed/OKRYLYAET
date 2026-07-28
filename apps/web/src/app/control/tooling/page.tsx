import { ToolRegistry, toolListQuerySchema, toolingRegistry } from '../../../modules/tooling';

export default async function ToolingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = toolListQuerySchema.parse(await searchParams);
  const [records, products] = await Promise.all([
    toolingRegistry.list(filters),
    toolingRegistry.listProducts(),
  ]);

  return <ToolRegistry filters={filters} products={products} records={records} />;
}
