import { productionJobStatuses } from '@okrylyaet/domain/production';
import { z } from 'zod';

import type {
  ProductionJobListInput,
  ProductionJobWriteInput,
} from './production';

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

const productionJobFormSchema = z.object({
  internalNumber: requiredText('Внутренний номер', 80),
  notes: optionalText(8_000),
  productVariantId: z.string().uuid('Выберите изделие.'),
  quantity: z.preprocess(
    (value) => (value === '' || value === null ? undefined : value),
    z.coerce
      .number()
      .int('Количество должно быть целым числом.')
      .min(1, 'Количество должно быть больше нуля.')
      .max(2_147_483_647),
  ),
  toolId: z.string().uuid('Выберите активную матрицу.'),
});

const transitionSchema = z.object({
  nextStatus: z.enum(productionJobStatuses),
});

const queryValue = (value: unknown) => (Array.isArray(value) ? value[0] : value);

export const productionJobListQuerySchema = z.object({
  productId: z.preprocess(queryValue, z.string().uuid().optional().catch(undefined)),
  query: z.preprocess(
    queryValue,
    z.string().trim().max(120).optional().catch(undefined),
  ),
  sort: z.preprocess(
    queryValue,
    z.enum(['newest', 'oldest']).optional().catch('newest'),
  ),
  status: z.preprocess(
    queryValue,
    z.enum([...productionJobStatuses, 'all']).optional().catch('all'),
  ),
});

function fieldErrors(error: z.ZodError) {
  return Object.fromEntries(
    Object.entries(error.flatten().fieldErrors).filter(
      (entry): entry is [string, string[]] => Boolean(entry[1]?.length),
    ),
  );
}

export function productionJobInputFromFormData(
  formData: FormData,
):
  | { data: ProductionJobWriteInput }
  | { fieldErrors: Record<string, string[]>; formError: string } {
  const parsed = productionJobFormSchema.safeParse(
    Object.fromEntries(formData.entries()),
  );
  if (!parsed.success) {
    return {
      fieldErrors: fieldErrors(parsed.error),
      formError: 'Проверьте обязательные поля производственного задания.',
    };
  }
  return { data: parsed.data };
}

export function productionTransitionFromFormData(formData: FormData) {
  const parsed = transitionSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return null;
  return parsed.data.nextStatus;
}

export function productionListInput(
  input: Record<string, string | string[] | undefined>,
): ProductionJobListInput {
  return productionJobListQuerySchema.parse(input);
}
