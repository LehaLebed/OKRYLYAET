import Link from 'next/link';

import { Badge, Card, Icon, PageHeader } from '../../../components/ui';

export default async function InventoryControlPage() {
  return <main className="hero control-page">
    <PageHeader actions={<Link className="ui-button ui-button--secondary" href="/control/warehouses"><Icon name="inventory" />Склады и цены</Link>} description="Остатки строятся из неизменяемых движений. Ручное изменение итогового баланса запрещено." eyebrow="СКЛАД" title="Остатки" />
    <div className="control-page__cards"><Card variant="info"><p className="eyebrow">ПРИНЦИП УЧЁТА</p><h3>Журнал движений</h3><p>Приёмка, резервирование, перемещение и корректировка всегда оставляют историю.</p><Badge tone="info">Foundation</Badge></Card><Card><p className="eyebrow">СЛЕДУЮЩИЙ ШАГ</p><h3>Физические изделия</h3><p>Карточки предметов и доступность появятся в этом же интерфейсе, без отдельного склада-справочника.</p></Card></div>
  </main>;
}
