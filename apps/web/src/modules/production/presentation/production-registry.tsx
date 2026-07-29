import Link from 'next/link';

import {
  Badge,
  Button,
  EmptyState,
  Form,
  Input,
  Select,
  Table,
} from '../../../components/ui';
import type {
  ProductionJobListInput,
  ProductionJobListRecord,
  ProductionJobSummary,
  ProductionProductFilter,
} from '../application/production';
import {
  calculateProductionProgress,
  productionJobStatusLabels,
  productionJobStatusTone,
  productionJobStatuses,
  productionVariantLabel,
} from '../domain/production';

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function ProductionRegistry({
  filters,
  products,
  records,
  summary,
}: {
  filters: ProductionJobListInput;
  products: ProductionProductFilter[];
  records: ProductionJobListRecord[];
  summary: ProductionJobSummary;
}) {
  return (
    <main className="production-page">
      <header className="production-page__intro">
        <div>
          <p className="eyebrow">PRODUCTION · ВЫПОЛНЕНИЕ</p>
          <h1>Производственные задания</h1>
          <p>Запуск и завершение выпуска без планирования, материалов, склада и заказов.</p>
        </div>
        <Link className="ui-button ui-button--primary" href="/control/production/new">
          Новое задание
        </Link>
      </header>

      <section aria-label="Сводка по заданиям" className="production-dashboard">
        <div className="ui-card production-dashboard__card">
          <span>Всего заданий</span><strong>{summary.total}</strong>
        </div>
        <Link className="ui-card production-dashboard__card" href="/control/production?status=in_progress">
          <span>В работе</span><strong>{summary.inProgress}</strong>
        </Link>
        <Link className="ui-card production-dashboard__card" href="/control/production?status=ready">
          <span>Ожидают запуска</span><strong>{summary.awaitingStart}</strong>
        </Link>
        <Link className="ui-card production-dashboard__card" href="/control/production?status=completed">
          <span>Завершено</span><strong>{summary.completed}</strong>
        </Link>
        <Link className="ui-card production-dashboard__card" href="/control/production?status=cancelled">
          <span>Отменено</span><strong>{summary.cancelled}</strong>
        </Link>
      </section>

      <Form className="production-filters" warnOnDiscard={false}>
        <Input
          aria-label="Поиск задания"
          defaultValue={filters.query}
          name="query"
          placeholder="Номер, изделие или матрица…"
          type="search"
        />
        <Select
          aria-label="Статус задания"
          defaultValue={filters.status ?? 'all'}
          name="status"
        >
          <option value="all">Все статусы</option>
          {productionJobStatuses.map((status) => (
            <option key={status} value={status}>
              {productionJobStatusLabels[status]}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Изделие"
          defaultValue={filters.productId ?? ''}
          name="productId"
        >
          <option value="">Все изделия</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>{product.name}</option>
          ))}
        </Select>
        <Select
          aria-label="Сортировка по дате"
          defaultValue={filters.sort ?? 'newest'}
          name="sort"
        >
          <option value="newest">Сначала новые</option>
          <option value="oldest">Сначала старые</option>
        </Select>
        <Button type="submit" variant="secondary">Применить</Button>
      </Form>

      {records.length ? (
        <Table className="production-table">
          <thead>
            <tr>
              <th>№</th>
              <th>Изделие</th>
              <th>Матрица</th>
              <th>Статус</th>
              <th>Количество</th>
              <th>Выполнено</th>
              <th>Брак</th>
              <th>Прогресс</th>
              <th>Создано</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => {
              const progress = calculateProductionProgress(
                record.completedQuantity,
                record.quantity,
              );
              return (
                <tr key={record.id}>
                  <td>
                    <Link href={`/control/production/${record.id}`}>
                      {record.internalNumber}
                    </Link>
                  </td>
                  <td>{productionVariantLabel({
                    productName: record.productName,
                    side: record.productSide,
                    sku: record.productSku,
                  })}</td>
                  <td>{record.toolInternalNumber}</td>
                  <td>
                    <Badge tone={productionJobStatusTone[record.status]}>
                      {productionJobStatusLabels[record.status]}
                    </Badge>
                  </td>
                  <td>{record.quantity.toLocaleString('ru-RU')}</td>
                  <td>{record.completedQuantity.toLocaleString('ru-RU')}</td>
                  <td>{record.rejectedQuantity.toLocaleString('ru-RU')}</td>
                  <td>
                    <div
                      aria-label={`Прогресс ${progress}%`}
                      className="production-progress"
                      role="progressbar"
                      aria-valuemax={100}
                      aria-valuemin={0}
                      aria-valuenow={progress}
                    >
                      <span style={{ width: `${progress}%` }} />
                      <small>{progress}%</small>
                    </div>
                  </td>
                  <td>{dateFormatter.format(record.createdAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      ) : (
        <EmptyState
          action={(
            <Link className="ui-button ui-button--secondary" href="/control/production/new">
              Создать задание
            </Link>
          )}
          description="Измените фильтры или создайте первое производственное задание."
          title="Задания не найдены"
        />
      )}
    </main>
  );
}
