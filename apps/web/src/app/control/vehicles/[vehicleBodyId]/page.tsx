import { notFound } from 'next/navigation';
import { resolveVehicleWorkspace } from '@okrylyaet/db/vehicle-workspace';

import '../../../../server/environment';
import { VehicleWorkspace } from '../../../../components/vehicles-control';

export const dynamic = 'force-dynamic';

export default async function VehicleWorkspacePage({ params }: { params: Promise<{ vehicleBodyId: string }> }) {
  const vehicle = await resolveVehicleWorkspace((await params).vehicleBodyId);
  if (!vehicle) notFound();
  return <VehicleWorkspace vehicle={vehicle} />;
}
