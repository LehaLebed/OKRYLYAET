import { getProductionJobWorkspace } from '@okrylyaet/db/production-jobs';
import { listWarehouseLocations } from '@okrylyaet/db/physical-inventory';
import { notFound } from 'next/navigation';

import { ProductionJobWorkspace } from '../../../../../components/production';
import '../../../../../server/environment';
import { runProductionCommand } from './actions';
import { receiveProductionJobAction } from '../../../inventory/actions';

export const dynamic = 'force-dynamic';

export default async function ProductionJobPage({ params }: { params: Promise<{ jobId: string }> }) {
  const [job, locations] = await Promise.all([getProductionJobWorkspace((await params).jobId), listWarehouseLocations()]);
  if (!job) notFound();
  return <ProductionJobWorkspace job={job} action={runProductionCommand} receiveAction={receiveProductionJobAction} defaultWarehouseId={locations[0]?.warehouseId} defaultLocationId={locations[0]?.id} />;
}
