import { getReceiptEligibleProductionJobs, listWarehouseLocations } from '@okrylyaet/db/physical-inventory';

import { Card, EmptyState, Select } from '../../../../components/ui';
import '../../../../server/environment';
import { receiveProductionJobAction } from '../actions';

export const dynamic = 'force-dynamic';

export default async function InventoryReceivingPage() {
  const [jobs, locations] = await Promise.all([getReceiptEligibleProductionJobs(), listWarehouseLocations()]);
  return <main className="inventory-dashboard"><section className="inventory-dashboard__intro"><div><p className="eyebrow">СКЛАД · ПРИЁМКА</p><h2>Готово к приёмке</h2><p>Приёмка создаёт один физический паспорт, копирует зафиксированную конфигурацию и не может быть выполнена повторно.</p></div></section>{jobs.length ? <section className="inventory-receiving">{jobs.map((job) => <Card key={job.id}><div><strong>{job.product} · {job.side === 'left' ? 'левое' : 'правое'}</strong><p>{[job.manufacturer, job.vehicleModel, job.vehicleBody].filter(Boolean).join(' · ')} · {job.code}</p></div><form action={receiveProductionJobAction}><input name="jobId" type="hidden" value={job.id} /><label>Склад<Select defaultValue={locations[0]?.warehouseId} name="warehouseId">{[...new Map(locations.map((location) => [location.warehouseId, location])).values()].map((warehouse) => <option key={warehouse.warehouseId} value={warehouse.warehouseId}>{warehouse.warehouseName}</option>)}</Select></label><label>Ячейка<Select defaultValue={locations[0]?.id} name="storageLocationId"><option value="">Не указана</option>{locations.map((location) => <option key={location.id} value={location.id}>{location.warehouseName} · {location.code}</option>)}</Select></label><button className="ui-button ui-button--primary ui-button--md" type="submit">Принять на склад</button></form></Card>)}</section> : <EmptyState title="Нет изделий для приёмки" description="Появятся задания на стадии «Склад» с пройденным QC." />}</main>;
}
