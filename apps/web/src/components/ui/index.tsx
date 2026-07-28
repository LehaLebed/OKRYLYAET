import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TableHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

export { Form, FormGrid, FormSection, StickyFormActions } from './form';

type ClassNameProps = { className?: string };

function join(...names: Array<string | undefined | false | null>) {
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

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement> & ClassNameProps) {
  return <input className={join('ui-input', props['aria-invalid'] && 'is-invalid', props.readOnly && 'is-readonly', className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & ClassNameProps) {
  return <textarea className={join('ui-textarea', props['aria-invalid'] && 'is-invalid', props.readOnly && 'is-readonly', className)} {...props} />;
}

export function Select({ children, className, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode } & ClassNameProps) {
  return <select className={join('ui-select', props['aria-invalid'] && 'is-invalid', className)} {...props}>{children}</select>;
}

export function NumberInput(props: InputHTMLAttributes<HTMLInputElement> & ClassNameProps) {
  return <Input inputMode="decimal" min={props.min ?? 0} step={props.step ?? 'any'} type="number" {...props} />;
}

export function MoneyInput({ currency = '₽', ...props }: InputHTMLAttributes<HTMLInputElement> & ClassNameProps & { currency?: string }) {
  return <span className="ui-money-input"><Input aria-label={props['aria-label'] ?? 'Сумма'} inputMode="numeric" min={props.min ?? 0} step={props.step ?? 1} type="number" {...props} /><span aria-hidden="true">{currency}</span></span>;
}

export function PhoneInput(props: InputHTMLAttributes<HTMLInputElement> & ClassNameProps) {
  return <Input autoComplete={props.autoComplete ?? 'tel'} inputMode="tel" type="tel" {...props} />;
}

export function EmailInput(props: InputHTMLAttributes<HTMLInputElement> & ClassNameProps) {
  return <Input autoComplete={props.autoComplete ?? 'email'} type="email" {...props} />;
}

export function UrlInput(props: InputHTMLAttributes<HTMLInputElement> & ClassNameProps) {
  return <Input autoComplete={props.autoComplete ?? 'url'} type="url" {...props} />;
}

export function DatePicker(props: InputHTMLAttributes<HTMLInputElement> & ClassNameProps) {
  return <Input type="date" {...props} />;
}

export function FilePicker({ className, ...props }: InputHTMLAttributes<HTMLInputElement> & ClassNameProps) {
  return <input className={join('ui-file-picker', className)} type="file" {...props} />;
}

export function ImagePicker(props: InputHTMLAttributes<HTMLInputElement> & ClassNameProps) {
  return <FilePicker accept={props.accept ?? 'image/*'} {...props} />;
}

/** Native multi-select is the accessible foundation until an async data source is needed. */
export function MultiSelect({ children, className, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode } & ClassNameProps) {
  return <Select className={join('ui-multiselect', className)} multiple size={props.size ?? 5} {...props}>{children}</Select>;
}

/** Datalist-backed search is deliberately lightweight and can later gain async results. */
export function SearchSelect({ className, listId, options, ...props }: InputHTMLAttributes<HTMLInputElement> & ClassNameProps & { listId: string; options: Array<{ label: string; value: string }> }) {
  return <><Input className={className} list={listId} role="combobox" type="search" {...props} /><datalist id={listId}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</datalist></>;
}

export function Checkbox({ label, className, ...props }: InputHTMLAttributes<HTMLInputElement> & ClassNameProps & { label: ReactNode }) {
  return <label className={join('ui-check-control', className)}><input type="checkbox" {...props} /><span aria-hidden="true" />{label}</label>;
}

export function Switch({ label, className, ...props }: InputHTMLAttributes<HTMLInputElement> & ClassNameProps & { label: ReactNode }) {
  return <label className={join('ui-switch', className)}><input type="checkbox" {...props} /><span aria-hidden="true" />{label}</label>;
}

export function RadioGroup({ defaultValue, label, name, options, value }: { defaultValue?: string; label?: string; name: string; options: Array<{ description?: string; disabled?: boolean; label: string; value: string }>; value?: string }) {
  const controlled = value !== undefined;
  return <fieldset className="ui-radio-group"><legend>{label}</legend><div>{options.map((option) => <label key={option.value}><input {...(controlled ? { checked: value === option.value } : { defaultChecked: defaultValue === option.value })} disabled={option.disabled} name={name} type="radio" value={option.value} /><span><strong>{option.label}</strong>{option.description ? <small>{option.description}</small> : null}</span></label>)}</div></fieldset>;
}

export function Field({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  return <label className={join('ui-field', className)}><span className="ui-field__label">{label}</span>{children}</label>;
}

export function RequiredMark() { return <span aria-label="Обязательное поле" className="ui-field__required">*</span>; }

export function OptionalMark() { return <span className="ui-field__optional">Необязательно</span>; }

export function FormLabel({ children, htmlFor, optional = false, required = false }: { children: ReactNode; htmlFor: string; optional?: boolean; required?: boolean }) {
  return <label className="ui-field__label" htmlFor={htmlFor}>{children}{required ? <RequiredMark /> : null}{optional ? <OptionalMark /> : null}</label>;
}

export function FieldDescription({ children }: { children: ReactNode }) {
  return <p className="ui-field__description">{children}</p>;
}

export function FieldError({ children }: { children: ReactNode }) {
  return <p className="ui-field__error" role="alert">{children}</p>;
}

export function FieldMessage({ children, tone = 'helper' }: { children: ReactNode; tone?: 'helper' | 'warning' | 'success' | 'error' }) {
  return <p className={`ui-field__message ui-field__message--${tone}`} role={tone === 'error' ? 'alert' : undefined}>{children}</p>;
}

export function FormField({ children, className, description, error, id, label, optional = false, required = false, success, warning }: { children: ReactNode; className?: string; description?: ReactNode; error?: ReactNode; id: string; label: ReactNode; optional?: boolean; required?: boolean; success?: ReactNode; warning?: ReactNode }) {
  const message = error ?? warning ?? success;
  const messageTone = error ? 'error' : warning ? 'warning' : success ? 'success' : 'helper';
  return <div className={join('ui-field', error ? 'has-error' : undefined, warning ? 'has-warning' : undefined, success ? 'has-success' : undefined, className)}><FormLabel htmlFor={id} optional={optional} required={required}>{label}</FormLabel>{description ? <FieldDescription>{description}</FieldDescription> : null}{children}{message ? <FieldMessage tone={messageTone}>{message}</FieldMessage> : null}</div>;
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

export function ValidationSummary({ errors }: { errors: string[] }) {
  return errors.length ? <Alert tone="danger"><strong>Проверьте настройки</strong><ul>{errors.map((error) => <li key={error}>{error}</li>)}</ul></Alert> : <Alert tone="success">Конфигурация корректна.</Alert>;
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
  return <ol className="ui-timeline">{items.map((item) => <li key={item}>{item}</li>)}</ol>;
}
