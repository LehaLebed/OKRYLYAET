import { getInventoryDashboard } from '@okrylyaet/db/physical-inventory';

import { PhysicalInventoryDashboard } from '../../../components/physical-inventory';
import '../../../server/environment';

export const dynamic = 'force-dynamic';

export default async function InventoryControlPage() {
  return <PhysicalInventoryDashboard dashboard={await getInventoryDashboard()} />;
}
