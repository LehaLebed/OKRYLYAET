import Link from 'next/link';
import QRCode from 'qrcode';

import {
  Badge,
  Card,
  DefinitionList,
  EmptyState,
  ProductMediaFrame,
  Select,
  StatCard,
  Table,
} from '../ui';

type Dashboard = Awaited<
  ReturnType<
    typeof import('@okrylyaet/db/physical-inventory').getInventoryDashboard
  >
>;
type Item = NonNullable<
  Awaited<
    ReturnType<
      typeof import('@okrylyaet/db/physical-inventory').getPhysicalInventoryItemWorkspace
    >
  >
>;
type Locations = Awaited<
  ReturnType<
    typeof import('@okrylyaet/db/physical-inventory').listWarehouseLocations
  >
>;

function date(value: Date | null) {
  return value
    ? new Intl.DateTimeFormat('ru-RU', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(value)
    : '—';
}
function side(value: string) {
  return value === 'left' ? 'Левое' : value === 'right' ? 'Правое' : '—';
}
function stateLabel(value: string) {
  return (
    (
      {
        available: 'Доступно',
        reserved: 'В резерве',
        picking: 'Отбор',
        packaged: 'Упаковано',
        shipped: 'Отправлено',
        quarantined: 'Карантин',
        defective: 'Брак',
        written_off: 'Списано',
      } as Record<string, string>
    )[value] ?? value
  );
}
function stateTone(value: string) {
  return value === 'available'
    ? 'success'
    : value === 'reserved' || value === 'picking'
      ? 'warning'
      : ['quarantined', 'defective', 'written_off'].includes(value)
        ? 'danger'
        : 'neutral';
}

function qcLabel(value: string) {
  return (
    ({ approved: 'Пройден', quarantined: 'На карантине', rejected: 'Не пройден' } as Record<string, string>)[value] ?? 'Не указан'
  );
}

export function PhysicalInventoryDashboard({
  dashboard,
}: {
  dashboard: Dashboard;
}) {
  return (
    <main className="inventory-dashboard">
      <section className="inventory-dashboard__intro">
        <div>
          <p className="eyebrow">СКЛАД · ФИЗИЧЕСКИЕ ИЗДЕЛИЯ</p>
          <h2>Что реально находится на складе</h2>
          <p>
            Каждая карточка — отдельное изготовленное изделие с точной
            физической конфигурацией и историей.
          </p>
        </div>
        <div className="inventory-dashboard__actions">
          <Link
            className="ui-button ui-button--primary ui-button--md"
            href="/control/inventory/receiving"
          >
            Принять из производства
          </Link>
          <Link
            className="ui-button ui-button--secondary ui-button--md"
            href="/control/inventory/items"
          >
            Все изделия
          </Link>
        </div>
      </section>
      <section className="inventory-dashboard__kpis">
        <StatCard label="Доступно" value={String(dashboard.kpis.available)} />
        <StatCard label="В резерве" value={String(dashboard.kpis.reserved)} />
        <StatCard
          label="Без подготовки"
          value={String(dashboard.kpis.unprepared)}
        />
        <StatCard
          label="Подготовлено"
          value={String(dashboard.kpis.prepared)}
        />
        <StatCard label="Карантин" value={String(dashboard.kpis.quarantined)} />
      </section>
      <InventoryList items={dashboard.items.slice(0, 8)} compact />
      <p className="inventory-dashboard__footer">
        <Link href="/control/inventory/items">
          Открыть полный список физических изделий →
        </Link>
      </p>
    </main>
  );
}

export function InventoryList({
  items,
  compact = false,
}: {
  items: Dashboard['items'];
  compact?: boolean;
}) {
  if (!items.length)
    return (
      <EmptyState
        title="Физических изделий пока нет"
        description="После пройденного QC примите готовое изделие из производства."
      />
    );
  return (
    <Table className="inventory-list">
      <thead>
        <tr>
          <th>Изделие</th>
          <th>Автомобиль</th>
          <th>Сторона</th>
          <th>Подготовка</th>
          <th>Статус</th>
          <th>Где лежит</th>
          <th>Получено</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id}>
            <td>
              <Link
                className="inventory-list__item"
                href={`/control/inventory/items/${item.id}`}
              >
                <ProductMediaFrame
                  alt={`Изделие ${item.inventoryNumber}`}
                  label={side(item.side).toUpperCase()}
                />
                <span>
                  <strong>{item.inventoryNumber}</strong>
                  <small>{item.product}</small>
                </span>
              </Link>
            </td>
            <td>
              {[item.manufacturer, item.vehicleModel, item.vehicleBody]
                .filter(Boolean)
                .join(' · ') || '—'}
            </td>
            <td>{side(item.side)}</td>
            <td>
              <span>{item.preparationLabel}</span>
              <small>
                {item.configuration.execution === 'REINFORCED'
                  ? 'Усиленное'
                  : 'Стандартное'}
              </small>
            </td>
            <td>
              <Badge tone={stateTone(item.inventoryStatus) as 'success'}>
                {stateLabel(item.inventoryStatus)}
              </Badge>
            </td>
            <td>
              {item.warehouse}
              <small>{item.location ?? 'Ячейка не указана'}</small>
            </td>
            <td>{date(item.receivedAt)}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

export function InventoryItemsPage({
  dashboard,
  locations,
  query,
}: {
  dashboard: Dashboard;
  locations: Locations;
  query: Record<string, string | undefined>;
}) {
  const items = dashboard.items.filter(
    (item) =>
      (!query.status || item.inventoryStatus === query.status) &&
      (!query.preparation || item.preparationState === query.preparation) &&
      (!query.warehouse || item.warehouseId === query.warehouse) &&
      (!query.side || item.side === query.side) &&
      (!query.query ||
        `${item.inventoryNumber} ${item.product} ${item.manufacturer ?? ''} ${item.vehicleModel ?? ''}`
          .toLocaleLowerCase('ru-RU')
          .includes(query.query.toLocaleLowerCase('ru-RU'))),
  );
  const warehouses = [
    ...new Map(
      locations.map((location) => [location.warehouseId, location]),
    ).values(),
  ];
  return (
    <main className="inventory-dashboard">
      <section className="inventory-dashboard__intro">
        <div>
          <p className="eyebrow">СКЛАД · РЕЕСТР</p>
          <h2>Физические изделия</h2>
          <p>
            Поиск выполняется по паспорту реального объекта, а не по
            обезличенному количеству.
          </p>
        </div>
        <Link
          className="ui-button ui-button--primary ui-button--md"
          href="/control/inventory/receiving"
        >
          Приёмка
        </Link>
      </section>
      <form className="inventory-dashboard__filters">
        <input
          defaultValue={query.query}
          name="query"
          placeholder="Номер, изделие или автомобиль"
          type="search"
        />
        <Select defaultValue={query.status ?? ''} name="status">
          <option value="">Все статусы</option>
          <option value="available">Доступно</option>
          <option value="reserved">В резерве</option>
          <option value="quarantined">Карантин</option>
        </Select>
        <Select defaultValue={query.preparation ?? ''} name="preparation">
          <option value="">Любая подготовка</option>
          <option value="unprepared">Без подготовки</option>
          <option value="partially_prepared">Частично</option>
          <option value="prepared_configured">Точная конфигурация</option>
        </Select>
        <Select defaultValue={query.warehouse ?? ''} name="warehouse">
          <option value="">Все склады</option>
          {warehouses.map((warehouse) => (
            <option key={warehouse.warehouseId} value={warehouse.warehouseId}>
              {warehouse.warehouseName}
            </option>
          ))}
        </Select>
        <Select defaultValue={query.side ?? ''} name="side">
          <option value="">Любая сторона</option>
          <option value="left">Левое</option>
          <option value="right">Правое</option>
        </Select>
        <button
          className="ui-button ui-button--secondary ui-button--sm"
          type="submit"
        >
          Показать
        </button>
      </form>
      <InventoryList items={items} />
    </main>
  );
}

export async function PhysicalItemWorkspace({
  item,
  locations,
  actions,
}: {
  item: Item;
  locations: Locations;
  actions: {
    reserve: (formData: FormData) => Promise<void>;
    release: (formData: FormData) => Promise<void>;
    status: (formData: FormData) => Promise<void>;
    move: (formData: FormData) => Promise<void>;
  };
}) {
  const warehouseLocations = locations.filter(
    (location) => location.warehouseId === item.warehouseId,
  );
  const qrSvg = await QRCode.toString(
    item.qrPayload ?? `/control/inventory/items/${item.id}`,
    { type: 'svg', margin: 1, width: 144, errorCorrectionLevel: 'M' },
  );
  return (
    <main className="physical-item-workspace">
      <header className="physical-item-workspace__header">
        <ProductMediaFrame
          alt={`Физическое изделие ${item.inventoryNumber}`}
          label={side(item.side).toUpperCase()}
        />
        <div>
          <p className="eyebrow">ПАСПОРТ ИЗДЕЛИЯ · {item.inventoryNumber}</p>
          <h2>{item.product}</h2>
          <p>
            {[item.manufacturer, item.vehicleModel, item.vehicleBody]
              .filter(Boolean)
              .join(' · ')}{' '}
            · {side(item.side)} сторона
          </p>
          <div className="physical-item-workspace__status">
            <Badge tone={stateTone(item.inventoryStatus) as 'success'}>
              {stateLabel(item.inventoryStatus)}
            </Badge>
            <Badge>{item.preparationLabel}</Badge>
            <span>
              {item.warehouse}
              {item.locationCode ? ` · ${item.locationCode}` : ''}
            </span>
          </div>
        </div>
      </header>
      <section className="physical-item-workspace__actions">
        <Link
          className="ui-button ui-button--secondary ui-button--md"
          href={
            item.productionJobId
              ? `/control/production/jobs/${item.productionJobId}`
              : '/control/production'
          }
        >
          Открыть производство
        </Link>
        {item.inventoryStatus === 'available' ? (
          <form action={actions.reserve}>
            <input name="itemId" type="hidden" value={item.id} />
            <button
              className="ui-button ui-button--primary ui-button--md"
              type="submit"
            >
              Зарезервировать
            </button>
          </form>
        ) : null}
        {item.inventoryStatus === 'reserved' ? (
          <form action={actions.release}>
            <input name="itemId" type="hidden" value={item.id} />
            <button
              className="ui-button ui-button--primary ui-button--md"
              type="submit"
            >
              Снять резерв
            </button>
          </form>
        ) : null}
        {item.inventoryStatus === 'available' ? (
          <form action={actions.status}>
            <input name="itemId" type="hidden" value={item.id} />
            <input name="status" type="hidden" value="quarantined" />
            <button
              className="ui-button ui-button--secondary ui-button--md"
              type="submit"
            >
              В карантин
            </button>
          </form>
        ) : null}
        {item.inventoryStatus === 'quarantined' ? (
          <form action={actions.status}>
            <input name="itemId" type="hidden" value={item.id} />
            <input name="status" type="hidden" value="available" />
            <button
              className="ui-button ui-button--primary ui-button--md"
              type="submit"
            >
              Вернуть в доступные
            </button>
          </form>
        ) : null}
      </section>
      <section className="physical-item-workspace__facts">
        <Card>
          <span>Инвентарный номер</span>
          <strong>{item.inventoryNumber}</strong>
        </Card>
        <Card>
          <span>QC</span>
          <strong>{qcLabel(item.qcStatus)}</strong>
        </Card>
        <Card>
          <span>Получено</span>
          <strong>{date(item.receivedAt)}</strong>
        </Card>
        <Card>
          <span>Резерв</span>
          <strong>
            {item.reservations.find(
              (reservation) => reservation.status === 'active',
            )
              ? 'Активен'
              : 'Нет'}
          </strong>
        </Card>
      </section>
      <section className="physical-item-workspace__body">
        <nav
          className="physical-item-workspace__nav"
          aria-label="Разделы паспорта"
        >
          <a href="#overview">Обзор</a>
          <a href="#configuration">Конфигурация</a>
          <a href="#history">История</a>
          <a href="#reservations">Резервы</a>
          <a href="#traceability">Прослеживаемость</a>
        </nav>
        <div>
          <section id="overview" className="physical-item-workspace__section">
            <h3>Физическое состояние</h3>
            <DefinitionList
              items={[
                { term: 'Склад', value: item.warehouse },
                { term: 'Ячейка', value: item.location ?? 'Не указана' },
                { term: 'Класс изделия', value: item.preparationLabel },
                {
                  term: 'Вес',
                  value: item.weightGrams
                    ? `${item.weightGrams} г`
                    : 'Не измерен',
                },
                { term: 'Заметка', value: item.notes ?? '—' },
              ]}
            />
            <form
              action={actions.move}
              className="physical-item-workspace__move"
            >
              <input name="itemId" type="hidden" value={item.id} />
              <label>
                Ячейка
                <Select
                  defaultValue={item.locationCode ?? ''}
                  name="storageLocationId"
                >
                  <option value="">Не указана</option>
                  {warehouseLocations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.code} · {location.name}
                    </option>
                  ))}
                </Select>
              </label>
              <input
                name="warehouseId"
                type="hidden"
                value={item.warehouseId}
              />
              <button
                className="ui-button ui-button--secondary ui-button--sm"
                type="submit"
              >
                Переместить
              </button>
            </form>
          </section>
          <section
            id="configuration"
            className="physical-item-workspace__section"
          >
            <h3>Точная изготовленная конфигурация</h3>
            <p>
              Это состояние, которое физически существует у изделия. Изменение
              каталога не перепишет этот паспорт.
            </p>
            <DefinitionList
              items={[
                {
                  term: 'Исполнение',
                  value:
                    item.configuration.execution === 'REINFORCED'
                      ? 'Усиленное'
                      : 'Стандартное',
                },
                {
                  term: 'Подготовка',
                  value:
                    item.configuration.selections
                      ?.filter(
                        (selection) =>
                          !/^(Стандартная толщина|Усиленное исполнение)$/u.test(
                            selection,
                          ),
                      )
                      .join(' · ') || 'Нет необратимой подготовки',
                },
              ]}
            />
          </section>
          <section id="history" className="physical-item-workspace__section">
            <h3>Движения и история</h3>
            {item.movements.length ? (
              <ol className="physical-item-workspace__timeline">
                {item.movements.map((movement) => (
                  <li key={movement.id}>
                    <span />
                    <div>
                      <strong>
                        {(
                          {
                            received_from_production: 'Принято из производства',
                            reserved: 'Зарезервировано',
                            reservation_released: 'Резерв снят',
                            moved: 'Перемещено',
                            quarantined: 'Переведено в карантин',
                            available: 'Возвращено в доступные',
                          } as Record<string, string>
                        )[movement.type] ?? movement.type}
                      </strong>
                      <p>
                        {date(movement.occurredAt)} ·{' '}
                        {movement.actor ?? 'Система'}
                        {movement.reason ? ` · ${movement.reason}` : ''}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState title="История пока пуста" />
            )}
          </section>
          <section
            id="reservations"
            className="physical-item-workspace__section"
          >
            <h3>Резервы</h3>
            {item.reservations.length ? (
              <Table>
                <thead>
                  <tr>
                    <th>Статус</th>
                    <th>Когда</th>
                    <th>Контекст</th>
                    <th>Кем</th>
                  </tr>
                </thead>
                <tbody>
                  {item.reservations.map((reservation) => (
                    <tr key={reservation.id}>
                      <td>
                        <Badge
                          tone={
                            reservation.status === 'active'
                              ? 'warning'
                              : 'neutral'
                          }
                        >
                          {reservation.status === 'active' ? 'Активен' : 'Снят'}
                        </Badge>
                      </td>
                      <td>{date(reservation.reservedAt)}</td>
                      <td>{reservation.contextNote ?? 'Ручной резерв'}</td>
                      <td>{reservation.reservedBySubject ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <EmptyState
                title="Резервов нет"
                description="Когда изделие закрепят под спрос, это будет отражено здесь."
              />
            )}
          </section>
          <section
            id="traceability"
            className="physical-item-workspace__section"
          >
            <h3>Прослеживаемость</h3>
            <DefinitionList
              items={[
                {
                  term: 'Источник',
                  value: item.productionJobId ? (
                    <Link
                      href={`/control/production/jobs/${item.productionJobId}`}
                    >
                      {item.productionJobCode}
                    </Link>
                  ) : (
                    'Нет производственного источника'
                  ),
                },
                {
                  term: 'Группа производства',
                  value: item.productionGroupTitle ?? 'Складское пополнение',
                },
                {
                  term: 'QR',
                  value: (
                    <a href={item.qrPayload ?? '#'}>
                      {item.inventoryNumber} · открыть паспорт
                    </a>
                  ),
                },
              ]}
            />
            <div
              className="physical-item-workspace__qr"
              aria-label={`QR-паспорт ${item.inventoryNumber}`}
            >
              <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: qrSvg }} />
              <strong>{item.inventoryNumber}</strong>
              <small>Сканирование откроет этот паспорт</small>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
