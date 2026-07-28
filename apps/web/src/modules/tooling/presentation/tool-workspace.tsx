import Link from 'next/link';

import {
  Alert,
  Badge,
  Card,
  EmptyState,
  ProductMediaFrame,
  Timeline,
} from '../../../components/ui';
import {
  type ToolProduct,
  type ToolRecord,
} from '../application/tooling';
import {
  calculateToolResource,
  nextServiceLabel,
  toolStatusLabels,
  toolStatusTone,
} from '../domain/tool';
import { ToolResourceMeter } from './resource-meter';
import { ToolForm } from './tool-form';

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function ToolWorkspace({
  archiveAction,
  products,
  record,
  restoreAction,
  updateAction,
}: {
  archiveAction: (formData: FormData) => Promise<void>;
  products: ToolProduct[];
  record: ToolRecord;
  restoreAction: (formData: FormData) => Promise<void>;
  updateAction: (formData: FormData) => Promise<unknown>;
}) {
  const resource = calculateToolResource(record.currentShots, record.maxShots);
  const archived = record.status === 'archived';

  return (
    <main className="tooling-workspace">
      <header className="tooling-workspace__header">
        <div>
          <p className="eyebrow">{record.internalNumber} · V{record.version}</p>
          <h1>{record.name}</h1>
          <div className="tooling-workspace__meta">
            <Badge tone={toolStatusTone(record.status)}>{toolStatusLabels[record.status]}</Badge>
            <span>{record.productName}</span>
            <span>Обновлено {dateFormatter.format(record.updatedAt)}</span>
          </div>
        </div>
        {archived ? (
          <form action={restoreAction}>
            <button className="ui-button ui-button--secondary" type="submit">Восстановить</button>
          </form>
        ) : (
          <form action={archiveAction}>
            <button className="ui-button ui-button--danger" type="submit">Архивировать</button>
          </form>
        )}
      </header>

      {resource.tone === 'warning' ? (
        <Alert tone="warning">
          Осталось менее 20% ресурса — проверьте состояние матрицы и план дальнейшего использования.
        </Alert>
      ) : null}
      {resource.tone === 'critical' ? (
        <Alert tone="danger">
          Ресурс матрицы исчерпан или превышен. Статус и дальнейшее использование требуют решения.
        </Alert>
      ) : null}

      <section aria-labelledby="tool-resource-title" className="tooling-workspace__resource ui-card">
        <div>
          <p className="eyebrow">РЕСУРС</p>
          <h2 id="tool-resource-title">Использование матрицы</h2>
          <p>
            Следующее ТО: {nextServiceLabel(record.currentShots, record.nextServiceAtShots)}.
            Счётчики являются паспортными данными реестра, а не журналом производства.
          </p>
        </div>
        <ToolResourceMeter
          currentShots={record.currentShots}
          maxShots={record.maxShots}
          showNumbers
        />
      </section>

      <ToolForm
        action={updateAction}
        products={products}
        readonly={archived}
        record={record}
      />

      <section className="tooling-workspace__support">
        <Card>
          <p className="eyebrow">ИСТОРИЯ</p>
          <h2>Жизненный цикл</h2>
          <Timeline
            items={[
              `Запись создана ${dateFormatter.format(record.createdAt)}`,
              'События обслуживания, ремонта и замены будут добавлены отдельными этапами.',
            ]}
          />
        </Card>
        <Card>
          <p className="eyebrow">ДОКУМЕНТЫ</p>
          <EmptyState
            description="Паспорта и вложения появятся здесь после подключения документов."
            title="Документы не добавлены"
          />
        </Card>
        <Card>
          <p className="eyebrow">ФОТО</p>
          <ProductMediaFrame
            alt={`Фотографии матрицы ${record.name}`}
            label="Фотографии матрицы"
          />
        </Card>
        <Card>
          <p className="eyebrow">СВЯЗАННЫЕ ИЗДЕЛИЯ</p>
          <h2>{record.productName}</h2>
          <Link href={`/control/products/${record.productId}`}>Открыть изделие →</Link>
          {record.relatedVariants.length ? (
            <ul className="tooling-workspace__related">
              {record.relatedVariants.map((variant) => (
                <li key={`${variant.sku}-${variant.side}`}>
                  <strong>{variant.sku}</strong>
                  <span>{variant.side ?? 'вариант не указан'}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="tooling-muted">Варианты изделия пока не связаны.</p>
          )}
        </Card>
      </section>
    </main>
  );
}
