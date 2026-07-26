'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { Dialog, Input } from '../ui';
import { controlNavigation, controlRouteMeta, isControlGroupActive, isControlLinkActive, type ControlNavigationGroup, type ControlNavigationLink } from './navigation';

type SearchItem = ControlNavigationLink & { group?: string };

function isGroup(item: ControlNavigationLink | ControlNavigationGroup): item is ControlNavigationGroup {
  return 'links' in item;
}

function ControlBreadcrumbs({ items }: { items: ReturnType<typeof controlRouteMeta>['breadcrumbs'] }) {
  return <nav aria-label="Хлебные крошки" className="control-shell__breadcrumbs">{items.map((item, index) => <span key={`${item.label}-${index}`}>{item.href ? <Link href={item.href}>{item.label}</Link> : item.label}{index < items.length - 1 ? <i aria-hidden="true">/</i> : null}</span>)}</nav>;
}

function CommandPalette({ onClose, searchItems }: { onClose: () => void; searchItems: SearchItem[] }) {
  const [query, setQuery] = useState('');
  const [catalogItems, setCatalogItems] = useState<SearchItem[]>([]);
  const normalizedQuery = query.trim().toLocaleLowerCase('ru-RU');
  useEffect(() => { let current = true; if (query.trim().length < 2) return () => { current = false; }; fetch(`/api/v1/control/search?q=${encodeURIComponent(query)}`).then((response) => response.ok ? response.json() : { items: [] }).then((payload) => { if (current) setCatalogItems((payload.items ?? []).map((item: { href: string; kind: string; label: string }) => ({ ...item, glyph: item.kind === 'Автомобиль' ? '⌘' : '□', group: item.kind }))); }).catch(() => { if (current) setCatalogItems([]); }); return () => { current = false; }; }, [query]);
  const matches = normalizedQuery ? [...catalogItems, ...searchItems.filter((item) => `${item.label} ${item.group ?? ''}`.toLocaleLowerCase('ru-RU').includes(normalizedQuery))] : searchItems;

  return <Dialog labelledBy="control-search-title" onDismiss={onClose}><div className="control-shell__command"><div className="control-shell__command-head"><div><p className="eyebrow">БЫСТРЫЙ ПЕРЕХОД</p><h2 id="control-search-title">Поиск по панели</h2></div><button aria-label="Закрыть поиск" className="control-shell__command-close" onClick={onClose} type="button">×</button></div><Input autoFocus onChange={(event) => setQuery(event.target.value)} placeholder="Товары, автомобили, цены…" value={query} /><div aria-live="polite" className="control-shell__command-results">{matches.length ? matches.map((item) => <Link href={item.href} key={`${item.href}-${item.group ?? ''}`} onClick={onClose}><span aria-hidden="true" className="control-shell__nav-glyph">{item.glyph}</span><span><strong>{item.label}</strong>{item.group ? <small>{item.group}</small> : null}</span><kbd>↵</kbd></Link>) : <p>Подходящих записей или разделов пока нет.</p>}</div><p className="control-shell__command-hint"><kbd>Esc</kbd> закрыть</p></div></Dialog>;
}

export function ControlShell({ children, userEmail, userName }: { children: React.ReactNode; userEmail?: string | null; userName?: string | null }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<string[]>(() => controlNavigation.filter(isGroup).map((item) => item.id));
  const route = controlRouteMeta(pathname);
  const searchItems = useMemo(() => controlNavigation.flatMap((item) => isGroup(item) ? item.links.map((link) => ({ ...link, group: item.label })) : [item]), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleGroup = (groupId: string) => setExpandedGroups((current) => current.includes(groupId) ? current.filter((id) => id !== groupId) : [...current, groupId]);

  return <div className={`control-shell${collapsed ? ' is-collapsed' : ''}${drawerOpen ? ' is-drawer-open' : ''}`}>
    <aside aria-label="Основная навигация" className="control-shell__sidebar">
      <div className="control-shell__brand"><Link aria-label="ОКРЫЛЯЕТ · Сегодня" href="/control"><span className="control-shell__brand-mark">О</span><span className="control-shell__brand-text">ОКРЫЛЯЕТ</span></Link><button aria-label={collapsed ? 'Развернуть навигацию' : 'Свернуть навигацию'} className="control-shell__collapse" onClick={() => setCollapsed((value) => !value)} type="button">{collapsed ? '›' : '‹'}</button></div>
      <nav className="control-shell__navigation">{controlNavigation.map((item) => {
        if (!isGroup(item)) return <Link aria-current={isControlLinkActive(pathname, item.href) ? 'page' : undefined} aria-label={item.label} className="control-shell__nav-link" href={item.href} key={item.href} onClick={() => setDrawerOpen(false)} title={collapsed ? item.label : undefined}><span aria-hidden="true" className="control-shell__nav-glyph">{item.glyph}</span><span className="control-shell__nav-label">{item.label}</span></Link>;
        const isActive = isControlGroupActive(pathname, item);
        const isExpanded = isActive || expandedGroups.includes(item.id);
        return <section className={`control-shell__nav-group${isActive ? ' is-active' : ''}`} key={item.id}><button aria-expanded={isExpanded} aria-label={`${item.label}: ${isExpanded ? 'свернуть' : 'развернуть'}`} className="control-shell__nav-group-toggle" onClick={() => toggleGroup(item.id)} type="button" title={collapsed ? item.label : undefined}><span aria-hidden="true" className="control-shell__nav-glyph">{item.glyph}</span><span className="control-shell__nav-label">{item.label}</span><span aria-hidden="true" className="control-shell__chevron">⌄</span></button>{isExpanded ? <div className="control-shell__nav-submenu">{item.links.map((link) => <Link aria-current={isControlLinkActive(pathname, link.href) ? 'page' : undefined} href={link.href} key={link.href} onClick={() => setDrawerOpen(false)}><span>{link.label}</span></Link>)}</div> : null}</section>;
      })}</nav>
      <div className="control-shell__sidebar-foot"><span className="control-shell__environment">Внутренняя система</span></div>
    </aside>
    <button aria-label="Закрыть меню" className="control-shell__scrim" onClick={() => setDrawerOpen(false)} type="button" />
    <div className="control-shell__main"><header className="control-shell__header"><div className="control-shell__heading"><button aria-label="Открыть меню" className="control-shell__mobile-menu" onClick={() => setDrawerOpen(true)} type="button">☰</button><div><ControlBreadcrumbs items={route.breadcrumbs} /><h1>{route.title}</h1></div></div><div className="control-shell__header-actions"><button aria-keyshortcuts="Meta+K Control+K" className="control-shell__search-trigger" onClick={() => setSearchOpen(true)} type="button"><span>Поиск</span><kbd>⌘ K</kbd></button><span aria-label="Уведомления появятся здесь" className="control-shell__notifications" role="img" title="Уведомления появятся здесь">◦</span><details className="control-shell__user-menu"><summary><span aria-hidden="true" className="control-shell__avatar">{(userName ?? userEmail ?? 'С').slice(0, 1).toLocaleUpperCase('ru-RU')}</span><span className="control-shell__user-name">{userName ?? 'Сотрудник'}</span></summary><div><strong>{userName ?? 'Сотрудник'}</strong>{userEmail ? <small>{userEmail}</small> : null}</div></details></div></header><div className="control-shell__content">{children}</div></div>
    {searchOpen ? <CommandPalette onClose={() => setSearchOpen(false)} searchItems={searchItems} /> : null}
  </div>;
}
