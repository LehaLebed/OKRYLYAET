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
import {
  type ToolListInput,
  type ToolListRecord,
  type ToolProduct,
  type ToolDashboardSummary,
} from '../application/tooling';
import {
  calculateToolHealth,
  nextServiceLabel,
  toolHealthLabels,
  toolHealthTone,
  toolStatusLabels,
  toolStatusTone,
  toolStatusValues,
} from '../domain/tool';
import { ToolResourceMeter } from './resource-meter';

const dateFormatter = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' });

export function ToolRegistry({
  filters,
  products,
  records,
  summary,
}: {
  filters: ToolListInput;
  products: ToolProduct[];
  records: ToolListRecord[];
  summary: ToolDashboardSummary;
}) {
  return (
    <main className="tooling-page">
      <header className="tooling-page__intro">
        <div>
          <p className="eyebrow">TOOLING · РЕЕСТР</p>
          <h1>Матрицы</h1>
          <p>Паспортные данные, состояние и ресурс матриц без производственных операций.</p>
        </div>
        <Link className="ui-button ui-button--primary" href="/control/tooling/new">
          Новая матрица
        </Link>
      </header>

      <section aria-label="Сводка по матрицам" className="tooling-dashboard">
        <Link className="ui-card tooling-dashboard__card" href="/control/tooling">
          <span>Всего матриц</span>
          <strong>{summary.total}</strong>
        </Link>
        <Link className="ui-card tooling-dashboard__card" href="/control/tooling?attention=service_due">
          <span>Требуют ТО</span>
          <strong>{summary.requiresService}</strong>
        </Link>
        <Link className="ui-card tooling-dashboard__card" href="/control/tooling?attention=repair">
          <span>В ремонте</span>
          <strong>{summary.inRepair}</strong>
        </Link>
        <Link className="ui-card tooling-dashboard__card" href="/control/tooling?attention=low_resource">
          <span>Ресурс менее 20%</span>
          <strong>{summary.lowResource}</strong>
        </Link>
        <div className="ui-card tooling-dashboard__card">
          <span>Активные матрицы</span>
          <strong>{summary.activeTools}</strong>
        </div>
        <div className="ui-card tooling-dashboard__card">
          <span>Неиспользуемые</span>
          <strong>{summary.unused}</strong>
        </div>
        <Link className="ui-card tooling-dashboard__card" href="/control/tooling?status=archived">
          <span>Архивные</span>
          <strong>{summary.archived}</strong>
        </Link>
        <div className="ui-card tooling-dashboard__card">
          <span>Изделия без активной матрицы</span>
          <strong>{summary.productsWithoutActiveTool}</strong>
        </div>
      </section>

      <Form className="tooling-filters" warnOnDiscard={false}>
        <Input
          aria-label="Поиск матрицы"
          defaultValue={filters.query}
          name="query"
          placeholder="Номер, название или изделие…"
          type="search"
        />
        <Select aria-label="Статус матрицы" defaultValue={filters.status ?? 'all'} name="status">
          <option value="all">Все активные</option>
          {toolStatusValues.map((status) => (
            <option key={status} value={status}>{toolStatusLabels[status]}</option>
          ))}
        </Select>
        <Select aria-label="Изделие" defaultValue={filters.productId ?? ''} name="productId">
          <option value="">Все изделия</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>{product.name}</option>
          ))}
        </Select>
        <Select
          aria-label="Состояние матрицы"
          defaultValue={filters.attention ?? 'all'}
          name="attention"
        >
          <option value="all">Все состояния</option>
          <option value="service_due">Требует ТО</option>
          <option value="repair">В ремонте</option>
          <option value="low_resource">Ресурс &lt;20%</option>
        </Select>
        <Button type="submit" variant="secondary">Применить</Button>
      </Form>

      {records.length ? (
        <Table className="tooling-table">
          <thead>
            <tr>
              <th>№</th>
              <th>Название</th>
              <th>Версия</th>
              <th>Изделие</th>
              <th>Статус</th>
              <th>Съёмов</th>
              <th>Ресурс %</th>
              <th>Следующее ТО</th>
              <th>Последнее изменение</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => {
              const health = calculateToolHealth(record);
              return (
                <tr key={record.id}>
                  <td>
                    <Link href={`/control/tooling/${record.id}`}>{record.internalNumber}</Link>
                  </td>
                  <td>{record.name}</td>
                  <td>v{record.version}</td>
                  <td>{record.productName}</td>
                  <td>
                    <div className="tooling-table__status">
                      <Badge tone={toolStatusTone(record.status)}>
                        {toolStatusLabels[record.status]}
                      </Badge>
                      <Badge tone={toolHealthTone(health)}>{toolHealthLabels[health]}</Badge>
                      <Badge tone={record.active ? 'success' : 'neutral'}>
                        {record.active ? 'Активна' : 'Неактивна'}
                      </Badge>
                    </div>
                  </td>
                  <td>{record.currentShots.toLocaleString('ru-RU')} / {record.maxShots.toLocaleString('ru-RU')}</td>
                  <td><ToolResourceMeter currentShots={record.currentShots} maxShots={record.maxShots} /></td>
                  <td>{nextServiceLabel(record.currentShots, record.nextServiceAtShots)}</td>
                  <td>{dateFormatter.format(record.updatedAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      ) : (
        <EmptyState
          action={<Link className="ui-button ui-button--secondary" href="/control/tooling/new">Создать матрицу</Link>}
          description="Измените фильтры или добавьте первую запись."
          title="Матрицы не найдены"
        />
      )}
    </main>
  );
}
