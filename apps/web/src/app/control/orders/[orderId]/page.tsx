import { getOrderWorkspace } from '@okrylyaet/db/order-workspace';
import { notFound } from 'next/navigation';

import { OrderWorkspace } from '../../../../components/order-workspace';
import { createProductionForOrderItemAction, reserveOrderItemAction } from './actions';
import '../../../../server/environment';

export const dynamic = 'force-dynamic';

export default async function OrderPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const workspace = await getOrderWorkspace(orderId);
  if (!workspace) notFound();
  return <OrderWorkspace workspace={workspace} reserveAction={reserveOrderItemAction} productionAction={createProductionForOrderItemAction} />;
}
