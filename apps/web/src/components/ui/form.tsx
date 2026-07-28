'use client';

import type {
  FormHTMLAttributes,
  InvalidEvent,
  ReactNode,
  SubmitEvent as ReactSubmitEvent,
} from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';

import { Dialog } from './dialog';
import {
  commitFormSnapshot,
  createFormSnapshotState,
  firstErrorField,
  hasFormErrors,
  isFormDirty,
  mapServerErrors,
  mergeFieldErrors,
  normalizeFormValues,
  resetFormSnapshot,
  shouldConfirmFormLeave,
  updateFormSnapshotValues,
  type FormErrors,
  type FormFieldErrors,
  type FormSnapshotState,
  type FormValue,
  type FormValues,
} from './form-state';

export type FormActionResult = unknown;
export type FormAction = (formData: FormData) => FormActionResult | Promise<FormActionResult>;
export type FormServerErrorMapper = (payload: unknown) => FormErrors | null;

type SubmitControl = HTMLButtonElement | HTMLInputElement;

export type FormContextValue = {
  disabled: boolean;
  dirty: boolean;
  errors: FormFieldErrors;
  focusField: (field: string) => void;
  formError?: string;
  initialValues: FormValues;
  loading: boolean;
  readonly: boolean;
  reset: () => void;
  serverErrors: FormFieldErrors;
  submit: (submitter?: SubmitControl | null) => void;
  submitting: boolean;
  validationErrors: FormFieldErrors;
  values: FormValues;
};

const noop = () => undefined;
const emptyValues: FormValues = {};
const emptyErrors: FormFieldErrors = {};

const FormContext = createContext<FormContextValue>({
  disabled: false,
  dirty: false,
  errors: emptyErrors,
  focusField: noop,
  initialValues: emptyValues,
  loading: false,
  readonly: false,
  reset: noop,
  serverErrors: emptyErrors,
  submit: noop,
  submitting: false,
  validationErrors: emptyErrors,
  values: emptyValues,
});

export function useFormContext() {
  return useContext(FormContext);
}

const isFormControl = (
  element: Element,
): element is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement =>
  element instanceof HTMLInputElement ||
  element instanceof HTMLSelectElement ||
  element instanceof HTMLTextAreaElement;

const serializedFormValue = (value: FormDataEntryValue) => {
  if (typeof value === 'string') return value;
  return `${value.name}:${value.size}:${value.lastModified}`;
};

export function readFormValues(form: HTMLFormElement): FormValues {
  const values: Record<string, FormValue> = {};
  for (const [name, entry] of new FormData(form).entries()) {
    const value = serializedFormValue(entry);
    const current = values[name];
    if (current === undefined) values[name] = value;
    else values[name] = Array.isArray(current) ? [...current, value] : [current, value];
  }
  return normalizeFormValues(values);
}

function restoreFormValues(form: HTMLFormElement, values: FormValues) {
  for (const element of Array.from(form.elements)) {
    if (!isFormControl(element) || !element.name || element.disabled) continue;
    const value = values[element.name];
    const candidates = Array.isArray(value) ? value : value === undefined ? [] : [value];

    if (element instanceof HTMLInputElement) {
      if (element.type === 'file') {
        element.value = '';
        continue;
      }
      if (element.type === 'checkbox' || element.type === 'radio') {
        element.checked = candidates.includes(element.value);
        continue;
      }
    }

    if (element instanceof HTMLSelectElement && element.multiple) {
      for (const option of Array.from(element.options)) {
        option.selected = candidates.includes(option.value);
      }
      continue;
    }

    element.value = candidates[0] ?? '';
  }
}

function clearFileInputs(form: HTMLFormElement) {
  for (const element of Array.from(form.elements)) {
    if (element instanceof HTMLInputElement && element.type === 'file') {
      element.value = '';
    }
  }
}

function availableFieldNames(form: HTMLFormElement) {
  return Array.from(form.elements).flatMap((element) => {
    if (!isFormControl(element)) return [];
    return [element.id, element.name].filter(Boolean);
  });
}

function controlForField(form: HTMLFormElement, field: string) {
  return Array.from(form.elements).find(
    (element): element is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement =>
      isFormControl(element) && (element.id === field || element.name === field),
  );
}

function messageForInvalid(
  element: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
) {
  const wrapper = element.closest<HTMLElement>('[data-form-field]');
  const label = wrapper?.dataset.fieldLabel ?? element.getAttribute('aria-label') ?? 'это поле';
  if (wrapper?.dataset.validationMessage) return wrapper.dataset.validationMessage;
  if (element.validity.valueMissing) return `Заполните поле «${label}».`;
  if (element.validity.rangeUnderflow || element.validity.rangeOverflow) {
    return `Проверьте допустимое значение поля «${label}».`;
  }
  if (element.validity.typeMismatch) return `Введите корректное значение в поле «${label}».`;
  return `Проверьте поле «${label}».`;
}

function isNextNavigation(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'digest' in error &&
    typeof error.digest === 'string' &&
    (error.digest.startsWith('NEXT_REDIRECT') || error.digest.startsWith('NEXT_NOT_FOUND'))
  );
}

type FormProps = Omit<FormHTMLAttributes<HTMLFormElement>, 'action'> & {
  action?: FormAction | string;
  children: ReactNode;
  disabled?: boolean;
  initialValues?: FormValues;
  loading?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
  onSuccess?: (result: FormActionResult) => void;
  readonly?: boolean;
  serverErrorMapper?: FormServerErrorMapper;
  serverErrors?: FormErrors;
  validate?: (values: FormValues) => FormFieldErrors;
  validationErrors?: FormFieldErrors;
  warnOnDiscard?: boolean;
};

/** Canonical interactive form shell. Business validation remains at its boundary. */
export function Form({
  action,
  children,
  className,
  disabled = false,
  initialValues,
  loading = false,
  onChange,
  onDirtyChange,
  onInvalid,
  onReset,
  onSubmit,
  onSuccess,
  readonly = false,
  serverErrorMapper = mapServerErrors,
  serverErrors: initialServerErrors,
  validate,
  validationErrors: initialValidationErrors = emptyErrors,
  warnOnDiscard = true,
  ...props
}: FormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const pendingHrefRef = useRef<string | null>(null);
  const dirtyRef = useRef(false);
  const [snapshot, setSnapshot] = useState<FormSnapshotState>(() =>
    createFormSnapshotState(initialValues ?? emptyValues),
  );
  const [snapshotReady, setSnapshotReady] = useState(Boolean(initialValues));
  const [validationErrors, setValidationErrors] = useState(initialValidationErrors);
  const [serverErrors, setServerErrors] = useState<FormErrors>(
    initialServerErrors ?? { fieldErrors: {} },
  );
  const [submitting, setSubmitting] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const inactive = disabled || loading || submitting;
  const dirty = snapshotReady && isFormDirty(snapshot);
  const errors = useMemo(
    () => mergeFieldErrors(validationErrors, serverErrors.fieldErrors),
    [serverErrors.fieldErrors, validationErrors],
  );

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const values = readFormValues(form);
    setSnapshot(
      initialValues
        ? {
            initialValues: normalizeFormValues(initialValues),
            values,
          }
        : createFormSnapshotState(values),
    );
    setSnapshotReady(true);
  }, [initialValues]);

  useEffect(() => {
    if (dirtyRef.current === dirty) return;
    dirtyRef.current = dirty;
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  const focusField = useCallback((field: string) => {
    const control = formRef.current ? controlForField(formRef.current, field) : undefined;
    control?.focus();
    control?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);

  const focusFirstError = useCallback(
    (nextErrors: FormFieldErrors) => {
      const form = formRef.current;
      if (!form) return;
      const field = firstErrorField(nextErrors, availableFieldNames(form));
      window.requestAnimationFrame(() => {
        if (field) focusField(field);
        else {
          const summary = form.querySelector<HTMLElement>('[data-validation-summary]');
          summary?.focus();
          summary?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    },
    [focusField],
  );

  useEffect(() => {
    if (!initialServerErrors || !hasFormErrors(initialServerErrors)) return;
    focusFirstError(initialServerErrors.fieldErrors);
  }, [focusFirstError, initialServerErrors]);

  const syncValues = useCallback(() => {
    const form = formRef.current;
    if (!form) return;
    setSnapshot((current) => updateFormSnapshotValues(current, readFormValues(form)));
  }, []);

  const reset = useCallback(() => {
    const form = formRef.current;
    if (!form) return;
    restoreFormValues(form, snapshot.initialValues);
    setSnapshot((current) => resetFormSnapshot(current));
    setValidationErrors({});
    setServerErrors({ fieldErrors: {} });
  }, [snapshot.initialValues]);

  const submit = useCallback((submitter?: SubmitControl | null) => {
    formRef.current?.requestSubmit(submitter ?? undefined);
  }, []);

  useEffect(() => {
    if (!warnOnDiscard || !dirty) return undefined;

    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    const interceptNavigation = (event: MouseEvent) => {
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>('a[href]')
          : null;
      if (
        !link ||
        event.defaultPrevented ||
        !shouldConfirmFormLeave({
          dirty,
          modifiedClick: event.metaKey || event.ctrlKey || event.shiftKey || event.altKey,
          target: link.target,
          warnOnDiscard,
        })
      ) {
        return;
      }
      event.preventDefault();
      pendingHrefRef.current = link.href;
      setLeaveOpen(true);
    };

    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('click', interceptNavigation, true);
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      document.removeEventListener('click', interceptNavigation, true);
    };
  }, [dirty, warnOnDiscard]);

  function collectNativeValidation(event: InvalidEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = formRef.current;
    if (!form) return;
    const nextErrors: FormFieldErrors = {};
    for (const element of Array.from(form.elements)) {
      if (!isFormControl(element) || element.validity.valid) continue;
      const field = element.id || element.name;
      if (field && !nextErrors[field]) nextErrors[field] = [messageForInvalid(element)];
    }
    setValidationErrors(nextErrors);
    setServerErrors({ fieldErrors: {} });
    focusFirstError(nextErrors);
    onInvalid?.(event);
  }

  async function handleSubmit(event: ReactSubmitEvent<HTMLFormElement>) {
    onSubmit?.(event);
    if (event.defaultPrevented || typeof action !== 'function' || submitting) return;
    event.preventDefault();

    const form = formRef.current;
    if (!form) return;
    const values = readFormValues(form);
    const clientErrors = validate?.(values) ?? {};
    if (Object.keys(clientErrors).length) {
      setValidationErrors(clientErrors);
      setServerErrors({ fieldErrors: {} });
      focusFirstError(clientErrors);
      return;
    }

    setSubmitting(true);
    setValidationErrors({});
    setServerErrors({ fieldErrors: {} });

    try {
      const formData = new FormData(form);
      const submitter = (event.nativeEvent as SubmitEvent).submitter;
      if (
        (submitter instanceof HTMLButtonElement || submitter instanceof HTMLInputElement) &&
        submitter.name
      ) {
        formData.set(submitter.name, submitter.value);
      }
      const result = await action(formData);
      const mapped = serverErrorMapper(result);
      if (mapped && hasFormErrors(mapped)) {
        setServerErrors(mapped);
        focusFirstError(mapped.fieldErrors);
        return;
      }

      clearFileInputs(form);
      const currentValues = readFormValues(form);
      setSnapshot((current) =>
        commitFormSnapshot(updateFormSnapshotValues(current, currentValues)),
      );
      onSuccess?.(result);
    } catch (error) {
      if (isNextNavigation(error)) throw error;
      const mapped = serverErrorMapper(error) ?? {
        fieldErrors: {},
        formError: 'Не удалось сохранить изменения. Повторите попытку.',
      };
      setServerErrors(mapped);
      focusFirstError(mapped.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  }

  const context = useMemo<FormContextValue>(
    () => ({
      disabled: inactive,
      dirty,
      errors,
      focusField,
      formError: serverErrors.formError,
      initialValues: snapshot.initialValues,
      loading,
      readonly,
      reset,
      serverErrors: serverErrors.fieldErrors,
      submit,
      submitting,
      validationErrors,
      values: snapshot.values,
    }),
    [
      dirty,
      errors,
      focusField,
      inactive,
      loading,
      readonly,
      reset,
      serverErrors.fieldErrors,
      serverErrors.formError,
      snapshot.initialValues,
      snapshot.values,
      submit,
      submitting,
      validationErrors,
    ],
  );

  return (
    <FormContext.Provider value={context}>
      <form
        {...props}
        action={typeof action === 'string' ? action : undefined}
        aria-busy={submitting || loading || undefined}
        className={`ui-form${className ? ` ${className}` : ''}`}
        data-dirty={dirty || undefined}
        data-loading={loading || undefined}
        data-readonly={readonly || undefined}
        onChange={(event) => {
          syncValues();
          setValidationErrors({});
          setServerErrors({ fieldErrors: {} });
          onChange?.(event);
        }}
        onInvalid={collectNativeValidation}
        onReset={(event) => {
          event.preventDefault();
          reset();
          onReset?.(event);
        }}
        onSubmit={handleSubmit}
        ref={formRef}
      >
        <ValidationSummary />
        {children}
      </form>
      <ConfirmLeaveDialog
        onLeave={() => {
          const href = pendingHrefRef.current;
          pendingHrefRef.current = null;
          setLeaveOpen(false);
          if (href) window.location.assign(href);
        }}
        onStay={() => {
          pendingHrefRef.current = null;
          setLeaveOpen(false);
        }}
        open={leaveOpen}
      />
    </FormContext.Provider>
  );
}

export function ConfirmLeaveDialog({
  description = 'Несохранённые изменения будут потеряны.',
  leaveLabel = 'Покинуть страницу',
  onLeave,
  onStay,
  open,
  title = 'Покинуть без сохранения?',
}: {
  description?: string;
  leaveLabel?: string;
  onLeave: () => void;
  onStay: () => void;
  open: boolean;
  title?: string;
}) {
  const titleId = useId();
  const descriptionId = useId();
  if (!open) return null;

  return (
    <Dialog
      className="ui-confirm-leave-dialog"
      describedBy={descriptionId}
      labelledBy={titleId}
      onDismiss={onStay}
    >
      <p className="eyebrow">НЕСОХРАНЁННЫЕ ИЗМЕНЕНИЯ</p>
      <h2 id={titleId}>{title}</h2>
      <p id={descriptionId}>{description}</p>
      <div>
        <button
          className="ui-button ui-button--secondary"
          data-dialog-initial-focus
          onClick={onStay}
          type="button"
        >
          Остаться
        </button>
        <button className="ui-button ui-button--danger" onClick={onLeave} type="button">
          {leaveLabel}
        </button>
      </div>
    </Dialog>
  );
}

export function ValidationSummary() {
  const { errors, focusField, formError } = useFormContext();
  const entries = Object.entries(errors).flatMap(([field, fieldMessages]) =>
    fieldMessages.map((message) => ({ field, message })),
  );
  const titleId = useId();
  if (!entries.length && !formError) return null;

  return (
    <section
      aria-labelledby={titleId}
      className="ui-validation-summary"
      data-validation-summary
      role="alert"
      tabIndex={-1}
    >
      <strong id={titleId}>Проверьте форму</strong>
      {formError ? <p>{formError}</p> : <p>Исправьте отмеченные поля и повторите попытку.</p>}
      {entries.length ? (
        <ul>
          {entries.map(({ field, message }, index) => (
            <li key={`${field}-${index}`}>
              <button onClick={() => focusField(field)} type="button">
                {message}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

/** @deprecated Use ValidationSummary. */
export const FormValidationSummary = ValidationSummary;

export function FormSection({
  children,
  className,
  collapsible = false,
  defaultOpen = true,
  description,
  title,
}: {
  children: ReactNode;
  className?: string;
  collapsible?: boolean;
  defaultOpen?: boolean;
  description?: ReactNode;
  title: string;
}) {
  if (collapsible) {
    return (
      <details
        className={`ui-form-section${className ? ` ${className}` : ''}`}
        open={defaultOpen}
      >
        <summary>
          <span>{title}</span>
          {description ? <small>{description}</small> : null}
        </summary>
        <div className="ui-form-section__body">{children}</div>
      </details>
    );
  }
  return (
    <section className={`ui-form-section${className ? ` ${className}` : ''}`}>
      <header>
        <h3>{title}</h3>
        {description ? <p>{description}</p> : null}
      </header>
      <div className="ui-form-section__body">{children}</div>
    </section>
  );
}

export function FormGrid({
  children,
  columns = 1,
  className,
}: {
  children: ReactNode;
  columns?: 1 | 2;
  className?: string;
}) {
  return (
    <div className={`ui-form-grid ui-form-grid--${columns}${className ? ` ${className}` : ''}`}>
      {children}
    </div>
  );
}

export function FormSubmitButton({
  children,
  className,
  variant = 'primary',
}: {
  children: ReactNode;
  className?: string;
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
}) {
  const { disabled, readonly, submitting } = useFormContext();
  return (
    <button
      aria-busy={submitting || undefined}
      className={`ui-button ui-button--${variant}${className ? ` ${className}` : ''}`}
      disabled={disabled || readonly}
      type="submit"
    >
      {submitting ? 'Сохранение…' : children}
    </button>
  );
}

export function StickyFormActions({
  cancel,
  children,
  className,
  resetLabel = 'Сбросить',
  saveLabel = 'Сохранить',
}: {
  cancel?: ReactNode;
  children?: ReactNode;
  className?: string;
  resetLabel?: string;
  saveLabel?: string;
}) {
  const { dirty, reset, submit, submitting } = useFormContext();
  const submitRef = useRef<HTMLButtonElement>(null);

  return (
    <footer className={`ui-form-actions${className ? ` ${className}` : ''}`}>
      <span aria-live="polite" className="ui-form-actions__state">
        {dirty ? 'Есть несохранённые изменения' : 'Изменения сохранены'}
      </span>
      <div>
        {cancel}
        {children ?? (
          <>
            <button
              className="ui-button ui-button--secondary"
              disabled={!dirty || submitting}
              onClick={reset}
              type="button"
            >
              {resetLabel}
            </button>
            <button
              className="ui-button ui-button--primary"
              disabled={!dirty || submitting}
              onClick={() => submit(submitRef.current)}
              ref={submitRef}
              type="button"
            >
              {submitting ? 'Сохранение…' : saveLabel}
            </button>
          </>
        )}
      </div>
    </footer>
  );
}
