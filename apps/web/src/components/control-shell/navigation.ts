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
      { href: '/control/catalog', label: 'Обзор каталога', glyph: '◇' },
      { href: '/control/products', label: 'Товары', glyph: '□' },
      { href: '/control/configuration-templates', label: 'Шаблоны конфигурации', glyph: '⌁' },
      { href: '/control/options', label: 'Опции подготовки', glyph: '⊹' },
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
      { href: '/control/inventory', label: 'Обзор склада', glyph: '▦' },
      { href: '/control/inventory/items', label: 'Физические изделия', glyph: '◫' },
      { href: '/control/inventory/receiving', label: 'Приёмка из производства', glyph: '↓' },
      { href: '/control/inventory/reservations', label: 'Резервы', glyph: '◌' },
      { href: '/control/inventory/locations', label: 'Ячейки', glyph: '⌗' },
      { href: '/control/warehouses', label: 'Склады и цены', glyph: '▤' },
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
  if (pathname === '/control/vehicles') return { title: 'Автомобили', breadcrumbs: [{ label: 'Автомобили' }] };
  if (pathname === '/control/vehicles/brands') return { title: 'Производители', breadcrumbs: [{ label: 'Автомобили', href: '/control/vehicles' }, { label: 'Производители' }] };
  if (pathname === '/control/vehicles/models') return { title: 'Модели', breadcrumbs: [{ label: 'Автомобили', href: '/control/vehicles' }, { label: 'Модели' }] };
  if (pathname === '/control/vehicles/bodies') return { title: 'Серии / кузова', breadcrumbs: [{ label: 'Автомобили', href: '/control/vehicles' }, { label: 'Серии / кузова' }] };
  if (pathname === '/control/vehicles/compatibility') return { title: 'Совместимость', breadcrumbs: [{ label: 'Автомобили', href: '/control/vehicles' }, { label: 'Совместимость' }] };
  if (pathname === '/control/vehicles/aliases') return { title: 'Коды шасси', breadcrumbs: [{ label: 'Автомобили', href: '/control/vehicles' }, { label: 'Коды шасси' }] };
  if (/^\/control\/vehicles\/[^/]+$/.test(pathname)) return { title: 'Автомобиль', breadcrumbs: [{ label: 'Автомобили', href: '/control/vehicles' }, { label: 'Автомобиль' }] };
  if (pathname === '/control/products') return { title: 'Товары', breadcrumbs: [catalog, { label: 'Товары' }] };
  if (/^\/control\/products\/[^/]+\/configuration$/.test(pathname)) return { title: 'Конфигурация товара', breadcrumbs: [catalog, products, { label: 'Товар', href: pathname.replace(/\/configuration$/, '') }, { label: 'Конфигурация' }] };
  if (/^\/control\/products\/[^/]+$/.test(pathname)) return { title: 'Товар', breadcrumbs: [catalog, products, { label: 'Товар' }] };
  if (pathname === '/control/configuration-templates') return { title: 'Шаблоны конфигурации', breadcrumbs: [catalog, { label: 'Шаблоны конфигурации' }] };
  if (pathname === '/control/options') return { title: 'Опции подготовки', breadcrumbs: [catalog, { label: 'Опции подготовки' }] };
  if (/^\/control\/options\/[^/]+$/.test(pathname)) return { title: 'Опция подготовки', breadcrumbs: [catalog, { label: 'Опции подготовки', href: '/control/options' }, { label: 'Опция' }] };
  if (/^\/control\/production\/jobs\/[^/]+$/.test(pathname)) return { title: 'Производственное задание', breadcrumbs: [{ label: 'Производство', href: '/control/production' }, { label: 'Задание' }] };
  if (pathname === '/control/production') return { title: 'Работы в производстве', breadcrumbs: [{ label: 'Производство' }, { label: 'Работы в производстве' }] };
  if (pathname === '/control/operations') return { title: 'Операции', breadcrumbs: [{ label: 'Производство' }, { label: 'Операции' }] };
  if (pathname === '/control/inventory') return { title: 'Обзор склада', breadcrumbs: [{ label: 'Склад' }, { label: 'Обзор' }] };
  if (pathname === '/control/inventory/items') return { title: 'Физические изделия', breadcrumbs: [{ label: 'Склад', href: '/control/inventory' }, { label: 'Физические изделия' }] };
  if (/^\/control\/inventory\/items\/[^/]+$/.test(pathname)) return { title: 'Паспорт изделия', breadcrumbs: [{ label: 'Склад', href: '/control/inventory' }, { label: 'Физические изделия', href: '/control/inventory/items' }, { label: 'Паспорт изделия' }] };
  if (pathname === '/control/inventory/receiving') return { title: 'Приёмка из производства', breadcrumbs: [{ label: 'Склад', href: '/control/inventory' }, { label: 'Приёмка' }] };
  if (pathname === '/control/inventory/reservations') return { title: 'Резервы', breadcrumbs: [{ label: 'Склад', href: '/control/inventory' }, { label: 'Резервы' }] };
  if (pathname === '/control/inventory/locations') return { title: 'Ячейки', breadcrumbs: [{ label: 'Склад', href: '/control/inventory' }, { label: 'Ячейки' }] };
  if (pathname === '/control/warehouses') return { title: 'Склады и цены', breadcrumbs: [{ label: 'Склад' }, { label: 'Склады и цены' }] };
  if (pathname === '/control/sales-channels') return { title: 'Публикация', breadcrumbs: [{ label: 'Публикация' }] };

  return { title: 'Панель управления', breadcrumbs: [{ label: 'Панель управления' }] };
}
