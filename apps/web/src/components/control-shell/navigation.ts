export type ControlBreadcrumb = { label: string; href?: string };

export type ControlNavigationLink = {
  href: string;
  label: string;
  glyph: string;
};

export type ControlNavigationGroup = {
  id: string;
  label: string;
  glyph: string;
  links: ControlNavigationLink[];
};

export const controlNavigation: Array<ControlNavigationLink | ControlNavigationGroup> = [
  { href: '/control', label: 'Сегодня', glyph: '◌' },
  {
    id: 'catalog',
    label: 'Каталог',
    glyph: '◇',
    links: [
      { href: '/control/catalog', label: 'Catalog Builder', glyph: '◇' },
      { href: '/control/vehicles', label: 'Автомобили', glyph: '⌘' },
      { href: '/control/products', label: 'Товары', glyph: '□' },
      { href: '/control/configurations', label: 'Конфигурации', glyph: '⌁' },
      { href: '/control/prices', label: 'Цены', glyph: '₽' },
      { href: '/control/media', label: 'Медиа', glyph: '◉' },
      { href: '/control/publications', label: 'Публикации', glyph: '↗' },
    ],
  },
  {
    id: 'vehicles',
    label: 'Автомобили',
    glyph: '⌘',
    links: [
      { href: '/control/vehicles', label: 'Автомобили', glyph: '⌘' },
      { href: '/control/vehicles/brands', label: 'Производители', glyph: '◈' },
      { href: '/control/vehicles/models', label: 'Модели', glyph: '◇' },
      { href: '/control/vehicles/bodies', label: 'Серии / кузова', glyph: '▱' },
      { href: '/control/vehicles/compatibility', label: 'Совместимость', glyph: '⇄' },
      { href: '/control/vehicles/aliases', label: 'Коды шасси', glyph: '⌁' },
    ],
  },
  {
    id: 'production',
    label: 'Производство',
    glyph: '▧',
    links: [
      { href: '/control/production', label: 'Работы в производстве', glyph: '◫' },
      { href: '/control/operations', label: 'Операции', glyph: '▧' },
    ],
  },
  {
    id: 'inventory',
    label: 'Склад',
    glyph: '▦',
    links: [
      { href: '/control/inventory', label: 'Остатки', glyph: '▦' },
      { href: '/control/warehouses', label: 'Склады и цены', glyph: '▤' },
    ],
  },
  {
    id: 'customers',
    label: 'Клиенты и заказы',
    glyph: '◉',
    links: [
      { href: '/control/customers', label: 'Клиенты', glyph: '◉' },
      { href: '/control/orders', label: 'Заказы', glyph: '□' },
    ],
  },
  { href: '/control/sales-channels', label: 'Публикация', glyph: '↗' },
];

export function isControlLinkActive(pathname: string, href: string) {
  return href === '/control' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export function isControlGroupActive(pathname: string, group: ControlNavigationGroup) {
  return group.links.some((link) => isControlLinkActive(pathname, link.href));
}

export function controlRouteMeta(pathname: string): { breadcrumbs: ControlBreadcrumb[]; title: string } {
  const catalog = { label: 'Каталог', href: '/control/catalog' };
  const products = { label: 'Товары', href: '/control/products' };

  if (pathname === '/control') return { title: 'Сегодня', breadcrumbs: [{ label: 'Сегодня' }] };
  if (pathname === '/control/catalog') return { title: 'Каталог', breadcrumbs: [catalog] };
  if (pathname === '/control/vehicles/new') return { title: 'Новый автомобиль', breadcrumbs: [catalog, { label: 'Автомобили', href: '/control/vehicles' }, { label: 'Новый автомобиль' }] };
  if (pathname === '/control/vehicles') return { title: 'Автомобили', breadcrumbs: [{ label: 'Автомобили' }] };
  if (pathname === '/control/vehicles/brands') return { title: 'Производители', breadcrumbs: [{ label: 'Автомобили', href: '/control/vehicles' }, { label: 'Производители' }] };
  if (pathname === '/control/vehicles/models') return { title: 'Модели', breadcrumbs: [{ label: 'Автомобили', href: '/control/vehicles' }, { label: 'Модели' }] };
  if (pathname === '/control/vehicles/bodies') return { title: 'Серии / кузова', breadcrumbs: [{ label: 'Автомобили', href: '/control/vehicles' }, { label: 'Серии / кузова' }] };
  if (pathname === '/control/vehicles/compatibility') return { title: 'Совместимость', breadcrumbs: [{ label: 'Автомобили', href: '/control/vehicles' }, { label: 'Совместимость' }] };
  if (pathname === '/control/vehicles/aliases') return { title: 'Коды шасси', breadcrumbs: [{ label: 'Автомобили', href: '/control/vehicles' }, { label: 'Коды шасси' }] };
  if (/^\/control\/vehicles\/[^/]+$/.test(pathname)) return { title: 'Автомобиль', breadcrumbs: [{ label: 'Автомобили', href: '/control/vehicles' }, { label: 'Автомобиль' }] };
  if (pathname === '/control/products') return { title: 'Товары', breadcrumbs: [catalog, { label: 'Товары' }] };
  if (pathname === '/control/products/new') return { title: 'Новый товар', breadcrumbs: [catalog, products, { label: 'Новый товар' }] };
  if (/^\/control\/products\/[^/]+\/configuration$/.test(pathname)) return { title: 'Конфигурация товара', breadcrumbs: [catalog, products, { label: 'Товар', href: pathname.replace(/\/configuration$/, '') }, { label: 'Конфигурация' }] };
  if (/^\/control\/products\/[^/]+$/.test(pathname)) return { title: 'Товар', breadcrumbs: [catalog, products, { label: 'Товар' }] };
  if (pathname === '/control/configuration-templates') return { title: 'Шаблоны конфигурации', breadcrumbs: [catalog, { label: 'Шаблоны конфигурации' }] };
  if (pathname === '/control/configurations') return { title: 'Конфигурации', breadcrumbs: [catalog, { label: 'Конфигурации' }] };
  if (pathname === '/control/prices') return { title: 'Цены', breadcrumbs: [catalog, { label: 'Цены' }] };
  if (pathname === '/control/media') return { title: 'Медиа', breadcrumbs: [catalog, { label: 'Медиа' }] };
  if (pathname === '/control/publications') return { title: 'Публикации', breadcrumbs: [catalog, { label: 'Публикации' }] };
  if (pathname === '/control/options') return { title: 'Опции подготовки', breadcrumbs: [catalog, { label: 'Опции подготовки' }] };
  if (/^\/control\/options\/[^/]+$/.test(pathname)) return { title: 'Опция подготовки', breadcrumbs: [catalog, { label: 'Опции подготовки', href: '/control/options' }, { label: 'Опция' }] };
  if (/^\/control\/production\/jobs\/[^/]+$/.test(pathname)) return { title: 'Производственное задание', breadcrumbs: [{ label: 'Производство', href: '/control/production' }, { label: 'Задание' }] };
  if (pathname === '/control/production') return { title: 'Работы в производстве', breadcrumbs: [{ label: 'Производство' }, { label: 'Работы в производстве' }] };
  if (pathname === '/control/operations') return { title: 'Операции', breadcrumbs: [{ label: 'Производство' }, { label: 'Операции' }] };
  if (pathname === '/control/inventory') return { title: 'Остатки', breadcrumbs: [{ label: 'Склад' }, { label: 'Остатки' }] };
  if (pathname === '/control/warehouses') return { title: 'Склады и цены', breadcrumbs: [{ label: 'Склад' }, { label: 'Склады и цены' }] };
  if (pathname === '/control/customers/new') return { title: 'Новый клиент', breadcrumbs: [{ label: 'Клиенты', href: '/control/customers' }, { label: 'Новый клиент' }] };
  if (pathname === '/control/customers') return { title: 'Клиенты', breadcrumbs: [{ label: 'Клиенты' }] };
  if (/^\/control\/customers\/[^/]+$/.test(pathname)) return { title: 'Клиент', breadcrumbs: [{ label: 'Клиенты', href: '/control/customers' }, { label: 'Карточка клиента' }] };
  if (pathname === '/control/orders') return { title: 'Заказы', breadcrumbs: [{ label: 'Клиенты', href: '/control/customers' }, { label: 'Заказы' }] };
  if (/^\/control\/orders\/[^/]+$/.test(pathname)) return { title: 'Заказ', breadcrumbs: [{ label: 'Клиенты', href: '/control/customers' }, { label: 'Заказы', href: '/control/orders' }, { label: 'Заказ' }] };
  if (pathname === '/control/sales-channels') return { title: 'Публикация', breadcrumbs: [{ label: 'Публикация' }] };

  return { title: 'Панель управления', breadcrumbs: [{ label: 'Панель управления' }] };
}
