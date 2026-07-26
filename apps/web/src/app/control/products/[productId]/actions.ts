'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { updateProductWorkspaceContent } from '@okrylyaet/db/product-workspace';

const optionalText = z.string().trim().max(8_000).transform((value) => value || null);
const contentInput = z.object({ publicName: z.string().trim().min(2).max(240), shortDescription: optionalText, fullDescription: optionalText, seoTitle: optionalText, seoDescription: optionalText, compatibilityText: optionalText, faqContent: optionalText });

export async function saveProductContent(productId: string, formData: FormData) {
  const input = contentInput.parse({ publicName: formData.get('publicName'), shortDescription: formData.get('shortDescription'), fullDescription: formData.get('fullDescription'), seoTitle: formData.get('seoTitle'), seoDescription: formData.get('seoDescription'), compatibilityText: formData.get('compatibilityText'), faqContent: formData.get('faqContent') });
  await updateProductWorkspaceContent(productId, input);
  revalidatePath(`/control/products/${productId}`);
}
