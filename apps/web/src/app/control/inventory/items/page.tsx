import { getInventoryDashboard, listWarehouseLocations } from '@okrylyaet/db/physical-inventory';

import { InventoryItemsPage } from '../../../../components/physical-inventory';
import '../../../../server/environment';

export const dynamic = 'force-dynamic';

export default async function InventoryItemsRoute({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const [dashboard, locations, query] = await Promise.all([getInventoryDashboard(), listWarehouseLocations(), searchParams]);
  return <InventoryItemsPage dashboard={dashboard} locations={locations} query={query} />;
}
