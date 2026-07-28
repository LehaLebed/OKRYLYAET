import { z } from 'zod';

import { toolStatusValues, type ActiveToolStatus } from '../domain/tool';
import type { ToolWriteInput } from './tooling';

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
  productId: z.preprocess(
    (value) => (typeof value === 'string' ? value : ''),
    z.string().uuid('Выберите изделие.'),
  ),
  purchasePrice: z.preprocess(
    (value) => (value === '' || value === null ? null : value),
    z.coerce.number().min(0, 'Цена покупки не может быть отрицательной.').nullable(),
  ),
  purchasedAt: optionalDate,
  serviceInterval: optionalIntegerField('Интервал обслуживания', 1),
  status: z.enum(activeStatuses as [ActiveToolStatus, ...ActiveToolStatus[]]),
  storageLocation: optionalText(240),
  version: integerField('Версия', 1),
});

const queryValue = (value: unknown) => (Array.isArray(value) ? value[0] : value);

export const toolListQuerySchema = z.object({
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

export function toolInputFromFormData(
  formData: FormData,
):
  | { data: ToolWriteInput }
  | { fieldErrors: Record<string, string[]>; formError: string } {
  const parsed = toolFormSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(
      Object.entries(parsed.error.flatten().fieldErrors).filter(
        (entry): entry is [string, string[]] => Boolean(entry[1]?.length),
      ),
    );
    return {
      fieldErrors,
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
