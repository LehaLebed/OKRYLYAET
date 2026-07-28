export type FormValue = string | string[];
export type FormValues = Record<string, FormValue>;
export type FormFieldErrors = Record<string, string[]>;

export type FormErrors = {
  fieldErrors: FormFieldErrors;
  formError?: string;
};

export type FormSnapshotState = {
  initialValues: FormValues;
  values: FormValues;
};

type ErrorItem = {
  field?: string;
  message?: string;
  path?: string | Array<string | number>;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const messages = (value: unknown) => {
  if (typeof value === 'string') return value ? [value] : [];
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string' && item.length > 0);
};

export function normalizeFormValues(values: FormValues): FormValues {
  return Object.fromEntries(
    Object.entries(values)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([name, value]) => [
        name,
        Array.isArray(value) ? value.map(String) : String(value),
      ]),
  );
}

export function formValueSnapshot(values: FormValues) {
  return JSON.stringify(normalizeFormValues(values));
}

export function createFormSnapshotState(initialValues: FormValues): FormSnapshotState {
  const normalized = normalizeFormValues(initialValues);
  return { initialValues: normalized, values: normalized };
}

export function updateFormSnapshotValues(
  state: FormSnapshotState,
  values: FormValues,
): FormSnapshotState {
  return { ...state, values: normalizeFormValues(values) };
}

export function resetFormSnapshot(state: FormSnapshotState): FormSnapshotState {
  return { ...state, values: state.initialValues };
}

export function commitFormSnapshot(state: FormSnapshotState): FormSnapshotState {
  return { initialValues: state.values, values: state.values };
}

export function isFormDirty(state: FormSnapshotState) {
  return formValueSnapshot(state.initialValues) !== formValueSnapshot(state.values);
}

export function hasFormErrors(errors: FormErrors | null | undefined) {
  return Boolean(
    errors?.formError ||
      Object.values(errors?.fieldErrors ?? {}).some((fieldMessages) => fieldMessages.length),
  );
}

function appendFieldError(target: FormFieldErrors, field: string, message: string) {
  if (!field || !message) return;
  target[field] = [...(target[field] ?? []), message];
}

function normalizeErrorItems(value: unknown, fieldErrors: FormFieldErrors) {
  if (!Array.isArray(value)) return [] as string[];
  const formMessages: string[] = [];

  for (const item of value) {
    if (!isRecord(item)) continue;
    const error = item as ErrorItem;
    if (typeof error.message !== 'string' || !error.message) continue;
    const path = Array.isArray(error.path) ? error.path.join('.') : error.path;
    const field = error.field ?? path;
    if (field) appendFieldError(fieldErrors, field, error.message);
    else formMessages.push(error.message);
  }

  return formMessages;
}

/**
 * Maps endpoint-independent error payloads into field and form errors.
 * Supported shapes cover shared form results, Zod-style issues and common API
 * fieldErrors objects without importing an endpoint or validation library.
 */
export function mapServerErrors(payload: unknown): FormErrors | null {
  if (!payload) return null;

  if (payload instanceof Error) {
    return {
      fieldErrors: {},
      formError: payload.message || 'Не удалось сохранить изменения.',
    };
  }

  if (!isRecord(payload)) return null;
  if (payload.ok === true || payload.success === true) return null;

  const fieldErrors: FormFieldErrors = {};
  const rawFieldErrors = payload.fieldErrors;

  if (isRecord(rawFieldErrors)) {
    for (const [field, value] of Object.entries(rawFieldErrors)) {
      for (const message of messages(value)) appendFieldError(fieldErrors, field, message);
    }
  }

  const itemMessages = [
    ...normalizeErrorItems(payload.errors, fieldErrors),
    ...normalizeErrorItems(payload.issues, fieldErrors),
  ];

  const explicitFormError =
    typeof payload.formError === 'string'
      ? payload.formError
      : typeof payload.summary === 'string'
        ? payload.summary
        : typeof payload.error === 'string'
          ? payload.error
          : undefined;
  const formError = explicitFormError ?? itemMessages[0];
  const result = { fieldErrors, formError };

  return hasFormErrors(result) ? result : null;
}

export function mergeFieldErrors(...sources: FormFieldErrors[]) {
  const merged: FormFieldErrors = {};
  for (const source of sources) {
    for (const [field, fieldMessages] of Object.entries(source)) {
      if (fieldMessages.length) merged[field] = [...(merged[field] ?? []), ...fieldMessages];
    }
  }
  return merged;
}

export function firstErrorField(errors: FormFieldErrors, availableFields: string[]) {
  const fields = new Set(availableFields);
  return Object.keys(errors).find((field) => fields.has(field));
}

export function shouldConfirmFormLeave({
  dirty,
  modifiedClick = false,
  target,
  warnOnDiscard,
}: {
  dirty: boolean;
  modifiedClick?: boolean;
  target?: string | null;
  warnOnDiscard: boolean;
}) {
  return dirty && warnOnDiscard && !modifiedClick && target !== '_blank';
}
