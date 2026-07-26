import { listOrders } from '@okrylyaet/db/customer-workspace';
import { OrdersFoundation } from '../../../components/customer-workspace';
import '../../../server/environment';

export const dynamic = 'force-dynamic';

export default async function OrdersPage() {
  return <OrdersFoundation orders={await listOrders()} />;
}
