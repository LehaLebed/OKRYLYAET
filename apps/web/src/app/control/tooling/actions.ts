'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { auth } from '../../../auth';
import {
  toolInputFromFormData,
  toolingRegistry,
  toolMaintenanceInputFromFormData,
  toolShotIncrementInputFromFormData,
} from '../../../modules/tooling';

const toolIdSchema = z.string().uuid();
const lifecycleIdempotencySchema = z.string().uuid();

function isUniqueViolation(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === '23505'
  );
}

async function authenticatedSubject() {
  const session = await auth();
  return session?.user?.email ?? session?.user?.name ?? null;
}

function todayInVladivostok() {
  return new Intl.DateTimeFormat('en-CA', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Asia/Vladivostok',
    year: 'numeric',
  }).format(new Date());
}

export async function createToolAction(formData: FormData) {
  const parsed = toolInputFromFormData(formData);
  if (!('data' in parsed)) return parsed;
  const subject = await authenticatedSubject();
  const idempotencyKey = lifecycleIdempotencySchema.safeParse(
    formData.get('lifecycleIdempotencyKey'),
  );
  if (!subject || !idempotencyKey.success) {
    return { fieldErrors: {}, formError: 'Не удалось определить пользователя или запрос.' };
  }

  try {
    const created = await toolingRegistry.create(parsed.data, {
      idempotencyKey: idempotencyKey.data,
      occurredOn: todayInVladivostok(),
      recordedBySubject: subject,
    });
    revalidatePath('/control/tooling');
    redirect(`/control/tooling/${created.id}`);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === 'One or more product variants are unavailable.'
    ) {
      return {
        fieldErrors: { variantIds: ['Одно из выбранных изделий больше недоступно.'] },
        formError: 'Обновите список связанных изделий.',
      };
    }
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
    if (
      error instanceof Error &&
      error.message === 'Active product compatibility cannot be removed.'
    ) {
      return {
        fieldErrors: {
          variantIds: ['Сначала замените активную матрицу для этого изделия.'],
        },
        formError: 'Активную связь нельзя удалить напрямую.',
      };
    }
    if (
      error instanceof Error &&
      error.message === 'One or more product variants are unavailable.'
    ) {
      return {
        fieldErrors: { variantIds: ['Одно из выбранных изделий больше недоступно.'] },
        formError: 'Обновите список связанных изделий.',
      };
    }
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

export async function archiveToolAction(
  toolId: string,
  idempotencyKey: string,
  _formData: FormData,
) {
  const id = toolIdSchema.parse(toolId);
  const requestId = lifecycleIdempotencySchema.parse(idempotencyKey);
  const subject = await authenticatedSubject();
  if (!subject) return;
  await toolingRegistry.archive(id, {
    idempotencyKey: requestId,
    occurredOn: todayInVladivostok(),
    recordedBySubject: subject,
  });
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

export async function addToolMaintenanceAction(toolId: string, formData: FormData) {
  const id = toolIdSchema.safeParse(toolId);
  const subject = await authenticatedSubject();
  if (!id.success || !subject) {
    return { fieldErrors: {}, formError: 'Не удалось определить матрицу или пользователя.' };
  }

  const parsed = toolMaintenanceInputFromFormData(formData, subject);
  if (!('data' in parsed)) return parsed;

  let event;
  try {
    event = await toolingRegistry.addMaintenance(id.data, parsed.data);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === 'Maintenance shot count cannot exceed current counter.'
    ) {
      return {
        fieldErrors: {
          shotCountAtEvent: ['Значение не может превышать текущий счётчик.'],
        },
        formError: 'Проверьте количество съёмов на дату обслуживания.',
      };
    }
    throw error;
  }
  if (!event) {
    return {
      fieldErrors: {},
      formError: 'Архивную или отсутствующую матрицу нельзя изменить.',
    };
  }

  revalidatePath('/control/tooling');
  revalidatePath(`/control/tooling/${id.data}`);
  redirect(`/control/tooling/${id.data}`);
}

export async function incrementToolShotsAction(toolId: string, formData: FormData) {
  const id = toolIdSchema.safeParse(toolId);
  const subject = await authenticatedSubject();
  if (!id.success || !subject) {
    return { fieldErrors: {}, formError: 'Не удалось определить матрицу или пользователя.' };
  }

  const parsed = toolShotIncrementInputFromFormData(
    formData,
    todayInVladivostok(),
    subject,
  );
  if (!('data' in parsed)) return parsed;

  try {
    const event = await toolingRegistry.incrementShots(id.data, parsed.data);
    if (!event) {
      return {
        fieldErrors: {},
        formError: 'Архивную или отсутствующую матрицу нельзя изменить.',
      };
    }
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === 'Shot counter exceeds the supported integer range.'
    ) {
      return {
        fieldErrors: { quantity: ['Счётчик слишком велик для сохранения.'] },
        formError: 'Проверьте количество съёмов.',
      };
    }
    throw error;
  }

  revalidatePath('/control/tooling');
  revalidatePath(`/control/tooling/${id.data}`);
  redirect(`/control/tooling/${id.data}`);
}
