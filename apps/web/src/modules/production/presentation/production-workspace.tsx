import Link from 'next/link';

import { Badge, Card, Form } from '../../../components/ui';
import type { FormAction } from '../../../components/ui';
import type { ProductionJobRecord } from '../application/production';
import {
  allowedProductionTransitions,
  calculateProductionProgress,
  productionJobStatusLabels,
  productionJobStatusTone,
  productionTransitionLabels,
  productionVariantLabel,
} from '../domain/production';

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'long',
  timeStyle: 'short',
});

export function ProductionWorkspace({
  record,
  transitionAction,
}: {
  record: ProductionJobRecord;
  transitionAction: FormAction;
}) {
  const progress = calculateProductionProgress(
    record.completedQuantity,
    record.quantity,
  );
  const transitions = allowedProductionTransitions(record.status);

  return (
    <main className="production-workspace">
      <header className="production-workspace__header">
        <div>
          <p className="eyebrow">PRODUCTION · {record.internalNumber}</p>
          <h1>{record.productName}</h1>
          <div className="production-workspace__meta">
            <Badge tone={productionJobStatusTone[record.status]}>
              {productionJobStatusLabels[record.status]}
            </Badge>
            <span>{record.productSku}</span>
            <span>Создано {dateFormatter.format(record.createdAt)}</span>
          </div>
        </div>
        <Link className="ui-button ui-button--quiet" href="/control/production">
          К реестру
        </Link>
      </header>

      <section className="production-workspace__grid">
        <Card>
          <p className="eyebrow">ЗАДАНИЕ</p>
          <h2>Основная информация</h2>
          <dl className="production-facts">
            <div><dt>Изделие</dt><dd>{productionVariantLabel({
              productName: record.productName,
              side: record.productSide,
              sku: record.productSku,
            })}</dd></div>
            <div><dt>Матрица</dt><dd><Link href={`/control/tooling/${record.toolId}`}>
              {record.toolInternalNumber} · {record.toolName}
            </Link></dd></div>
            <div><dt>Статус</dt><dd>{productionJobStatusLabels[record.status]}</dd></div>
            <div><dt>Время создания</dt><dd>{dateFormatter.format(record.createdAt)}</dd></div>
          </dl>
        </Card>

        <Card>
          <p className="eyebrow">ВЫПОЛНЕНИЕ</p>
          <h2>Прогресс</h2>
          <div
            aria-label={`Прогресс ${progress}%`}
            className="production-progress production-progress--large"
            role="progressbar"
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={progress}
          >
            <span style={{ width: `${progress}%` }} />
            <small>{progress}%</small>
          </div>
          <dl className="production-result">
            <div><dt>Количество</dt><dd>{record.quantity.toLocaleString('ru-RU')}</dd></div>
            <div><dt>Выполнено</dt><dd>{record.completedQuantity.toLocaleString('ru-RU')}</dd></div>
            <div><dt>Брак</dt><dd>{record.rejectedQuantity.toLocaleString('ru-RU')}</dd></div>
          </dl>
        </Card>
      </section>

      <Card className="production-workspace__actions">
        <div>
          <p className="eyebrow">ЖИЗНЕННЫЙ ЦИКЛ</p>
          <h2>Изменить статус</h2>
          <p>Доступны только разрешённые переходы. Завершение автоматически фиксирует дату.</p>
        </div>
        {transitions.length ? (
          <Form action={transitionAction} className="production-transition-form" warnOnDiscard={false}>
            {transitions.map((status) => (
              <button
                className={`ui-button ${status === 'cancelled' ? 'ui-button--danger' : 'ui-button--secondary'}`}
                key={status}
                name="nextStatus"
                type="submit"
                value={status}
              >
                {productionTransitionLabels[status]}
              </button>
            ))}
          </Form>
        ) : (
          <p className="production-muted">Для этого статуса переходов больше нет.</p>
        )}
      </Card>

      <Card>
        <p className="eyebrow">КОММЕНТАРИЙ</p>
        <h2>Заметки</h2>
        <p className={record.notes ? undefined : 'production-muted'}>
          {record.notes ?? 'Комментарий не добавлен.'}
        </p>
      </Card>
    </main>
  );
}
