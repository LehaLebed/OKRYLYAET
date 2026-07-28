'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { archiveCatalogProduct, createCatalogProduct, duplicateCatalogProduct, publishCatalogProduct, restoreCatalogProduct, unpublishCatalogProduct } from '@okrylyaet/db/catalog-lifecycle';
import { updateProductWorkspaceContent } from '@okrylyaet/db/product-workspace';

const optionalText = z.string().trim().max(8_000).transform((value) => value || null);
const contentInput = z.object({ publicName: z.string().trim().min(2).max(240), shortDescription: optionalText, fullDescription: optionalText, seoTitle: optionalText, seoDescription: optionalText, compatibilityText: optionalText, faqContent: optionalText });

export async function saveProductContent(productId: string, formData: FormData) {
  const input = contentInput.parse({ publicName: formData.get('publicName'), shortDescription: formData.get('shortDescription'), fullDescription: formData.get('fullDescription'), seoTitle: formData.get('seoTitle'), seoDescription: formData.get('seoDescription'), compatibilityText: formData.get('compatibilityText'), faqContent: formData.get('faqContent') });
  await updateProductWorkspaceContent(productId, input);
  revalidatePath(`/control/products/${productId}`);
}

const createInput = z.object({
  categoryId: z.string().uuid(), vehicleBodyId: z.string().uuid(), warehouseId: z.string().uuid(),
  publicName: z.string().trim().min(3).max(240), slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  sku: z.string().trim().min(3).max(80), side: z.enum(['left', 'right', 'none']),
  shortDescription: z.string().trim().min(10).max(800), seoTitle: z.string().trim().min(10).max(240), seoDescription: z.string().trim().min(10).max(500),
  heroObjectKey: z.string().trim().min(3).max(500), priceRub: z.coerce.number().positive().max(10_000_000),
});

export async function createProduct(formData: FormData) {
  const value = createInput.parse(Object.fromEntries(formData));
  const productId = await createCatalogProduct({ ...value, priceMinor: Math.round(value.priceRub * 100) });
  redirect(`/control/products/${productId}`);
}

export async function publishProduct(productId: string) {
  const result = await publishCatalogProduct(productId);
  revalidatePath('/control/products');
  revalidatePath(`/control/products/${productId}`);
  revalidatePath('/');
  if (!result.published) redirect(`/control/products/${productId}?publication=blocked`);
}

export async function unpublishProduct(productId: string) {
  await unpublishCatalogProduct(productId); revalidatePath('/control/products'); revalidatePath(`/control/products/${productId}`); revalidatePath('/');
}

export async function archiveProduct(productId: string) {
  await archiveCatalogProduct(productId); revalidatePath('/control/products'); revalidatePath('/'); redirect('/control/products');
}

export async function restoreProduct(productId: string) {
  await restoreCatalogProduct(productId); revalidatePath('/control/products'); revalidatePath(`/control/products/${productId}`);
}

export async function duplicateProduct(productId: string) {
  const copyId = await duplicateCatalogProduct(productId); revalidatePath('/control/products'); redirect(`/control/products/${copyId}`);
}
