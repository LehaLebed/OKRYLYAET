import Link from 'next/link';

import { Photo } from '../home';

export type FitmentFilters = Record<string, string[]>;

export type VehiclePageData = {
  manufacturer: string;
  manufacturerSlug: string;
  model: string;
  modelSlug: string;
  body: string;
  bodySlug: string;
  years: string;
  intro: string;
  related: string[];
  categories: string[];
  products: { name: string; note: string; href: string; availability: 'in_stock' | 'made_to_order' | 'unavailable'; priceMinor: number | null }[];
  relevantFilters?: FitmentFilters;
};

const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const availabilityText = { in_stock: 'В наличии', made_to_order: 'Под заказ', unavailable: 'Уточняется' };

export function VehiclePage({ vehicle }: { vehicle: VehiclePageData }) {
  const name = `${vehicle.model} ${vehicle.body}`;
  return <main className="vehicle-page"><nav className="breadcrumb" aria-label="Хлебные крошки"><Link href="/">Главная</Link><span>/</span><span>{vehicle.manufacturer}</span><span>/</span><span>{vehicle.model}</span><span>/</span><span>{vehicle.body}</span></nav><section className="vehicle-hero"><div><p className="eyebrow">{vehicle.manufacturer.toUpperCase()} · {vehicle.years}</p><h1>{name}</h1><p className="vehicle-lead">{vehicle.intro}</p><a className="home-button" href="#products">Подобрать деталь</a></div><Photo label={`ФОТО ПЛАТФОРМЫ: ${name}`} /></section><section className="vehicle-section"><p className="eyebrow">ДЕТАЛИ ДЛЯ {name.toUpperCase()}</p><h2>Выберите деталь, а затем подготовьте её под комплектацию автомобиля.</h2>{vehicle.products.length > 0 ? <div className="vehicle-product-grid" id="products">{vehicle.products.map((product) => <article className="vehicle-product-card" key={product.href}><Photo label="ФОТО ИЗДЕЛИЯ ГОТОВИТСЯ" /><div className="vehicle-product-card__body"><div className="vehicle-product-card__meta"><span className={`vehicle-availability vehicle-availability--${product.availability}`}>{availabilityText[product.availability]}</span><span>{product.priceMinor === null ? 'Цену уточним' : `от ${money.format(product.priceMinor / 100)}`}</span></div><h3>{product.name}</h3><p>{product.note}</p><Link className="home-button" href={product.href}>Подробнее</Link></div></article>)}</div> : <p className="vehicle-empty-state">Для этой платформы пока нет опубликованных деталей. Можно оставить запрос — он попадёт в план развития.</p>}</section><section className="vehicle-section compatibility"><div><p className="eyebrow">СОВМЕСТИМОСТЬ</p><h2>Только параметры, которые действительно важны.</h2><p>Фейслифт, кузов, рынок и другие особенности используются как фильтры, когда они влияют на установку детали.</p></div><ul>{[name, ...vehicle.related].map((relatedVehicle) => <li key={relatedVehicle}>{relatedVehicle}</li>)}</ul></section><section className="vehicle-request"><p className="eyebrow">НЕТ НУЖНОЙ ДЕТАЛИ?</p><h2>Сохраните запрос — новые продукты появляются именно так.</h2></section></main>;
}
