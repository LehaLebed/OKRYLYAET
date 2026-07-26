import Link from 'next/link';

export default async function Control() {
  return <main className="hero"><p className="eyebrow">ВНУТРЕННЯЯ СИСТЕМА · FOUNDATION</p><h1>Сегодня</h1><div className="card"><h2>Остатки</h2><p>Foundation placeholder — реальные данные появятся после доменных миграций.</p></div><div className="card"><h2>Заказы в работе</h2><p>Foundation placeholder.</p></div><div className="card"><h2>Нужно изготовить</h2><p>Foundation placeholder.</p></div><div className="card"><h2>Каналы продаж</h2><p>Статус будущих публикаций и экспортов.</p><Link className="home-link" href="/control/sales-channels">Открыть каналы продаж</Link></div></main>;
}
