'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { updateProductWorkspaceContent } from '@okrylyaet/db/product-workspace';

import { auth } from '../../../../auth';
import {
  toolActivationInputFromFormData,
  toolingRegistry,
} from '../../../../modules/tooling';

const optionalText = z.string().trim().max(8_000).transform((value) => value || null);
const contentInput = z.object({ publicName: z.string().trim().min(2).max(240), shortDescription: optionalText, fullDescription: optionalText, seoTitle: optionalText, seoDescription: optionalText, compatibilityText: optionalText, faqContent: optionalText });
const productIdSchema = z.string().uuid();

function todayInVladivostok() {
  return new Intl.DateTimeFormat('en-CA', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Asia/Vladivostok',
    year: 'numeric',
  }).format(new Date());
}

export async function saveProductContent(productId: string, formData: FormData) {
  const input = contentInput.parse({ publicName: formData.get('publicName'), shortDescription: formData.get('shortDescription'), fullDescription: formData.get('fullDescription'), seoTitle: formData.get('seoTitle'), seoDescription: formData.get('seoDescription'), compatibilityText: formData.get('compatibilityText'), faqContent: formData.get('faqContent') });
  await updateProductWorkspaceContent(productId, input);
  revalidatePath(`/control/products/${productId}`);
}

export async function activateProductToolAction(productId: string, formData: FormData) {
  const id = productIdSchema.safeParse(productId);
  const session = await auth();
  const subject = session?.user?.email ?? session?.user?.name ?? null;
  if (!id.success || !subject) {
    return { fieldErrors: {}, formError: 'Не удалось определить изделие или пользователя.' };
  }

  const parsed = toolActivationInputFromFormData(formData, id.data, {
    occurredOn: todayInVladivostok(),
    recordedBySubject: subject,
  });
  if (!('data' in parsed)) return parsed;

  try {
    const activated = await toolingRegistry.activate(parsed.data);
    revalidatePath('/control/tooling');
    revalidatePath(`/control/tooling/${activated.id}`);
    revalidatePath(`/control/products/${id.data}`);
    return { success: true };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === 'Archived tool cannot be activated.'
    ) {
      return {
        fieldErrors: { replacementToolId: ['Архивную матрицу нельзя активировать.'] },
        formError: 'Выберите доступную матрицу.',
      };
    }
    if (
      error instanceof Error &&
      error.message === 'Tool in repair cannot be activated.'
    ) {
      return {
        fieldErrors: { replacementToolId: ['Матрицу в ремонте нельзя активировать.'] },
        formError: 'Выберите доступную матрицу.',
      };
    }
    if (
      error instanceof Error &&
      (
        error.message === 'Product variant is unavailable.' ||
        error.message === 'Replacement tool is not linked to the product variant.'
      )
    ) {
      return {
        fieldErrors: { replacementToolId: ['Связь изделия и матрицы изменилась.'] },
        formError: 'Обновите страницу и выберите матрицу снова.',
      };
    }
    throw error;
  }
}
