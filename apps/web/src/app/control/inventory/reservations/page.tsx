import { getInventoryDashboard } from '@okrylyaet/db/physical-inventory';
import Link from 'next/link';

import { Badge, EmptyState, Table } from '../../../../components/ui';
import '../../../../server/environment';

export const dynamic = 'force-dynamic';

export default async function InventoryReservationsPage() {
  const items = (await getInventoryDashboard()).items.filter((item) => item.inventoryStatus === 'reserved');
  return <main className="inventory-dashboard"><section className="inventory-dashboard__intro"><div><p className="eyebrow">СКЛАД · РЕЗЕРВЫ</p><h2>Закреплённые физические изделия</h2><p>Резерв всегда относится к конкретному предмету, а не только к количеству товара.</p></div></section>{items.length ? <Table><thead><tr><th>Номер</th><th>Изделие</th><th>Где лежит</th><th>Статус</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><Link href={`/control/inventory/items/${item.id}`}>{item.inventoryNumber}</Link></td><td>{item.product}</td><td>{item.warehouse} · {item.location ?? '—'}</td><td><Badge tone="warning">Активен</Badge></td></tr>)}</tbody></Table> : <EmptyState title="Активных резервов нет" description="Создайте ручной резерв из паспорта доступного изделия." />}</main>;
}
