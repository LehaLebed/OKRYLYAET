'use client';

import type { FormHTMLAttributes, ReactNode } from 'react';
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';

export type FormServerError = { field?: string; message: string; summary?: string };
export type FormActionResult = void | { errors?: FormServerError[]; summary?: string } | FormServerError;
export type FormAction = (formData: FormData) => FormActionResult | Promise<FormActionResult>;

export type FormValidationState = { errors: FormServerError[]; summary?: string };

export function formValueSnapshot(values: Array<[string, string | string[] | boolean]>) {
  return JSON.stringify([...values].sort(([left], [right]) => left.localeCompare(right)));
}

export function isFormDirty(initial: string | null, current: string) {
  return initial !== null && initial !== current;
}

type FormContextValue = {
  disabled: boolean;
  dirty: boolean;
  loading: boolean;
  readonly: boolean;
  saving: boolean;
  validation: FormValidationState;
};

const FormContext = createContext<FormContextValue>({ disabled: false, dirty: false, loading: false, readonly: false, saving: false, validation: { errors: [] } });

export function useFormContext() {
  return useContext(FormContext);
}

function snapshot(form: HTMLFormElement) {
  const values: Array<[string, string | string[] | boolean]> = [];
  for (const element of Array.from(form.elements)) {
    if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement) || !element.name || element.disabled) continue;
    if (element instanceof HTMLInputElement) {
      if (element.type === 'file') { values.push([element.name, Array.from(element.files ?? []).map((file) => `${file.name}:${file.size}:${file.lastModified}`)]); continue; }
      if (element.type === 'checkbox' || element.type === 'radio') { values.push([element.name, element.checked]); continue; }
    }
    if (element instanceof HTMLSelectElement && element.multiple) { values.push([element.name, Array.from(element.selectedOptions).map((option) => option.value)]); continue; }
    values.push([element.name, element.value]);
  }
  return formValueSnapshot(values);
}

function messageForInvalid(element: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) {
  const wrapper = element.closest<HTMLElement>('[data-form-field]');
  const label = wrapper?.dataset.fieldLabel ?? element.getAttribute('aria-label') ?? 'это поле';
  if (wrapper?.dataset.validationMessage) return wrapper.dataset.validationMessage;
  if (element.validity.valueMissing) return `Заполните поле «${label}».`;
  if (element.validity.rangeUnderflow || element.validity.rangeOverflow) return `Проверьте допустимое значение поля «${label}».`;
  if (element.validity.typeMismatch) return `Введите корректное значение в поле «${label}».`;
  return `Проверьте поле «${label}».`;
}

export function normalizeServerValidation(result: FormActionResult): FormValidationState | null {
  if (!result || typeof result !== 'object') return null;
  if ('message' in result) return { errors: [result], summary: result.summary };
  return result.errors?.length || result.summary ? { errors: result.errors ?? [], summary: result.summary } : null;
}

export function ConfirmLeaveDialog({ description = 'Несохранённые изменения будут потеряны.', leaveLabel = 'Покинуть страницу', onLeave, onStay, open, title = 'Покинуть без сохранения?' }: { description?: string; leaveLabel?: string; onLeave: () => void; onStay: () => void; open: boolean; title?: string }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const dialog = dialogRef.current;
    const first = dialog?.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    first?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onStay(); }
      if (event.key !== 'Tab' || !dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'));
      if (!focusable.length) return;
      const firstElement = focusable[0];
      const lastElement = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === firstElement) { event.preventDefault(); lastElement.focus(); }
      if (!event.shiftKey && document.activeElement === lastElement) { event.preventDefault(); firstElement.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onStay, open]);

  if (!open) return null;
  return <div aria-labelledby={titleId} aria-modal="true" className="ui-confirm-leave-backdrop" role="dialog"><div className="ui-confirm-leave-dialog" ref={dialogRef}><p className="eyebrow">НЕСОХРАНЁННЫЕ ИЗМЕНЕНИЯ</p><h2 id={titleId}>{title}</h2><p>{description}</p><div><button className="ui-button ui-button--secondary" onClick={onStay} type="button">Остаться</button><button className="ui-button ui-button--danger" onClick={onLeave} type="button">{leaveLabel}</button></div></div></div>;
}

export function FormValidationSummary() {
  const { validation } = useFormContext();
  if (!validation.errors.length && !validation.summary) return null;
  return <section aria-labelledby="form-validation-title" className="ui-validation-summary" role="alert" tabIndex={-1}><strong id="form-validation-title">Проверьте форму</strong><p>{validation.summary ?? 'Исправьте отмеченные поля и повторите попытку.'}</p>{validation.errors.length ? <ul>{validation.errors.map((error, index) => <li key={`${error.field ?? 'form'}-${index}`}>{error.message}</li>)}</ul> : null}</section>;
}

type FormProps = Omit<FormHTMLAttributes<HTMLFormElement>, 'action'> & {
  action?: FormAction | string;
  children: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
  readonly?: boolean;
  serverErrors?: FormValidationState;
  warnOnDiscard?: boolean;
};

/** Canonical interactive form shell; server actions remain the final authority. */
export function Form({ action, children, className, disabled = false, loading = false, onChange, onDirtyChange, onInvalid, onReset, onSubmit, readonly = false, serverErrors, warnOnDiscard = true, ...props }: FormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const initialSnapshot = useRef<string | null>(null);
  const pendingHref = useRef<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [validation, setValidation] = useState<FormValidationState>(() => serverErrors ?? { errors: [] });
  const [leaveOpen, setLeaveOpen] = useState(false);
  const inactive = disabled || loading || saving;

  const context = useMemo<FormContextValue>(() => ({ disabled: inactive, dirty, loading, readonly, saving, validation }), [dirty, inactive, loading, readonly, saving, validation]);

  const capture = () => {
    if (!formRef.current) return;
    initialSnapshot.current = snapshot(formRef.current);
    setDirty(false);
    onDirtyChange?.(false);
  };

  const syncDirty = () => {
    if (!formRef.current || initialSnapshot.current === null) return;
    const next = isFormDirty(initialSnapshot.current, snapshot(formRef.current));
    setDirty((current) => {
      if (current !== next) onDirtyChange?.(next);
      return next;
    });
  };

  const focusFirstInvalid = (state: FormValidationState) => {
    window.requestAnimationFrame(() => {
      const firstField = state.errors.map((error) => Array.from(formRef.current?.elements ?? []).find((element) => element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement ? element.id === error.field || element.getAttribute('name') === error.field : false) as HTMLElement | undefined).find(Boolean);
      const summary = formRef.current?.querySelector<HTMLElement>('.ui-validation-summary');
      (firstField ?? summary)?.focus();
      (firstField ?? summary)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const collectNativeValidation = () => {
    const errors = Array.from(formRef.current?.elements ?? []).flatMap((element) => {
      if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement) || element.validity.valid) return [];
      return [{ field: element.id || element.name, message: messageForInvalid(element) }];
    });
    const next = { errors, summary: 'Исправьте отмеченные поля и повторите попытку.' };
    setValidation(next);
    focusFirstInvalid(next);
  };

  useEffect(() => { if (formRef.current) initialSnapshot.current = snapshot(formRef.current); }, []); // Snapshot is intentionally taken after browser default values are applied.
  useEffect(() => { if (serverErrors) focusFirstInvalid(serverErrors); }, [serverErrors]);
  useEffect(() => {
    if (!warnOnDiscard || !dirty) return undefined;
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    const interceptNavigation = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (!link || link.target === '_blank' || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      pendingHref.current = link.href;
      setLeaveOpen(true);
    };
    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('click', interceptNavigation, true);
    return () => { window.removeEventListener('beforeunload', beforeUnload); document.removeEventListener('click', interceptNavigation, true); };
  }, [dirty, warnOnDiscard]);

  async function submitAction(formData: FormData) {
    if (typeof action !== 'function' || saving) return;
    setSaving(true);
    setValidation({ errors: [] });
    try {
      const result = await action(formData);
      const next = normalizeServerValidation(result);
      if (next) { setValidation(next); focusFirstInvalid(next); return; }
      capture();
    } catch {
      const next = { errors: [], summary: 'Не удалось сохранить изменения. Проверьте соединение и повторите попытку.' };
      setValidation(next);
      focusFirstInvalid(next);
    } finally { setSaving(false); }
  }

  const formAction = typeof action === 'function' ? submitAction : action;
  return <FormContext.Provider value={context}><form {...props} action={formAction} aria-busy={saving || loading || undefined} className={`ui-form${className ? ` ${className}` : ''}`} data-dirty={dirty || undefined} data-loading={loading || undefined} data-readonly={readonly || undefined} onChange={(event) => { syncDirty(); setValidation({ errors: [] }); onChange?.(event); }} onInvalid={(event) => { event.preventDefault(); collectNativeValidation(); onInvalid?.(event); }} onReset={(event) => { window.setTimeout(capture); onReset?.(event); }} onSubmit={(event) => { onSubmit?.(event); }} ref={formRef}><FormValidationSummary />{children}</form><ConfirmLeaveDialog onLeave={() => { const href = pendingHref.current; setLeaveOpen(false); if (href) window.location.assign(href); }} onStay={() => setLeaveOpen(false)} open={leaveOpen} /></FormContext.Provider>;
}

export function FormSection({ children, className, collapsible = false, defaultOpen = true, description, title }: { children: ReactNode; className?: string; collapsible?: boolean; defaultOpen?: boolean; description?: ReactNode; title: string }) {
  if (collapsible) return <details className={`ui-form-section${className ? ` ${className}` : ''}`} open={defaultOpen}><summary><span>{title}</span>{description ? <small>{description}</small> : null}</summary><div className="ui-form-section__body">{children}</div></details>;
  return <section className={`ui-form-section${className ? ` ${className}` : ''}`}><header><h3>{title}</h3>{description ? <p>{description}</p> : null}</header><div className="ui-form-section__body">{children}</div></section>;
}

export function FormGrid({ children, columns = 1, className }: { children: ReactNode; columns?: 1 | 2; className?: string }) { return <div className={`ui-form-grid ui-form-grid--${columns}${className ? ` ${className}` : ''}`}>{children}</div>; }

export function FormSubmitButton({ children, className, variant = 'primary' }: { children: ReactNode; className?: string; variant?: 'primary' | 'secondary' | 'quiet' | 'danger' }) {
  const { disabled, readonly, saving } = useFormContext();
  return <button aria-busy={saving || undefined} className={`ui-button ui-button--${variant}${className ? ` ${className}` : ''}`} disabled={disabled || readonly} type="submit">{saving ? 'Сохранение…' : children}</button>;
}

export function StickyFormActions({ cancel, children, className, saveLabel = 'Сохранить', saveAndCloseLabel }: { cancel?: ReactNode; children?: ReactNode; className?: string; saveLabel?: string; saveAndCloseLabel?: string }) {
  const { dirty } = useFormContext();
  return <footer className={`ui-form-actions${className ? ` ${className}` : ''}`}><span aria-live="polite" className="ui-form-actions__state">{dirty ? 'Есть несохранённые изменения' : 'Изменения сохранены'}</span><div>{cancel}{children ?? <><FormSubmitButton variant="secondary">{saveLabel}</FormSubmitButton>{saveAndCloseLabel ? <FormSubmitButton>{saveAndCloseLabel}</FormSubmitButton> : null}</>}</div></footer>;
}
