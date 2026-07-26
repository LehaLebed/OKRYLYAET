import Link from 'next/link';
import { Card } from '../../../components/ui';

export default async function CatalogControlPage() {
  const steps = [
    ['Автомобили', 'Canonical taxonomy, aliases, SEO и медиа.', '/control/vehicles'],
    ['Товары', 'Product family, physical SKU и fitment.', '/control/products'],
    ['Конфигурации', 'Вопросы, опции, эффекты и preview.', '/control/configurations'],
    ['Цены', 'Ревизии цен по складам.', '/control/prices'],
    ['Медиа', 'Роли изображений и файлов.', '/control/media'],
    ['Публикации', 'Проверка готовности public catalog.', '/control/publications'],
  ];
  return <main className="catalog-builder"><header className="catalog-builder__header"><div><p className="eyebrow">CATALOG BUILDER</p><h1>Каталог без кода</h1><p>Управляйте данными, которые затем становятся public read model. Последовательность ведёт от автомобиля до публикации.</p></div><div className="actions"><Link className="ui-button ui-button--secondary" href="/control/vehicles/new">Новый автомобиль</Link><Link className="ui-button ui-button--primary" href="/control/products/new">Новый товар</Link></div></header><div className="catalog-builder__flow">{steps.map(([title, description, href], index) => <Link href={href} key={href}><Card><span>{String(index + 1).padStart(2, '0')}</span><h2>{title}</h2><p>{description}</p><b>Открыть →</b></Card></Link>)}</div></main>;
}
