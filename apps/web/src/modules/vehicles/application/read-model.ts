import { resolveVehiclePageFromDatabase, type VehiclePageRecord } from '@okrylyaet/db/vehicle-taxonomy';
import { vehicleRoute } from '@okrylyaet/validation/vehicle';

import '../../../server/environment';

export type VehicleReadModel = VehiclePageRecord;

/**
 * Public application query for canonical vehicle pages. Production runtime always
 * resolves the record from PostgreSQL; no in-memory catalogue fallback exists.
 */
export async function resolveVehiclePage(
  manufacturer: string,
  model: string,
  body: string,
): Promise<VehicleReadModel | null> {
  const parsed = vehicleRoute.safeParse({ manufacturer, model, body });

  if (!parsed.success) {
    return null;
  }

  return resolveVehiclePageFromDatabase(manufacturer, model, body);
}
