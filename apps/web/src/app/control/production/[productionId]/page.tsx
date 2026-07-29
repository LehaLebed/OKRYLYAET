import { notFound } from 'next/navigation';

import {
  ProductionWorkspace,
  productionRegistry,
} from '../../../../modules/production';
import { transitionProductionJobAction } from '../actions';

export default async function ProductionJobPage({
  params,
}: {
  params: Promise<{ productionId: string }>;
}) {
  const { productionId } = await params;
  const record = await productionRegistry.resolve(productionId);
  if (!record) notFound();

  return (
    <ProductionWorkspace
      record={record}
      transitionAction={transitionProductionJobAction.bind(null, record.id)}
    />
  );
}
