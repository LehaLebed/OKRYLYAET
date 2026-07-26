import { listWarehouseLocations } from '@okrylyaet/db/physical-inventory';

import { EmptyState, Table } from '../../../../components/ui';
import '../../../../server/environment';

export const dynamic = 'force-dynamic';

export default async function InventoryLocationsPage() {
  const locations = await listWarehouseLocations();
  return <main className="inventory-dashboard"><section className="inventory-dashboard__intro"><div><p className="eyebrow">СКЛАД · ЯЧЕЙКИ</p><h2>Где искать изделия</h2><p>Ячейка — простой физический ориентир: стеллаж, полка, зона упаковки или карантин.</p></div></section>{locations.length ? <Table><thead><tr><th>Склад</th><th>Код</th><th>Название</th></tr></thead><tbody>{locations.map((location) => <tr key={location.id}><td>{location.warehouseName}</td><td>{location.code}</td><td>{location.name}</td></tr>)}</tbody></Table> : <EmptyState title="Ячейки пока не добавлены" />}</main>;
}
