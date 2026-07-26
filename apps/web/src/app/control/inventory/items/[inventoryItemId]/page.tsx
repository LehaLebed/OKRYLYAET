import { getPhysicalInventoryItemWorkspace, listWarehouseLocations } from '@okrylyaet/db/physical-inventory';
import { notFound } from 'next/navigation';

import { PhysicalItemWorkspace } from '../../../../../components/physical-inventory';
import '../../../../../server/environment';
import { changePhysicalItemStatusAction, movePhysicalItemAction, releasePhysicalItemAction, reservePhysicalItemAction } from '../../actions';

export const dynamic = 'force-dynamic';

export default async function PhysicalInventoryItemPage({ params }: { params: Promise<{ inventoryItemId: string }> }) {
  const [item, locations] = await Promise.all([getPhysicalInventoryItemWorkspace((await params).inventoryItemId), listWarehouseLocations()]);
  if (!item) notFound();
  return <PhysicalItemWorkspace item={item} locations={locations} actions={{ reserve: reservePhysicalItemAction, release: releasePhysicalItemAction, status: changePhysicalItemStatusAction, move: movePhysicalItemAction }} />;
}
