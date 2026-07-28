import Link from 'next/link';

import { Card, Icon, PageHeader } from '../../../components/ui';

export default async function CatalogControlPage() {
  return <main className="hero control-page">
    <PageHeader actions={<Link className="ui-button" href="/control/products"><Icon name="vehicle" />Открыть товары</Link>} description="Каталог объединяет автомобиль, продукт, конфигурацию, медиа, цену и публикацию в одном каноническом контуре." eyebrow="КАТАЛОГ" title="Обзор каталога" />
    <div className="control-page__cards"><Card><p className="eyebrow">ИСТОЧНИК ПРАВДЫ</p><h3>Канонические товары</h3><p>Публичный сайт и будущие каналы получают данные из одного набора фактов.</p></Card><Card variant="info"><p className="eyebrow">РАБОЧИЙ ПУТЬ</p><h3>От автомобиля к публикации</h3><p>Откройте товар, чтобы продолжить работу с его составом, текстом, ценами и статусом.</p></Card></div>
  </main>;
}
