import { notFound } from 'next/navigation';

import { getCustomerWorkspace, listCustomerWorkspaceOptions } from '@okrylyaet/db/customer-workspace';
import { CustomerWorkspace } from '../../../../components/customer-workspace';
import { addCustomerVehicleAction, createCustomerInquiryAction, createCustomerOrderAction } from '../actions';
import '../../../../server/environment';

export const dynamic = 'force-dynamic';

export default async function CustomerPage({ params }: { params: Promise<{ customerId: string }> }) {
  const { customerId } = await params;
  const workspace = await getCustomerWorkspace(customerId);
  if (!workspace) notFound();
  return <CustomerWorkspace workspace={workspace} options={await listCustomerWorkspaceOptions()} inquiryAction={createCustomerInquiryAction} vehicleAction={addCustomerVehicleAction} orderAction={createCustomerOrderAction} />;
}
