import {
  ProductionRegistry,
  productionJobListQuerySchema,
  productionRegistry,
} from '../../../modules/production';

export default async function ProductionPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = productionJobListQuerySchema.parse(await searchParams);
  const [records, products, summary] = await Promise.all([
    productionRegistry.list(filters),
    productionRegistry.listProducts(),
    productionRegistry.summary(),
  ]);

  return (
    <ProductionRegistry
      filters={filters}
      products={products}
      records={records}
      summary={summary}
    />
  );
}
