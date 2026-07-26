import { listProductionBoard } from '@okrylyaet/db/production-jobs';
import { productionBoardQuery } from '@okrylyaet/validation/production';

import { ProductionDashboard } from '../../../components/production';
import '../../../server/environment';

export const dynamic = 'force-dynamic';

export default async function ProductionPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <ProductionDashboard board={await listProductionBoard()} filters={productionBoardQuery.parse(await searchParams)} />;
}
