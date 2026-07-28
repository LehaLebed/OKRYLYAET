'use client';

import type { ReactNode } from 'react';

import { useFormContext } from './form';

const join = (...names: Array<string | undefined | false>) => names.filter(Boolean).join(' ');

export function RequiredMark() { return <span aria-label="Обязательное поле" className="ui-field__required">*</span>; }
export function OptionalMark() { return <span className="ui-field__optional">Необязательно</span>; }
export function FormLabel({ children, htmlFor, optional = false, required = false }: { children: ReactNode; htmlFor: string; optional?: boolean; required?: boolean }) { return <label className="ui-field__label" htmlFor={htmlFor}>{children}{required ? <RequiredMark /> : null}{optional ? <OptionalMark /> : null}</label>; }
export function FieldMessage({ children, tone = 'helper' }: { children: ReactNode; tone?: 'helper' | 'warning' | 'success' | 'error' }) { return <p className={`ui-field__message ui-field__message--${tone}`} role={tone === 'error' ? 'alert' : undefined}>{children}</p>; }

export function FormField({ children, className, description, error, id, label, optional = false, required = false, success, validationMessage, warning }: { children: ReactNode; className?: string; description?: ReactNode; error?: ReactNode; id: string; label: ReactNode; optional?: boolean; required?: boolean; success?: ReactNode; validationMessage?: string; warning?: ReactNode }) {
  const { validation } = useFormContext();
  const serverError = validation.errors.find((item) => item.field === id);
  const message = error ?? serverError?.message ?? warning ?? success;
  const messageTone = error || serverError ? 'error' : warning ? 'warning' : success ? 'success' : 'helper';
  const plainLabel = typeof label === 'string' ? label : 'это поле';
  return <div className={join('ui-field', (error || serverError) ? 'has-error' : undefined, warning ? 'has-warning' : undefined, success ? 'has-success' : undefined, className)} data-field-label={plainLabel} data-form-field data-validation-message={validationMessage}><FormLabel htmlFor={id} optional={optional} required={required}>{label}</FormLabel>{description ? <p className="ui-field__description">{description}</p> : null}{children}{message ? <FieldMessage tone={messageTone}>{message}</FieldMessage> : null}</div>;
}
