import { Card, PageHeader, StatusBadge } from '../../../components/ui';

export default async function WarehousesControlPage() {
  return <main className="hero control-page">
    <PageHeader description="Цена, наличие и доступность — факты конкретного склада. Товар при этом остаётся единым для всей компании." eyebrow="СКЛАДЫ" title="Склады и цены" />
    <div className="control-page__cards"><Card><p className="eyebrow">ГЕОГРАФИЯ</p><h3>Владивосток и Южно-Сахалинск</h3><p>Разные города могут иметь собственные цены и готовые остатки без копирования товара.</p><StatusBadge status="info" /></Card><Card variant="info"><p className="eyebrow">ЦЕЛОСТНОСТЬ</p><h3>Баланс через движения</h3><p>Склад не редактирует итоговые счётчики напрямую: каждое изменение должно иметь причину и историю.</p></Card></div>
  </main>;
}
