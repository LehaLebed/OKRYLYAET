import Link from 'next/link';

import {
  Alert,
  Badge,
  Card,
  EmptyState,
  ProductMediaFrame,
} from '../../../components/ui';
import {
  type ToolProduct,
  type ToolRecord,
} from '../application/tooling';
import {
  calculateToolHealth,
  calculateToolResource,
  toolHealthLabels,
  toolHealthTone,
  toolLifecycleEventLabels,
  toolStatusLabels,
  toolStatusTone,
  toolUseAvailability,
} from '../domain/tool';
import { MaintenanceEventForm, ShotIncrementForm } from './maintenance-forms';
import { ToolResourceMeter } from './resource-meter';
import { ToolForm } from './tool-form';

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const eventDateFormatter = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium',
  timeZone: 'UTC',
});

export function ToolWorkspace({
  archiveAction,
  maintenanceAction,
  maintenanceIdempotencyKey,
  products,
  record,
  restoreAction,
  shotAction,
  shotIdempotencyKey,
  today,
  updateAction,
}: {
  archiveAction: (formData: FormData) => Promise<void>;
  maintenanceAction: (formData: FormData) => Promise<unknown>;
  maintenanceIdempotencyKey: string;
  products: ToolProduct[];
  record: ToolRecord;
  restoreAction: (formData: FormData) => Promise<void>;
  shotAction: (formData: FormData) => Promise<unknown>;
  shotIdempotencyKey: string;
  today: string;
  updateAction: (formData: FormData) => Promise<unknown>;
}) {
  const resource = calculateToolResource(record.currentShots, record.maxShots);
  const health = calculateToolHealth(record);
  const availability = toolUseAvailability({ health, status: record.status });
  const archived = record.status === 'archived';
  const relatedProductNames = [
    ...new Set(record.relatedVariants.map((variant) => variant.productName)),
  ].join(', ');
  const serviceRemaining =
    record.nextServiceAtShots === null
      ? null
      : Math.max(0, record.nextServiceAtShots - record.currentShots);

  return (
    <main className="tooling-workspace">
      <header className="tooling-workspace__header">
        <div>
          <p className="eyebrow">{record.internalNumber} · V{record.version}</p>
          <h1>{record.name} · v{record.version}</h1>
          <div className="tooling-workspace__meta">
            <Badge tone={toolStatusTone(record.status)}>{toolStatusLabels[record.status]}</Badge>
            <Badge tone={toolHealthTone(health)}>{toolHealthLabels[health]}</Badge>
            <Badge tone={availability.available ? 'success' : 'danger'}>
              {availability.available ? 'Использование доступно' : 'Использование недоступно'}
            </Badge>
            <span>{relatedProductNames || 'Не связана с изделием'}</span>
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
      {health === 'service_soon' ? (
        <Alert tone="warning">
          Скоро плановое ТО: осталось {serviceRemaining?.toLocaleString('ru-RU')} съёмов.
        </Alert>
      ) : null}
      {health === 'service_due' ? (
        <Alert tone="danger">
          Достигнут порог планового ТО. Использование отображается как недоступное до фиксации планового обслуживания.
        </Alert>
      ) : null}
      {health === 'resource_exhausted' ? (
        <Alert tone="danger">
          Ресурс матрицы исчерпан или превышен. Статус и дальнейшее использование требуют решения.
        </Alert>
      ) : null}
      {!availability.available && record.status === 'repair' ? (
        <Alert tone="danger">{availability.reason}</Alert>
      ) : null}

      <section aria-labelledby="tool-resource-title" className="tooling-workspace__resource ui-card">
        <div>
          <p className="eyebrow">РЕСУРС И ТО</p>
          <h2 id="tool-resource-title">Использование матрицы</h2>
          <p>
            Съёмы — накопленный счётчик использования. Каждое увеличение сохраняется
            в истории Tooling и не создаёт производственную операцию.
          </p>
          <dl className="tooling-service-facts">
            <div>
              <dt>Осталось до ТО</dt>
              <dd>{serviceRemaining === null ? 'Не настроено' : serviceRemaining.toLocaleString('ru-RU')}</dd>
            </div>
            <div>
              <dt>Следующее ТО</dt>
              <dd>
                {record.nextServiceAtShots === null
                  ? 'Не настроено'
                  : `${record.nextServiceAtShots.toLocaleString('ru-RU')} съёмов`}
              </dd>
            </div>
            <div>
              <dt>Состояние</dt>
              <dd>{toolHealthLabels[health]}</dd>
            </div>
          </dl>
        </div>
        <div className="tooling-workspace__resource-actions">
          <ToolResourceMeter
            currentShots={record.currentShots}
            maxShots={record.maxShots}
            showNumbers
          />
          {!archived ? (
            <ShotIncrementForm action={shotAction} idempotencyKey={shotIdempotencyKey} />
          ) : null}
        </div>
      </section>

      <ToolForm
        action={updateAction}
        products={products}
        readonly={archived}
        record={record}
      />

      {!archived ? (
        <MaintenanceEventForm
          action={maintenanceAction}
          currentShots={record.currentShots}
          idempotencyKey={maintenanceIdempotencyKey}
          today={today}
        />
      ) : null}

      <Card className="tooling-history">
        <p className="eyebrow">ИСТОРИЯ</p>
        <h2>Жизненный цикл</h2>
        <p className="tooling-muted">
          Обслуживание и изменения счётчика расположены по дате события. Записи не редактируются и не удаляются.
        </p>
        <ol className="tooling-event-timeline">
          {record.events.map((event) => (
            <li key={event.id}>
              <span aria-hidden="true" className="tooling-event-timeline__marker" />
              <article>
                <header>
                  <div>
                    <time dateTime={event.occurredOn}>
                      {eventDateFormatter.format(new Date(`${event.occurredOn}T00:00:00Z`))}
                    </time>
                    <h3>{toolLifecycleEventLabels[event.eventType]}</h3>
                  </div>
                  <Badge tone={event.eventType === 'shot_increment' ? 'info' : 'neutral'}>
                    {event.eventType === 'shot_increment'
                      ? `+${event.shotDelta?.toLocaleString('ru-RU')}`
                      : event.variantSku ?? `${event.shotCountAtEvent.toLocaleString('ru-RU')} съёмов`}
                  </Badge>
                </header>
                {event.eventType === 'activated' ? (
                  <p>
                    Активирована для {event.productName} · {event.variantSku}.
                    {event.relatedToolName ? ` Предыдущая матрица: ${event.relatedToolName}.` : ''}
                  </p>
                ) : null}
                {event.eventType === 'replaced' ? (
                  <p>
                    Заменена для {event.productName} · {event.variantSku}
                    {event.relatedToolName ? ` матрицей ${event.relatedToolName}.` : '.'}
                  </p>
                ) : null}
                {event.eventType === 'archived' ? <p>Матрица перемещена в архив.</p> : null}
                {event.performedBy ? <p><strong>Исполнитель:</strong> {event.performedBy}</p> : null}
                {event.comment ? <p>{event.comment}</p> : null}
                <small>
                  Счётчик после события: {event.shotCountAtEvent.toLocaleString('ru-RU')} ·
                  записал {event.recordedBySubject}
                </small>
              </article>
            </li>
          ))}
        </ol>
      </Card>

      <section className="tooling-workspace__support">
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
          {record.relatedVariants.length ? (
            <ul className="tooling-workspace__related">
              {record.relatedVariants.map((variant) => (
                <li key={variant.variantId}>
                  <div>
                    <Link href={`/control/products/${variant.productId}`}>
                      <strong>{variant.productName}</strong>
                    </Link>
                    <span>{variant.sku} · {variant.side ?? 'вариант не указан'}</span>
                  </div>
                  <Badge tone={variant.active ? 'success' : 'neutral'}>
                    {variant.active ? 'Активна' : 'Неактивна'}
                  </Badge>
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
