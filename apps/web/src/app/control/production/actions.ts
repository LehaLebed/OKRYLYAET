'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import {
  productionJobInputFromFormData,
  productionRegistry,
  productionTransitionFromFormData,
} from '../../../modules/production';

const productionJobIdSchema = z.string().uuid();

function postgresConstraint(error: unknown) {
  if (typeof error !== 'object' || error === null) return null;
  return {
    code: 'code' in error ? error.code : null,
    constraint: 'constraint' in error ? error.constraint : null,
  };
}

export async function createProductionJobAction(formData: FormData) {
  const parsed = productionJobInputFromFormData(formData);
  if (!('data' in parsed)) return parsed;

  try {
    const created = await productionRegistry.create(parsed.data);
    revalidatePath('/control/production');
    redirect(`/control/production/${created.id}`);
  } catch (error) {
    const databaseError = postgresConstraint(error);
    if (databaseError?.code === '23505') {
      return {
        fieldErrors: {
          internalNumber: ['Задание с таким внутренним номером уже существует.'],
        },
      };
    }
    if (
      (error instanceof Error && error.message === 'Production tool is unavailable.') ||
      databaseError?.constraint === 'production_job_tool_eligible'
    ) {
      return {
        fieldErrors: {
          toolId: ['Матрица больше недоступна для производственного задания.'],
        },
        formError: 'Обновите страницу и выберите активную исправную матрицу.',
      };
    }
    throw error;
  }
}

export async function transitionProductionJobAction(
  productionJobId: string,
  formData: FormData,
) {
  const id = productionJobIdSchema.safeParse(productionJobId);
  const nextStatus = productionTransitionFromFormData(formData);
  if (!id.success || !nextStatus) {
    return { fieldErrors: {}, formError: 'Не удалось определить новый статус.' };
  }

  try {
    const updated = await productionRegistry.transition(id.data, nextStatus);
    if (!updated) {
      return { fieldErrors: {}, formError: 'Производственное задание не найдено.' };
    }
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === 'Production status transition is not allowed.'
    ) {
      return {
        fieldErrors: {},
        formError: 'Статус задания уже изменился. Обновите страницу.',
      };
    }
    throw error;
  }

  revalidatePath('/control/production');
  revalidatePath(`/control/production/${id.data}`);
  redirect(`/control/production/${id.data}`);
}
