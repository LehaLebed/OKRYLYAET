import { Card, Skeleton, TableSkeleton } from '../../components/ui';

export default function ControlLoading() {
  return <main aria-label="Загрузка раздела" className="hero control-page" role="status">
    <div className="control-loading__header"><Skeleton className="control-loading__eyebrow" /><Skeleton className="control-loading__title" /><Skeleton className="control-loading__description" /></div>
    <div className="control-page__cards"><Card><Skeleton className="control-loading__card-title" /><Skeleton /><Skeleton /></Card><Card><Skeleton className="control-loading__card-title" /><Skeleton /><Skeleton /></Card></div>
    <div style={{ marginTop: 'var(--space-6)' }}><TableSkeleton columns={4} rows={5} /></div>
  </main>;
}
