import { getProductionJobWorkspace } from '@okrylyaet/db/production-jobs';
import { notFound } from 'next/navigation';

import { ProductionJobWorkspace } from '../../../../../components/production';
import '../../../../../server/environment';
import { runProductionCommand } from './actions';

export const dynamic = 'force-dynamic';

export default async function ProductionJobPage({ params }: { params: Promise<{ jobId: string }> }) {
  const job = await getProductionJobWorkspace((await params).jobId);
  if (!job) notFound();
  return <ProductionJobWorkspace job={job} action={runProductionCommand} />;
}
