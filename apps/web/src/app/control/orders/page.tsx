import { listOrderDashboard } from '@okrylyaet/db/order-workspace';
import { OrdersDashboard } from '../../../components/order-workspace';
import '../../../server/environment';

export const dynamic = 'force-dynamic';

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <OrdersDashboard dashboard={await listOrderDashboard(q)} />;
}
