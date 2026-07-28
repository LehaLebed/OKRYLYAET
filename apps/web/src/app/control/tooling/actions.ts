'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { toolInputFromFormData, toolingRegistry } from '../../../modules/tooling';

const toolIdSchema = z.string().uuid();

function isUniqueViolation(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === '23505'
  );
}

export async function createToolAction(formData: FormData) {
  const parsed = toolInputFromFormData(formData);
  if (!('data' in parsed)) return parsed;

  try {
    const created = await toolingRegistry.create(parsed.data);
    revalidatePath('/control/tooling');
    redirect(`/control/tooling/${created.id}`);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        fieldErrors: {
          internalNumber: ['Матрица с таким внутренним номером уже существует.'],
        },
      };
    }
    throw error;
  }
}

export async function updateToolAction(toolId: string, formData: FormData) {
  const id = toolIdSchema.safeParse(toolId);
  if (!id.success) {
    return { fieldErrors: {}, formError: 'Матрица не найдена.' };
  }

  const parsed = toolInputFromFormData(formData);
  if (!('data' in parsed)) return parsed;

  try {
    const updated = await toolingRegistry.update(id.data, parsed.data);
    if (!updated) {
      return {
        fieldErrors: {},
        formError: 'Архивную матрицу нельзя редактировать. Сначала восстановите её.',
      };
    }
    revalidatePath('/control/tooling');
    revalidatePath(`/control/tooling/${id.data}`);
    return { success: true };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        fieldErrors: {
          internalNumber: ['Матрица с таким внутренним номером уже существует.'],
        },
      };
    }
    throw error;
  }
}

export async function archiveToolAction(toolId: string, _formData: FormData) {
  const id = toolIdSchema.parse(toolId);
  await toolingRegistry.archive(id);
  revalidatePath('/control/tooling');
  revalidatePath(`/control/tooling/${id}`);
  redirect('/control/tooling');
}

export async function restoreToolAction(toolId: string, _formData: FormData) {
  const id = toolIdSchema.parse(toolId);
  await toolingRegistry.restore(id);
  revalidatePath('/control/tooling');
  revalidatePath(`/control/tooling/${id}`);
  redirect(`/control/tooling/${id}`);
}
