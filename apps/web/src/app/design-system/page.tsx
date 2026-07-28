import {
  Alert,
  Badge,
  Button,
  ButtonGroup,
  Card,
  Checkbox,
  DefinitionList,
  EmptyState,
  EmailInput,
  Field,
  FieldDescription,
  FilePicker,
  Form,
  FormField,
  FormGrid,
  FormSection,
  ImagePicker,
  Input,
  MoneyInput,
  MultiSelect,
  NumberInput,
  Panel,
  PhoneInput,
  PriceDisplay,
  ProductMediaFrame,
  RadioGroup,
  SearchSelect,
  SegmentedControl,
  Skeleton,
  StatCard,
  StickyFormActions,
  Switch,
  Table,
  Tabs,
  Textarea,
  UrlInput,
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
    <header className="ds__intro">
      <p className="eyebrow">ОКРЫЛЯЕТ · DESIGN SYSTEM V1</p>
      <h1>Светлая система для точной работы.</h1>
      <p>Одна визуальная основа для сайта и внутренней системы: ясная и спокойная для клиентов, компактная и собранная для команды.</p>
    </header>

    <section className="ds-section"><h2>Цвет и поверхности</h2><div className="ds-grid">{swatches.map(([name, background, color]) => <div className="ds-swatch" key={name} style={{ background, color }}>{name}</div>)}</div></section>

    <section className="ds-section"><h2>Типографика и отступы</h2><div className="ds-stack"><div style={{ fontSize: 'var(--text-display)', letterSpacing: '-.055em', lineHeight: '.98' }}>Детали, рассчитанные на годы.</div><div style={{ fontSize: 'var(--text-section-title)', fontWeight: 700 }}>Заголовок раздела</div><div style={{ fontSize: 'var(--text-card-title)', fontWeight: 700 }}>Заголовок карточки</div><p>Основной текст остаётся спокойным и удобным для чтения на любом экране.</p><small>Подпись, служебная информация или уточнение</small></div></section>

    <section className="ds-section"><h2>Действия и ввод</h2><div className="ds-stack"><ButtonGroup><Button>Сохранить</Button><Button variant="secondary">Отменить</Button><Button variant="quiet">Подробнее</Button></ButtonGroup><SegmentedControl><Button size="sm" variant="primary">Стандарт</Button><Button size="sm" variant="quiet">Усиленное</Button></SegmentedControl><div className="ds-grid"><Field label="Название"><Input placeholder="Например, левое крыло" /><FieldDescription>Короткое и понятное название.</FieldDescription></Field><Field label="Комментарий"><Textarea placeholder="Добавьте примечание" /></Field><Panel><Checkbox label="Показывать в каталоге" /><div style={{ height: 'var(--space-3)' }} /><Switch label="В наличии" /></Panel></div></div></section>

    <section className="ds-section"><h2>Единая система форм</h2><p>Поля, подписи, подсказки, валидация и действия собираются из одних примитивов. Сервер остаётся источником бизнес-валидации.</p><Form className="ds-form" warnOnDiscard={false}><FormSection description="Набор основных полей для товара, автомобиля или склада." title="Основные данные"><FormGrid columns={2}><FormField description="Показывается пользователям." id="example-name" label="Название товара" required><Input id="example-name" placeholder="Введите название товара" required /></FormField><FormField id="example-price" label="Базовая цена" success="Цена будет показана в рублях."><MoneyInput id="example-price" placeholder="14 000" /></FormField><FormField error="Введите корректный номер телефона." id="example-phone" label="Телефон" required><PhoneInput aria-invalid="true" id="example-phone" placeholder="+7 900 000-00-00" /></FormField><FormField id="example-email" label="Email" optional><EmailInput id="example-email" placeholder="name@example.ru" /></FormField></FormGrid><FormField warning="Проверьте адрес перед публикацией." id="example-url" label="Ссылка на страницу"><UrlInput id="example-url" placeholder="https://okrylyaet.ru/..." /></FormField><RadioGroup label="Статус публикации" name="publication" options={[{ label: 'Черновик', value: 'draft' }, { description: 'Товар виден на сайте.', label: 'Опубликован', value: 'published' }]} /></FormSection><FormSection collapsible description="Файлы и множественный выбор используют нативные доступные элементы." title="Расширенные поля"><FormGrid columns={2}><FormField id="example-quantity" label="Количество"><NumberInput id="example-quantity" placeholder="0" /></FormField><FormField id="example-vehicle" label="Совместимые автомобили"><MultiSelect id="example-vehicle"><option>Land Cruiser 100</option><option>Land Cruiser 105</option><option>Lexus LX470</option></MultiSelect></FormField><FormField id="example-search" label="Поиск автомобиля"><SearchSelect id="example-search" listId="vehicle-options" options={[{ label: 'Land Cruiser 100', value: 'Toyota Land Cruiser 100' }, { label: 'Safari Y60', value: 'Nissan Safari Y60' }]} placeholder="Начните вводить" /></FormField><FormField id="example-image" label="Основное изображение"><ImagePicker id="example-image" /></FormField></FormGrid><FormField id="example-files" label="Документы"><FilePicker id="example-files" multiple /></FormField></FormSection><StickyFormActions><Button type="button">Сохранить</Button><Button type="button" variant="secondary">Сохранить и закрыть</Button></StickyFormActions></Form></section>

    <section className="ds-section"><h2>Карточки, статусы и цена</h2><div className="ds-grid"><Card><ProductMediaFrame alt="Пример фотографии детали" label="Фотография детали" /><h3 style={{ marginTop: 'var(--space-4)' }}>Крыло переднее левое</h3><Badge tone="info">Левая сторона</Badge></Card><Card><PriceDisplay amount="14 000 ₽" label="Цена со склада" /><DefinitionList items={[{ term: 'Вес', value: '≈ 4,5 кг' }, { term: 'Срок', value: '5–7 дней' }]} /></Card><Card><div className="ui-row"><Badge tone="success">Готово</Badge><Badge tone="warning">Нужна проверка</Badge><Badge tone="danger">Ошибка</Badge></div><Alert tone="info">Статусы должны объяснять ситуацию, а не привлекать внимание без причины.</Alert></Card></div></section>

    <section className="ds-section"><h2>Таблицы, пустые и загрузочные состояния</h2><Table><thead><tr><th>Деталь</th><th>Склад</th><th>Статус</th></tr></thead><tbody><tr><td>Крыло переднее</td><td>Владивосток</td><td><Badge tone="success">В наличии</Badge></td></tr></tbody></Table><div className="ds-grid" style={{ marginTop: 'var(--space-4)' }}><EmptyState description="Новые позиции появятся после публикации." title="Пока нет данных" /><Card><Skeleton /><div style={{ height: 'var(--space-3)' }} /><Skeleton /></Card><Alert tone="danger">Проверьте обязательные поля перед сохранением.</Alert></div></section>

    <section className="ds-section"><h2>Навигация и плотность</h2><Tabs items={['Обзор', 'Компоненты', 'Документация']} /><div className="ds-density" style={{ marginTop: 'var(--space-5)' }}><Card><p className="eyebrow">ПУБЛИЧНЫЙ РЕЖИМ</p><h3>Просторно и наглядно</h3><p>Больше воздуха, фотографии и пояснения только там, где они помогают выбрать.</p></Card><Card><p className="eyebrow">КОНТРОЛЬ</p><h3>Плотно и по делу</h3><p>Быстрый обзор статуса, таблицы и действия без декоративных элементов.</p></Card></div></section>

    <section className="ds-section"><h2>Мобильный пример</h2><div className="ds-mobile-frame"><Card><p className="eyebrow">НАСТРОЙКА ДЕТАЛИ</p><h3>Крыло переднее левое</h3><Button style={{ width: '100%' }}>Выбрать исполнение</Button></Card></div></section>
  </main>;
}
