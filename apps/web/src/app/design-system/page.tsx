import {
  Alert,
  Badge,
  Breadcrumbs,
  Button,
  ButtonGroup,
  Card,
  Checkbox,
  ClickableCard,
  DefinitionList,
  EmptyState,
  Field,
  FieldDescription,
  IconButton,
  Input,
  Message,
  PageHeader,
  Pagination,
  Panel,
  PriceDisplay,
  ProductMediaFrame,
  SegmentedControl,
  Skeleton,
  StatusBadge,
  Switch,
  Table,
  TableSkeleton,
  TableToolbar,
  Tabs,
  Textarea,
  Tooltip,
} from '../../components/ui';

const swatches = [
  ['Страница', 'var(--color-page)', 'var(--color-text)'],
  ['Поверхность', 'var(--color-surface)', 'var(--color-text)'],
  ['Выбранное состояние', 'var(--color-surface-selected)', 'var(--color-brand-strong)'],
  ['Основной синий', 'var(--color-brand)', '#fff'],
  ['Основной текст', 'var(--color-text)', '#fff'],
  ['Спокойный текст', 'var(--color-text-secondary)', '#fff'],
];

export default function DesignSystem() {
  return <main className="ds">
    <PageHeader
      actions={<Button icon="create">Создать пример</Button>}
      breadcrumbs={<Breadcrumbs items={[{ label: 'Design system' }]} />}
      description="Единая светлая система для сайта и внутренней панели: спокойная для клиентов, плотная и предсказуемая для команды."
      eyebrow="ОКРЫЛЯЕТ · DESIGN SYSTEM"
      title="Светлая система для точной работы"
    />

    <section className="ds-section"><h2>Цвет и поверхности</h2><div className="ds-grid">{swatches.map(([name, background, color]) => <div className="ds-swatch" key={name} style={{ background, color }}>{name}</div>)}</div></section>

    <section className="ds-section"><h2>Типографика и отступы</h2><div className="ds-stack"><div style={{ fontSize: 'var(--text-display)', letterSpacing: '-.055em', lineHeight: '.98' }}>Детали, рассчитанные на годы.</div><div style={{ fontSize: 'var(--text-section-title)', fontWeight: 700 }}>Заголовок раздела</div><div style={{ fontSize: 'var(--text-card-title)', fontWeight: 700 }}>Заголовок карточки</div><p>Основной текст остаётся спокойным и удобным для чтения на любом экране.</p><small>Подпись, служебная информация или уточнение</small></div></section>

    <section className="ds-section"><h2>Кнопки и иконки</h2><div className="ds-stack"><ButtonGroup><Button icon="create">Создать</Button><Button icon="edit" variant="secondary">Изменить</Button><Button icon="duplicate" variant="ghost">Дублировать</Button><Button icon="archive" variant="danger">Архивировать</Button><Button loading>Сохранение</Button></ButtonGroup><div className="ui-row"><IconButton icon="search" label="Поиск" /><IconButton icon="settings" label="Настройки" /><Tooltip description="Показывает смысл действия до его выполнения." title="Подсказка"><IconButton icon="info" label="Подробнее" /></Tooltip></div><SegmentedControl><Button size="sm">Стандарт</Button><Button size="sm" variant="ghost">Усиленное</Button></SegmentedControl></div></section>

    <section className="ds-section"><h2>Формы и статусы</h2><div className="ds-grid"><Field label="Название"><Input placeholder="Например, левое крыло" /><FieldDescription>Короткое и понятное название.</FieldDescription></Field><Field label="Комментарий"><Textarea placeholder="Добавьте примечание" /></Field><Panel><Checkbox label="Показывать в каталоге" /><div style={{ height: 'var(--space-3)' }} /><Switch label="В наличии" /></Panel></div><div className="ui-row" style={{ marginTop: 'var(--space-4)' }}><StatusBadge status="draft" /><StatusBadge status="published" /><StatusBadge status="archived" /><StatusBadge status="active" /><StatusBadge status="inactive" /><StatusBadge status="success" /><StatusBadge status="warning" /><StatusBadge status="error" /><StatusBadge status="info" /></div></section>

    <section className="ds-section"><h2>Карточки и цена</h2><div className="ds-grid"><Card><ProductMediaFrame alt="Пример фотографии детали" label="Фотография детали" /><h3 style={{ marginTop: 'var(--space-4)' }}>Крыло переднее левое</h3><Badge tone="info">Левая сторона</Badge></Card><Card variant="info"><PriceDisplay amount="14 000 ₽" label="Цена со склада" /><DefinitionList items={[{ term: 'Вес', value: '≈ 4,5 кг' }, { term: 'Срок', value: '5–7 дней' }]} /></Card><ClickableCard href="/design-system"><p className="eyebrow">КЛИКАБЕЛЬНАЯ КАРТОЧКА</p><h3>Открывает связанный раздел</h3><p>Объект и действие остаются понятными без дополнительных украшений.</p></ClickableCard></div></section>

    <section className="ds-section"><h2>Сообщения и пустые состояния</h2><div className="ds-grid"><Message title="Сохранено" tone="success">Изменения доступны в общем интерфейсе.</Message><Alert title="Нужна проверка" tone="warning">Перед публикацией заполните обязательные данные.</Alert><Alert title="Действие не выполнено" tone="danger">Исправьте отмеченные поля и повторите попытку.</Alert><EmptyState action={<Button icon="create">Создать товар</Button>} description="Начните с одного товара и заполните его последовательно." secondaryAction={<Button variant="ghost">Открыть инструкцию</Button>} title="В этом разделе пока нет товаров" /></div></section>

    <section className="ds-section"><h2>Таблицы и загрузка</h2><TableToolbar><Input aria-label="Поиск по примерам" placeholder="Поиск" type="search" /><Button icon="settings" variant="secondary">Фильтры</Button></TableToolbar><Table><thead><tr><th><input aria-label="Выбрать все строки" type="checkbox" /></th><th>Деталь</th><th>Склад</th><th>Статус</th></tr></thead><tbody><tr><td><input aria-label="Выбрать крыло переднее" type="checkbox" /></td><td>Крыло переднее</td><td>Владивосток</td><td><Badge tone="success">В наличии</Badge></td></tr></tbody></Table><Pagination currentPage={2} pageCount={4} /><div className="ds-grid" style={{ marginTop: 'var(--space-4)' }}><TableSkeleton /><Card><Skeleton /><div style={{ height: 'var(--space-3)' }} /><Skeleton /></Card></div></section>

    <section className="ds-section"><h2>Навигация и плотность</h2><Tabs items={['Обзор', 'Компоненты', 'Документация']} /><div className="ds-density" style={{ marginTop: 'var(--space-5)' }}><Card><p className="eyebrow">ПУБЛИЧНЫЙ РЕЖИМ</p><h3>Просторно и наглядно</h3><p>Больше воздуха, фотографии и пояснения только там, где они помогают выбрать.</p></Card><Card><p className="eyebrow">КОНТРОЛЬ</p><h3>Плотно и по делу</h3><p>Быстрый обзор статуса, таблицы и действия без декоративных элементов.</p></Card></div></section>

    <section className="ds-section"><h2>Мобильный пример</h2><div className="ds-mobile-frame"><Card><p className="eyebrow">НАСТРОЙКА ДЕТАЛИ</p><h3>Крыло переднее левое</h3><Button icon="create" style={{ width: '100%' }}>Выбрать исполнение</Button></Card></div></section>
  </main>;
}
