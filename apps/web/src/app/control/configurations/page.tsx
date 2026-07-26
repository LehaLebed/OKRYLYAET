import Link from 'next/link';
import { listConfigurationStudioProducts, resolveConfigurationStudio } from '@okrylyaet/db/configuration-studio';
import { ConfigurationStudio } from '../../../components/configuration-studio';
import { Card, EmptyState } from '../../../components/ui';
import '../../../server/environment';

export const dynamic = 'force-dynamic';
export default async function ConfigurationsPage({ searchParams }: { searchParams: Promise<{ product?: string }> }) { const products = await listConfigurationStudioProducts(); const selected = (await searchParams).product ?? products[0]?.id; const studio = selected ? await resolveConfigurationStudio(selected) : null; if (studio) return <ConfigurationStudio studio={studio} />; return <main className="catalog-builder"><header className="catalog-builder__header"><div><p className="eyebrow">CATALOG · CONFIGURATIONS</p><h1>Конфигурации</h1><p>Сначала создайте товар, затем Configuration Studio соберёт его customer configurator.</p></div></header>{products.length ? <div className="catalog-builder__publication-list">{products.map((product) => <Card key={product.id}><div><h3>{product.name}</h3><p>Сценарий для товара</p></div><Link className="ui-button ui-button--primary" href={`/control/configurations?product=${product.id}`}>Открыть Studio</Link></Card>)}</div> : <EmptyState title="Нет товаров" description="Сначала создайте товар." />}</main>; }
