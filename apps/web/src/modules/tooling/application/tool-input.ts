import { z } from 'zod';

import {
  toolMaintenanceTypeValues,
  toolStatusValues,
  type ActiveToolStatus,
} from '../domain/tool';
import type {
  ToolActivationInput,
  ToolLifecycleAudit,
  ToolMaintenanceInput,
  ToolShotIncrementInput,
  ToolWriteInput,
} from './tooling';

const activeStatuses = toolStatusValues.filter(
  (status): status is ActiveToolStatus => status !== 'archived',
);

const requiredText = (label: string, max: number) =>
  z
    .preprocess((value) => (typeof value === 'string' ? value : ''), z.string())
    .transform((value) => value.trim())
    .pipe(z.string().min(1, `${label}: заполните поле.`).max(max));

const optionalText = (max: number) =>
  z
    .preprocess((value) => (typeof value === 'string' ? value : ''), z.string())
    .transform((value) => value.trim())
    .pipe(z.string().max(max))
    .transform((value) => value || null);

const integerField = (label: string, minimum: number) =>
  z.preprocess(
    (value) => (value === '' || value === null ? undefined : value),
    z.coerce.number().int(`${label}: используйте целое число.`).min(minimum),
  );

const optionalIntegerField = (label: string, minimum: number) =>
  z.preprocess(
    (value) => (value === '' || value === null ? null : value),
    z.coerce.number().int(`${label}: используйте целое число.`).min(minimum).nullable(),
  );

const optionalDate = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() ? value : null),
  z.string().date('Используйте дату в формате ГГГГ-ММ-ДД.').nullable(),
);

export const toolFormSchema = z.object({
  currentShots: integerField('Текущие съёмы', 0),
  internalNumber: requiredText('Внутренний номер', 80),
  manufacturedAt: optionalDate,
  manufacturer: optionalText(240),
  maxShots: integerField('Максимальный ресурс', 1),
  name: requiredText('Название', 240),
  nextServiceAtShots: optionalIntegerField('Следующее ТО', 0),
  notes: optionalText(8_000),
  purchasePrice: z.preprocess(
    (value) => (value === '' || value === null ? null : value),
    z.coerce.number().min(0, 'Цена покупки не может быть отрицательной.').nullable(),
  ),
  purchasedAt: optionalDate,
  serviceInterval: optionalIntegerField('Интервал обслуживания', 1),
  status: z.enum(activeStatuses as [ActiveToolStatus, ...ActiveToolStatus[]]),
  storageLocation: optionalText(240),
  variantIds: z.array(z.string().uuid('Выберите существующее изделие.')).max(50),
  version: integerField('Версия', 1),
});

const queryValue = (value: unknown) => (Array.isArray(value) ? value[0] : value);

export const toolListQuerySchema = z.object({
  attention: z.preprocess(
    queryValue,
    z.enum(['all', 'service_due', 'repair', 'low_resource']).optional().catch('all'),
  ),
  productId: z.preprocess(
    queryValue,
    z.string().uuid().optional().catch(undefined),
  ),
  query: z.preprocess(
    queryValue,
    z.string().trim().max(120).optional().catch(undefined),
  ),
  status: z.preprocess(
    queryValue,
    z.enum([...toolStatusValues, 'all']).optional().catch('all'),
  ),
});

const maintenanceFormSchema = z.object({
  comment: optionalText(8_000),
  idempotencyKey: z.string().uuid(),
  occurredOn: z.string().date('Выберите дату обслуживания.'),
  performedBy: requiredText('Исполнитель', 240),
  shotCountAtEvent: integerField('Количество съёмов', 0),
  type: z.enum(toolMaintenanceTypeValues),
});

const shotIncrementFormSchema = z.object({
  idempotencyKey: z.string().uuid(),
  quantity: z.preprocess(
    (value) => (value === '' || value === null ? undefined : value),
    z.coerce
      .number()
      .int('Количество съёмов должно быть целым числом.')
      .min(1, 'Добавьте хотя бы один съём.')
      .max(2_147_483_647),
  ),
});

const activationFormSchema = z.object({
  idempotencyKey: z.string().uuid(),
  productVariantId: z.string().uuid(),
  replacementToolId: z.string().uuid('Выберите матрицу.'),
});

function fieldErrors(error: z.ZodError) {
  return Object.fromEntries(
    Object.entries(error.flatten().fieldErrors).filter(
      (entry): entry is [string, string[]] => Boolean(entry[1]?.length),
    ),
  );
}

export function toolInputFromFormData(
  formData: FormData,
):
  | { data: ToolWriteInput }
  | { fieldErrors: Record<string, string[]>; formError: string } {
  const parsed = toolFormSchema.safeParse({
    ...Object.fromEntries(formData.entries()),
    variantIds: formData.getAll('variantIds'),
  });
  if (!parsed.success) {
    return {
      fieldErrors: fieldErrors(parsed.error),
      formError: 'Проверьте обязательные поля и числовые значения.',
    };
  }

  const { purchasePrice, ...input } = parsed.data;
  return {
    data: {
      ...input,
      purchasePriceMinor:
        purchasePrice === null ? null : Math.round(purchasePrice * 100),
    },
  };
}

export function toolActivationInputFromFormData(
  formData: FormData,
  productId: string,
  audit: Omit<ToolLifecycleAudit, 'idempotencyKey'>,
):
  | { data: ToolActivationInput }
  | { fieldErrors: Record<string, string[]>; formError: string } {
  const parsed = activationFormSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return {
      fieldErrors: fieldErrors(parsed.error),
      formError: 'Выберите матрицу для активации.',
    };
  }
  return { data: { ...parsed.data, ...audit, productId } };
}

export function toolMaintenanceInputFromFormData(
  formData: FormData,
  recordedBySubject: string,
):
  | { data: ToolMaintenanceInput }
  | { fieldErrors: Record<string, string[]>; formError: string } {
  const parsed = maintenanceFormSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return {
      fieldErrors: fieldErrors(parsed.error),
      formError: 'Проверьте данные обслуживания.',
    };
  }
  return { data: { ...parsed.data, recordedBySubject } };
}

export function toolShotIncrementInputFromFormData(
  formData: FormData,
  occurredOn: string,
  recordedBySubject: string,
):
  | { data: ToolShotIncrementInput }
  | { fieldErrors: Record<string, string[]>; formError: string } {
  const parsed = shotIncrementFormSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return {
      fieldErrors: fieldErrors(parsed.error),
      formError: 'Проверьте количество съёмов.',
    };
  }
  return { data: { ...parsed.data, occurredOn, recordedBySubject } };
}
