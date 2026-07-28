'use client';

import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

import { useFormContext } from './form';

type ClassNameProps = { className?: string };

const join = (...names: Array<string | undefined | false>) => names.filter(Boolean).join(' ');

function errorState(
  errors: Record<string, string[]>,
  id?: string,
  name?: string,
) {
  const errorField = [id, name].find((field) => field && errors[field]?.length);
  const field = id || errorField || name;
  return field ? { field, invalid: Boolean(errorField) } : { invalid: false };
}

function describedBy(current: string | undefined, field: string | undefined, invalid: boolean) {
  const ids = new Set(
    [current, invalid && field ? `${field}-error` : undefined]
      .filter((value): value is string => Boolean(value))
      .flatMap((value) => value.split(/\s+/)),
  );
  return [...ids].join(' ') || undefined;
}

export function Input({
  className,
  disabled,
  readOnly,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & ClassNameProps) {
  const form = useFormContext();
  const state = errorState(form.errors, props.id, props.name);
  const invalid = Boolean(props['aria-invalid']) || state.invalid;
  return (
    <input
      {...props}
      aria-describedby={describedBy(props['aria-describedby'], state.field, invalid)}
      aria-invalid={invalid || undefined}
      className={join(
        'ui-input',
        invalid && 'is-invalid',
        (readOnly || form.readonly) && 'is-readonly',
        className,
      )}
      disabled={Boolean(disabled || form.disabled)}
      readOnly={Boolean(readOnly || form.readonly)}
    />
  );
}

export function Textarea({
  className,
  disabled,
  readOnly,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & ClassNameProps) {
  const form = useFormContext();
  const state = errorState(form.errors, props.id, props.name);
  const invalid = Boolean(props['aria-invalid']) || state.invalid;
  return (
    <textarea
      {...props}
      aria-describedby={describedBy(props['aria-describedby'], state.field, invalid)}
      aria-invalid={invalid || undefined}
      className={join(
        'ui-textarea',
        invalid && 'is-invalid',
        (readOnly || form.readonly) && 'is-readonly',
        className,
      )}
      disabled={Boolean(disabled || form.disabled)}
      readOnly={Boolean(readOnly || form.readonly)}
    />
  );
}

export function Select({
  children,
  className,
  disabled,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode } & ClassNameProps) {
  const form = useFormContext();
  const state = errorState(form.errors, props.id, props.name);
  const invalid = Boolean(props['aria-invalid']) || state.invalid;
  return (
    <select
      {...props}
      aria-describedby={describedBy(props['aria-describedby'], state.field, invalid)}
      aria-invalid={invalid || undefined}
      aria-readonly={form.readonly || undefined}
      className={join(
        'ui-select',
        invalid && 'is-invalid',
        form.readonly && 'is-readonly',
        className,
      )}
      disabled={Boolean(disabled || form.disabled || form.readonly)}
    >
      {children}
    </select>
  );
}

export function NumberInput(
  props: InputHTMLAttributes<HTMLInputElement> & ClassNameProps,
) {
  return (
    <Input
      inputMode="decimal"
      min={props.min ?? 0}
      step={props.step ?? 'any'}
      type="number"
      {...props}
    />
  );
}

export function MoneyInput({
  currency = '₽',
  ...props
}: InputHTMLAttributes<HTMLInputElement> & ClassNameProps & { currency?: string }) {
  return (
    <span className="ui-money-input">
      <Input
        aria-label={props['aria-label'] ?? 'Сумма'}
        inputMode="numeric"
        min={props.min ?? 0}
        step={props.step ?? 1}
        type="number"
        {...props}
      />
      <span aria-hidden="true">{currency}</span>
    </span>
  );
}

export function PhoneInput(
  props: InputHTMLAttributes<HTMLInputElement> & ClassNameProps,
) {
  return <Input autoComplete={props.autoComplete ?? 'tel'} inputMode="tel" type="tel" {...props} />;
}

export function EmailInput(
  props: InputHTMLAttributes<HTMLInputElement> & ClassNameProps,
) {
  return <Input autoComplete={props.autoComplete ?? 'email'} type="email" {...props} />;
}

export function UrlInput(
  props: InputHTMLAttributes<HTMLInputElement> & ClassNameProps,
) {
  return <Input autoComplete={props.autoComplete ?? 'url'} type="url" {...props} />;
}

export function DatePicker(
  props: InputHTMLAttributes<HTMLInputElement> & ClassNameProps,
) {
  return <Input type="date" {...props} />;
}

export function FilePicker({
  className,
  disabled,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & ClassNameProps) {
  const form = useFormContext();
  const state = errorState(form.errors, props.id, props.name);
  const invalid = Boolean(props['aria-invalid']) || state.invalid;
  return (
    <input
      {...props}
      aria-describedby={describedBy(props['aria-describedby'], state.field, invalid)}
      aria-invalid={invalid || undefined}
      className={join('ui-file-picker', invalid && 'is-invalid', className)}
      disabled={Boolean(disabled || form.disabled || form.readonly)}
      type="file"
    />
  );
}

export function ImagePicker(
  props: InputHTMLAttributes<HTMLInputElement> & ClassNameProps,
) {
  return <FilePicker accept={props.accept ?? 'image/*'} {...props} />;
}

export function MultiSelect({
  children,
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode } & ClassNameProps) {
  return (
    <Select
      className={join('ui-multiselect', className)}
      multiple
      size={props.size ?? 5}
      {...props}
    >
      {children}
    </Select>
  );
}

export function SearchSelect({
  className,
  listId,
  options,
  ...props
}: InputHTMLAttributes<HTMLInputElement> &
  ClassNameProps & {
    listId: string;
    options: Array<{ label: string; value: string }>;
  }) {
  return (
    <>
      <Input className={className} list={listId} role="combobox" type="search" {...props} />
      <datalist id={listId}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </datalist>
    </>
  );
}

export function Checkbox({
  label,
  className,
  disabled,
  ...props
}: InputHTMLAttributes<HTMLInputElement> &
  ClassNameProps & {
    label: ReactNode;
  }) {
  const form = useFormContext();
  const state = errorState(form.errors, props.id, props.name);
  const invalid = Boolean(props['aria-invalid']) || state.invalid;
  return (
    <label className={join('ui-check-control', className)}>
      <input
        {...props}
        aria-describedby={describedBy(props['aria-describedby'], state.field, invalid)}
        aria-invalid={invalid || undefined}
        disabled={Boolean(disabled || form.disabled || form.readonly)}
        type="checkbox"
      />
      <span aria-hidden="true" />
      {label}
    </label>
  );
}

export function Switch({
  label,
  className,
  disabled,
  ...props
}: InputHTMLAttributes<HTMLInputElement> &
  ClassNameProps & {
    label: ReactNode;
  }) {
  const form = useFormContext();
  const state = errorState(form.errors, props.id, props.name);
  const invalid = Boolean(props['aria-invalid']) || state.invalid;
  return (
    <label className={join('ui-switch', className)}>
      <input
        {...props}
        aria-describedby={describedBy(props['aria-describedby'], state.field, invalid)}
        aria-invalid={invalid || undefined}
        disabled={Boolean(disabled || form.disabled || form.readonly)}
        type="checkbox"
      />
      <span aria-hidden="true" />
      {label}
    </label>
  );
}

export function RadioGroup({
  defaultValue,
  label,
  name,
  options,
  value,
}: {
  defaultValue?: string;
  label?: string;
  name: string;
  options: Array<{
    description?: string;
    disabled?: boolean;
    label: string;
    value: string;
  }>;
  value?: string;
}) {
  const form = useFormContext();
  const invalid = Boolean(form.errors[name]?.length);
  const controlled = value !== undefined;
  return (
    <fieldset
      aria-describedby={invalid ? `${name}-error` : undefined}
      aria-invalid={invalid || undefined}
      className="ui-radio-group"
      disabled={form.disabled || form.readonly}
    >
      {label ? <legend>{label}</legend> : null}
      <div>
        {options.map((option) => (
          <label key={option.value}>
            <input
              {...(controlled
                ? { checked: value === option.value }
                : { defaultChecked: defaultValue === option.value })}
              disabled={option.disabled}
              name={name}
              type="radio"
              value={option.value}
            />
            <span>
              <strong>{option.label}</strong>
              {option.description ? <small>{option.description}</small> : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
