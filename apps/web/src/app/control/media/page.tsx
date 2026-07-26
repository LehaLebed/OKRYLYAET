import Link from 'next/link';
import { listMediaForBuilder } from '@okrylyaet/db/catalog-management';
import { Badge, Card, EmptyState, ProductMediaFrame } from '../../../components/ui';
import '../../../server/environment';

export const dynamic = 'force-dynamic';
export default async function MediaPage() { const media = await listMediaForBuilder(); return <main className="catalog-builder"><header className="catalog-builder__header"><div><p className="eyebrow">CATALOG · MEDIA</p><h1>Медиа</h1><p>Файлы создаются через товар и затем назначаются ролям. Все записи — canonical media assets, без двоичных данных в PostgreSQL.</p></div><Link className="ui-button ui-button--secondary" href="/control/products">Открыть товары</Link></header>{media.length ? <div className="catalog-builder__media-grid">{media.map((asset) => <Card key={asset.id}><ProductMediaFrame alt={asset.fileName ?? 'Медиа'} label={asset.fileName ?? 'Без имени'} mediaAvailable /><h3>{asset.fileName ?? 'Без имени'}</h3><Badge tone="info">{asset.status}</Badge><p>{asset.objectKey}</p></Card>)}</div> : <EmptyState title="Медиа пока нет" description="Откройте товар и загрузите первое изображение на вкладке «Медиа»." />}</main>; }
