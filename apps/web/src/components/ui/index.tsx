import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  ReactNode,
  TableHTMLAttributes,
} from 'react';

export { Dialog } from './dialog';
export {
  ConfirmLeaveDialog,
  Form,
  FormGrid,
  FormSection,
  FormSubmitButton,
  FormValidationSummary,
  StickyFormActions,
  ValidationSummary,
  useFormContext,
  type FormAction,
  type FormActionResult,
  type FormContextValue,
  type FormServerErrorMapper,
} from './form';
export {
  Checkbox,
  DatePicker,
  EmailInput,
  FilePicker,
  ImagePicker,
  Input,
  MoneyInput,
  MultiSelect,
  NumberInput,
  PhoneInput,
  RadioGroup,
  SearchSelect,
  Select,
  Switch,
  Textarea,
  UrlInput,
} from './form-controls';
export {
  FieldMessage,
  FormField,
  FormLabel,
  OptionalMark,
  RequiredMark,
} from './form-field';
export {
  mapServerErrors,
  type FormErrors,
  type FormFieldErrors,
  type FormValue,
  type FormValues,
} from './form-state';
export {
  NavigationGuardProvider,
  useFormNavigationGuard,
  useGuardedRouter,
} from './navigation-guard';
export type {
  NavigationIntent,
  NavigationOptions,
} from './navigation-guard-state';

type ClassNameProps = { className?: string };

function join(...names: Array<string | undefined | false>) {
  return names.filter(Boolean).join(' ');
}

export function IconInfo({ title = 'Подробнее' }: { title?: string }) {
  return <svg aria-hidden="true" className="ui-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" /><path d="M12 10.7v5.1M12 7.8h.01" /></svg>;
}

export function IconClose() {
  return <svg aria-hidden="true" className="ui-icon" viewBox="0 0 24 24"><path d="m7 7 10 10M17 7 7 17" /></svg>;
}

export function Button({
  className,
  size = 'md',
  variant = 'primary',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & ClassNameProps & { size?: 'sm' | 'md' | 'lg'; variant?: 'primary' | 'secondary' | 'quiet' | 'danger' }) {
  return <button className={join('ui-button', `ui-button--${variant}`, `ui-button--${size}`, className)} {...props} />;
}

export function IconButton({ label, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & ClassNameProps & { label: string }) {
  return <button aria-label={label} className={join('ui-icon-button', className)} {...props} />;
}

export function ButtonGroup({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={join('ui-button-group', className)}>{children}</div>;
}

export function SegmentedControl({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={join('ui-segmented-control', className)} role="group">{children}</div>;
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

export function Card({ children, className, ...props }: HTMLAttributes<HTMLElement> & { children: ReactNode }) {
  return <section className={join('ui-card', className)} {...props}>{children}</section>;
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={join('ui-panel', className)}>{children}</section>;
}

export function Section({ children, className, title }: { children: ReactNode; className?: string; title?: string }) {
  return <section className={join('ui-section', className)}>{title ? <h2 className="ui-section__title">{title}</h2> : null}{children}</section>;
}

export function ProductMediaFrame({
  alt,
  className,
  label,
  mediaAvailable = false,
}: { alt: string; className?: string; label?: string; mediaAvailable?: boolean }) {
  return <div aria-label={alt} className={join('ui-product-media-frame', mediaAvailable && 'has-media', className)} role="img">
    <span className="ui-product-media-frame__shape" aria-hidden="true" />
    {label ? <span className="ui-product-media-frame__label">{label}</span> : null}
  </div>;
}

export function SummaryPanel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={join('ui-summary-panel', className)}>{children}</section>;
}

export function Badge({ children, className, tone = 'neutral' }: { children: ReactNode; className?: string; tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger' }) {
  return <span className={join('ui-badge', `ui-badge--${tone}`, className)}>{children}</span>;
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
  return <Card className="ui-stat-card"><span>{label}</span><strong>{value}</strong></Card>;
}

export function Table({ children, className, ...props }: TableHTMLAttributes<HTMLTableElement> & { children: ReactNode }) {
  return <div className="ui-table-wrap"><table className={join('ui-table', className)} {...props}>{children}</table></div>;
}

export function EmptyState({ action, description, title }: { action?: ReactNode; description?: string; title: string }) {
  return <div className="ui-empty-state"><h3>{title}</h3>{description ? <p>{description}</p> : null}{action}</div>;
}

export function Skeleton({ className }: ClassNameProps) {
  return <div aria-hidden="true" className={join('ui-skeleton', className)} />;
}

export function Alert({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'success' | 'warning' | 'danger' }) {
  return <div className={`ui-alert ui-alert--${tone}`} role="alert">{children}</div>;
}

export function ConfigurationValidationSummary({ errors }: { errors: string[] }) {
  return errors.length ? <Alert tone="danger"><strong>Проверьте настройки</strong><ul>{errors.map((error) => <li key={error}>{error}</li>)}</ul></Alert> : <Alert tone="success">Конфигурация корректна.</Alert>;
}

export function Tabs({ items }: { items: string[] }) {
  return <nav aria-label="Разделы" className="ui-tabs">{items.map((item, index) => <button aria-current={index === 0 ? 'page' : undefined} className="ui-tabs__item" key={item} type="button">{item}</button>)}</nav>;
}

export function Breadcrumbs({ items }: { items: Array<{ label: string; href?: string }> }) {
  return <nav aria-label="Хлебные крошки" className="ui-breadcrumbs">{items.map((item, index) => <span key={`${item.label}-${index}`}>{item.href ? <a href={item.href}>{item.label}</a> : item.label}{index < items.length - 1 ? <span aria-hidden="true">/</span> : null}</span>)}</nav>;
}

export function Timeline({ items }: { items: string[] }) {
  return <ol className="ui-timeline">{items.map((item) => <li key={item}>{item}</li>)}</ol>;
}
