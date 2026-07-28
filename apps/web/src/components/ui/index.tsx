import type {
  ButtonHTMLAttributes,
  CSSProperties,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TableHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import {
  Archive,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Copy,
  Edit3,
  Info,
  LoaderCircle,
  Package,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Trash2,
  Truck,
  UserRound,
  Warehouse,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';

type ClassNameProps = { className?: string };

function join(...names: Array<string | undefined | false>) {
  return names.filter(Boolean).join(' ');
}

export type IconName =
  | 'archive'
  | 'create'
  | 'customer'
  | 'delete'
  | 'duplicate'
  | 'edit'
  | 'info'
  | 'inventory'
  | 'production'
  | 'publish'
  | 'restore'
  | 'search'
  | 'settings'
  | 'vehicle'
  | 'close'
  | 'next'
  | 'previous';

const iconLibrary: Record<IconName, LucideIcon> = {
  archive: Archive,
  close: X,
  create: Plus,
  customer: UserRound,
  delete: Trash2,
  duplicate: Copy,
  edit: Edit3,
  info: Info,
  inventory: Warehouse,
  next: ChevronRight,
  previous: ChevronLeft,
  production: Wrench,
  publish: CheckCircle2,
  restore: RotateCcw,
  search: Search,
  settings: Settings,
  vehicle: Truck,
};

export function Icon({ label, name, size = 18 }: { label?: string; name: IconName; size?: number }) {
  const Glyph = iconLibrary[name];
  return <Glyph aria-hidden={label ? undefined : true} aria-label={label} className="ui-icon" role={label ? 'img' : undefined} size={size} strokeWidth={1.8} />;
}

export function IconInfo({ title = 'Подробнее' }: { title?: string }) {
  return <Icon label={title} name="info" />;
}

export function IconClose() {
  return <Icon name="close" />;
}

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'quiet' | 'danger';

export function Button({
  children,
  className,
  icon,
  loading = false,
  size = 'md',
  variant = 'primary',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & ClassNameProps & { icon?: IconName; loading?: boolean; size?: 'sm' | 'md' | 'lg'; variant?: ButtonVariant }) {
  const disabled = props.disabled || loading;
  return <button aria-busy={loading || undefined} className={join('ui-button', `ui-button--${variant}`, `ui-button--${size}`, loading && 'is-loading', className)} disabled={disabled} {...props}>
    {loading ? <LoaderCircle aria-hidden="true" className="ui-button__spinner" size={16} /> : icon ? <Icon name={icon} size={16} /> : null}
    <span>{children}</span>
  </button>;
}

export const LoadingButton = Button;

export function IconButton({ children, className, icon, label, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & ClassNameProps & { children?: ReactNode; icon?: IconName; label: string }) {
  return <button aria-label={label} className={join('ui-icon-button', className)} {...props}>{icon ? <Icon name={icon} /> : children}</button>;
}

export function ButtonGroup({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={join('ui-button-group', className)}>{children}</div>;
}

export function SegmentedControl({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={join('ui-segmented-control', className)} role="group">{children}</div>;
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement> & ClassNameProps) {
  return <input className={join('ui-input', className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & ClassNameProps) {
  return <textarea className={join('ui-textarea', className)} {...props} />;
}

export function Select({ children, className, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode } & ClassNameProps) {
  return <select className={join('ui-select', className)} {...props}>{children}</select>;
}

export function Checkbox({ label, className, ...props }: InputHTMLAttributes<HTMLInputElement> & ClassNameProps & { label: ReactNode }) {
  return <label className={join('ui-check-control', className)}><input type="checkbox" {...props} /><span aria-hidden="true" />{label}</label>;
}

export function Switch({ label, className, ...props }: InputHTMLAttributes<HTMLInputElement> & ClassNameProps & { label: ReactNode }) {
  return <label className={join('ui-switch', className)}><input type="checkbox" {...props} /><span aria-hidden="true" />{label}</label>;
}

export function Field({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  return <label className={join('ui-field', className)}><span className="ui-field__label">{label}</span>{children}</label>;
}

export function FieldDescription({ children }: { children: ReactNode }) {
  return <p className="ui-field__description">{children}</p>;
}

export function FieldError({ children }: { children: ReactNode }) {
  return <p className="ui-field__error" role="alert">{children}</p>;
}

export type CardVariant = 'page' | 'info' | 'stat' | 'clickable' | 'empty';

export function Card({ children, className, variant = 'page', ...props }: HTMLAttributes<HTMLElement> & { children: ReactNode; variant?: CardVariant }) {
  return <section className={join('ui-card', `ui-card--${variant}`, className)} {...props}>{children}</section>;
}

export function ClickableCard({ children, className, href, ...props }: HTMLAttributes<HTMLAnchorElement> & { children: ReactNode; href: string }) {
  return <a className={join('ui-card', 'ui-card--clickable', className)} href={href} {...props}>{children}</a>;
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={join('ui-panel', className)}>{children}</section>;
}

export function Section({ children, className, title }: { children: ReactNode; className?: string; title?: string }) {
  return <section className={join('ui-section', className)}>{title ? <h2 className="ui-section__title">{title}</h2> : null}{children}</section>;
}

export function ProductMediaFrame({ alt, className, label, mediaAvailable = false }: { alt: string; className?: string; label?: string; mediaAvailable?: boolean }) {
  return <div aria-label={alt} className={join('ui-product-media-frame', mediaAvailable && 'has-media', className)} role="img"><span className="ui-product-media-frame__shape" aria-hidden="true" />{label ? <span className="ui-product-media-frame__label">{label}</span> : null}</div>;
}

export function SummaryPanel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={join('ui-summary-panel', className)}>{children}</section>;
}

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export function Badge({ children, className, tone = 'neutral' }: { children: ReactNode; className?: string; tone?: BadgeTone }) {
  return <span className={join('ui-badge', `ui-badge--${tone}`, className)}>{children}</span>;
}

const statusTone: Record<'draft' | 'published' | 'archived' | 'active' | 'inactive' | 'success' | 'warning' | 'error' | 'info', BadgeTone> = {
  active: 'success', archived: 'neutral', draft: 'warning', error: 'danger', inactive: 'neutral', info: 'info', published: 'success', success: 'success', warning: 'warning',
};

const statusLabel: Record<keyof typeof statusTone, string> = {
  active: 'Активен', archived: 'Архив', draft: 'Черновик', error: 'Ошибка', inactive: 'Неактивен', info: 'Информация', published: 'Опубликован', success: 'Готово', warning: 'Внимание',
};

export function statusBadgePresentation(status: keyof typeof statusTone) {
  return { label: statusLabel[status], tone: statusTone[status] };
}

export function StatusBadge({ className, status }: { className?: string; status: keyof typeof statusTone }) {
  const presentation = statusBadgePresentation(status);
  return <Badge className={className} tone={presentation.tone}>{presentation.label}</Badge>;
}

export const Tag = Badge;
export const StatusPill = Badge;
export const VehicleBadge = Badge;
export const WarehouseBadge = Badge;
export const ProductionStatusBadge = Badge;
export const MaterialBadge = Badge;

export function PriceDisplay({ amount, label }: { amount: string; label?: string }) {
  return <div className="ui-price-display">{label ? <span>{label}</span> : null}<strong>{amount}</strong></div>;
}

export function DefinitionList({ items }: { items: Array<{ term: string; value: ReactNode }> }) {
  return <dl className="ui-definition-list">{items.map((item) => <div key={item.term}><dt>{item.term}</dt><dd>{item.value}</dd></div>)}</dl>;
}

export function StatCard({ label, value }: { label: string; value: string }) {
  return <Card className="ui-stat-card" variant="stat"><span>{label}</span><strong>{value}</strong></Card>;
}

export function PageHeader({ actions, breadcrumbs, description, eyebrow, title }: { actions?: ReactNode; breadcrumbs?: ReactNode; description?: ReactNode; eyebrow?: string; title: string }) {
  return <header className="ui-page-header"><div>{breadcrumbs ? <div className="ui-page-header__breadcrumbs">{breadcrumbs}</div> : null}{eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}<h2>{title}</h2>{description ? <p>{description}</p> : null}</div>{actions ? <div className="ui-page-header__actions">{actions}</div> : null}</header>;
}

export function Table({ children, className, ...props }: TableHTMLAttributes<HTMLTableElement> & { children: ReactNode }) {
  return <div className="ui-table-wrap"><table className={join('ui-table', className)} {...props}>{children}</table></div>;
}

export function TableToolbar({ children }: { children: ReactNode }) {
  return <div className="ui-table-toolbar">{children}</div>;
}

export function TableSkeleton({ columns = 4, rows = 4 }: { columns?: number; rows?: number }) {
  return <div aria-label="Загрузка таблицы" className="ui-table-skeleton" role="status" style={{ '--table-columns': columns } as CSSProperties}>{Array.from({ length: rows }, (_, row) => <div key={row}>{Array.from({ length: columns }, (_, column) => <Skeleton key={column} />)}</div>)}</div>;
}

export function Pagination({ currentPage, onNext, onPrevious, pageCount }: { currentPage: number; onNext?: () => void; onPrevious?: () => void; pageCount: number }) {
  return <nav aria-label="Пагинация" className="ui-pagination"><IconButton disabled={!onPrevious || currentPage <= 1} icon="previous" label="Предыдущая страница" onClick={onPrevious} type="button" /><span>Страница {currentPage} из {pageCount}</span><IconButton disabled={!onNext || currentPage >= pageCount} icon="next" label="Следующая страница" onClick={onNext} type="button" /></nav>;
}

export function EmptyState({ action, description, secondaryAction, title }: { action?: ReactNode; description?: string; secondaryAction?: ReactNode; title: string }) {
  return <div className="ui-empty-state"><div className="ui-empty-state__icon"><Icon name="info" /></div><h3>{title}</h3>{description ? <p>{description}</p> : null}{action || secondaryAction ? <div className="ui-empty-state__actions">{action}{secondaryAction}</div> : null}</div>;
}

export function Skeleton({ className }: ClassNameProps) {
  return <div aria-hidden="true" className={join('ui-skeleton', className)} />;
}

export function Alert({ children, tone = 'info', title }: { children: ReactNode; tone?: BadgeTone; title?: string }) {
  return <div className={`ui-alert ui-alert--${tone}`} role={tone === 'danger' ? 'alert' : 'status'}>{title ? <strong>{title}</strong> : null}<div>{children}</div></div>;
}

export const Message = Alert;

export function ValidationSummary({ errors }: { errors: string[] }) {
  return errors.length ? <Alert title="Проверьте настройки" tone="danger"><ul>{errors.map((error) => <li key={error}>{error}</li>)}</ul></Alert> : <Alert tone="success">Конфигурация корректна.</Alert>;
}

export function Tooltip({ children, description, placement = 'top', title }: { children: ReactNode; description?: string; placement?: 'top' | 'right' | 'bottom' | 'left'; title: string }) {
  return <span className={join('ui-tooltip', `ui-tooltip--${placement}`)}><span className="ui-tooltip__trigger">{children}</span><span className="ui-tooltip__content" role="tooltip"><strong>{title}</strong>{description ? <small>{description}</small> : null}</span></span>;
}

export function Tabs({ items }: { items: string[] }) {
  return <nav aria-label="Разделы" className="ui-tabs">{items.map((item, index) => <button aria-current={index === 0 ? 'page' : undefined} className="ui-tabs__item" key={item} type="button">{item}</button>)}</nav>;
}

export function Breadcrumbs({ items }: { items: Array<{ label: string; href?: string }> }) {
  return <nav aria-label="Хлебные крошки" className="ui-breadcrumbs">{items.map((item, index) => <span key={`${item.label}-${index}`}>{item.href ? <a href={item.href}>{item.label}</a> : item.label}{index < items.length - 1 ? <span aria-hidden="true">/</span> : null}</span>)}</nav>;
}

export function Dialog({ children, className, labelledBy, onDismiss }: { children: ReactNode; className?: string; labelledBy: string; onDismiss: () => void }) {
  return <div aria-labelledby={labelledBy} aria-modal="true" className="ui-dialog-backdrop" onMouseDown={(event) => { if (event.currentTarget === event.target) onDismiss(); }} role="dialog"><section className={`ui-dialog${className ? ` ${className}` : ''}`}>{children}</section></div>;
}

export function Timeline({ items }: { items: string[] }) {
  return <ol className="ui-timeline">{items.map((item) => <li key={item}><Icon name="info" size={14} />{item}</li>)}</ol>;
}

export function CommandIcon({ name }: { name: IconName }) {
  return <Icon name={name} />;
}

export function OperationIcon() {
  return <ClipboardList aria-hidden="true" className="ui-icon" size={18} strokeWidth={1.8} />;
}

export function ProductIcon() {
  return <Package aria-hidden="true" className="ui-icon" size={18} strokeWidth={1.8} />;
}
