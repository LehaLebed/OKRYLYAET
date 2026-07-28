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
} from '../application/tooling';
import {
  nextServiceLabel,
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
}: {
  filters: ToolListInput;
  products: ToolProduct[];
  records: ToolListRecord[];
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
        <Button type="submit" variant="secondary">Применить</Button>
      </Form>

      {records.length ? (
        <Table className="tooling-table">
          <thead>
            <tr>
              <th>№</th>
              <th>Название</th>
              <th>Изделие</th>
              <th>Статус</th>
              <th>Съёмов</th>
              <th>Ресурс %</th>
              <th>Следующее ТО</th>
              <th>Последнее изменение</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id}>
                <td>
                  <Link href={`/control/tooling/${record.id}`}>{record.internalNumber}</Link>
                </td>
                <td>{record.name}</td>
                <td>{record.productName}</td>
                <td>
                  <Badge tone={toolStatusTone(record.status)}>
                    {toolStatusLabels[record.status]}
                  </Badge>
                </td>
                <td>{record.currentShots.toLocaleString('ru-RU')} / {record.maxShots.toLocaleString('ru-RU')}</td>
                <td><ToolResourceMeter currentShots={record.currentShots} maxShots={record.maxShots} /></td>
                <td>{nextServiceLabel(record.currentShots, record.nextServiceAtShots)}</td>
                <td>{dateFormatter.format(record.updatedAt)}</td>
              </tr>
            ))}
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
