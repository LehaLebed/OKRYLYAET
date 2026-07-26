import Link from 'next/link';
import { listProductsForWorkspace } from '@okrylyaet/db/product-workspace';
import { Card, EmptyState } from '../../../components/ui';
import '../../../server/environment';

export const dynamic = 'force-dynamic';
export default async function ConfigurationsPage() { const products = await listProductsForWorkspace(); return <main className="catalog-builder"><header className="catalog-builder__header"><div><p className="eyebrow">CATALOG · CONFIGURATIONS</p><h1>Конфигурации</h1><p>Сценарий принадлежит товару и задаёт customer questions, область действия и производство как данные.</p></div></header>{products.length ? <div className="catalog-builder__publication-list">{products.map((product) => <Card key={product.id}><div><h3>{product.publicName}</h3><p>{product.publicationStatus === 'published' ? 'Товар опубликован' : 'Товар пока не опубликован'}</p></div><Link className="ui-button ui-button--primary" href={`/control/products/${product.id}/configuration`}>Открыть конфигурацию</Link></Card>)}</div> : <EmptyState title="Нет товаров" description="Сначала создайте товар." />}</main>; }
