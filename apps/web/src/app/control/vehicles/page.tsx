import { listVehicleBodies } from '@okrylyaet/db/vehicle-workspace';
import { vehicleListQuery } from '@okrylyaet/validation/vehicle';

import '../../../server/environment';
import { VehiclesTable } from '../../../components/vehicles-control';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function VehiclesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const input = vehicleListQuery.parse(await searchParams);
  const result = await listVehicleBodies(input);
  return <><div className="catalog-builder__list-action"><Link className="ui-button ui-button--primary" href="/control/vehicles/new">Создать автомобиль</Link></div><VehiclesTable {...result} query={input.query} sort={input.sort ?? 'updated'} status={input.status ?? 'active'} /></>;
}
