import Link from 'next/link';

import type { PublicProductPage } from '@okrylyaet/db/public-product-read-model';

import { ProductConfigurator, type ProductConfiguratorData } from '../product-configurator';
import { Badge, ProductMediaFrame } from '../ui';

const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const availability = { in_stock: 'В наличии', made_to_order: 'Под заказ: обычно 5–7 дней', unavailable: 'Уточним доступность' };

export function ProductDetailPage({ product }: { product: PublicProductPage }) {
  const vehiclePath = `/${product.vehicle.manufacturerSlug}/${product.vehicle.modelSlug}/${product.vehicle.bodySlug}`;
  const config: ProductConfiguratorData | null = product.configurator && product.itemType !== 'bundle' ? {
    productName: product.title,
    sku: product.configurator.variant.sku,
    side: product.side === 'left' || product.side === 'right' ? product.side : 'none',
    warehouseName: product.warehouseName,
    basePriceMinor: product.basePriceMinor,
    estimatedGrossWeightGrams: product.configurator.estimatedGrossWeightGrams,
    leadTime: { minDays: product.configurator.variant.defaultLeadTimeMinDays, maxDays: product.configurator.variant.defaultLeadTimeMaxDays },
    options: product.configurator.options as ProductConfiguratorData['options'],
    groups: product.configurator.groups as ProductConfiguratorData['groups'],
  } : null;
  return <main className="product-page"><nav aria-label="Хлебные крошки" className="breadcrumb"><Link href="/">Главная</Link><span>/</span><Link href={vehiclePath}>{product.vehicle.manufacturer}</Link><span>/</span><Link href={vehiclePath}>{product.vehicle.model}</Link><span>/</span><Link href={vehiclePath}>{product.vehicle.body}</Link><span>/</span><span>{product.title}</span></nav><section className="product-page__hero"><div className="product-page__gallery"><ProductMediaFrame alt={`Фотография: ${product.title}`} label="Фотография изделия готовится" /></div><div className="product-page__identity"><p className="eyebrow">{product.vehicle.manufacturer.toUpperCase()} {product.vehicle.model.toUpperCase()} {product.vehicle.body}</p><h1>{product.title}</h1><p className="lead">{product.description}</p><div className="product-page__facts"><Badge tone={product.availability === 'in_stock' ? 'success' : 'info'}>{availability[product.availability]}</Badge><strong>{product.basePriceMinor === null ? 'Цену уточним' : `от ${money.format(product.basePriceMinor / 100)}`}</strong></div><nav aria-label="Выбор коммерческого варианта" className="product-mode-switch">{product.relatedItems.map((item) => <Link aria-current={item.selected ? 'page' : undefined} href={`${vehiclePath}/${item.slug}`} key={item.slug}>{item.label}</Link>)}</nav></div></section><section className="product-page__config" id="configuration"><div className="product-page__section-intro"><p className="eyebrow">НАСТРОЙТЕ ИЗДЕЛИЕ</p><h2>{product.itemType === 'bundle' ? 'Подготовка комплекта' : 'Подготовка под ваш автомобиль'}</h2><p>Выберите только те работы, которые нужны для установки. Итог обновляется сразу.</p></div>{config ? <ProductConfigurator data={config} embedded /> : product.itemType === 'bundle' ? <div className="ui-card product-page__bundle-note"><h3>Комплект — одна коммерческая позиция</h3><p>Базовая цена комплекта уже учтена. Раздельная настройка левого и правого крыла появится вместе с сохранением конфигурации комплекта; сейчас она не имитируется на странице.</p><div className="actions"><Link className="ui-button ui-button--secondary" href={`${vehiclePath}/front-left-fender`}>Настроить левое крыло</Link><Link className="ui-button ui-button--secondary" href={`${vehiclePath}/front-right-fender`}>Настроить правое крыло</Link></div></div> : <p className="vehicle-empty-state">Для этого изделия пока нет опубликованной конфигурации.</p>}</section><section className="product-page__details"><div><p className="eyebrow">МАТЕРИАЛ И ПРОИЗВОДСТВО</p><h2>Деталь изготавливается в собственной мастерской.</h2><p>Конкретную подготовку и доступность проверяем по выбранной конфигурации и складу.</p></div><div><p className="eyebrow">СОВМЕСТИМОСТЬ</p><h2>{product.vehicle.manufacturer} {product.vehicle.model} {product.vehicle.body}</h2><p>Дополнительные параметры учитываются только если они влияют на установку.</p></div><div><p className="eyebrow">ДОСТАВКА И ОПЛАТА</p><h2>Подберём способ после уточнения города.</h2><p>Расчёт транспортной компании и оформление заказа будут подключены следующим этапом.</p></div></section></main>;
}
