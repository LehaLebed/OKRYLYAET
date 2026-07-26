import Link from 'next/link';
import { listVehicleDirectory } from '@okrylyaet/db/vehicle-workspace';

import { Badge, EmptyState } from '../ui';

export async function VehicleDirectory({ eyebrow, kind, title }: { eyebrow: string; kind: 'brands' | 'models' | 'bodies' | 'aliases' | 'compatibility'; title: string }) {
  const rows = await listVehicleDirectory(kind);
  return <main className="vehicle-directory"><p className="eyebrow">{eyebrow}</p><h2>{title}</h2>{rows.length ? <div className="vehicle-directory__rows">{rows.map((row) => <Link href={row.href} key={row.id}><div><strong>{row.title}</strong><span>{row.detail ?? '—'}</span></div><Badge tone="neutral">{new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' }).format(row.updatedAt)}</Badge></Link>)}</div> : <EmptyState title="Записей пока нет" description="Этот раздел использует только canonical vehicle data." />}</main>;
}
