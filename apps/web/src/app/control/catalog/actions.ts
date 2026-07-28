'use server';

import { mkdir, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import {
  attachLibraryOptionToGroup, createConfigurationGroup, createProductFromBuilder, createVehicleFromBuilder,
  registerProductMedia, saveWarehousePrice, setProductPublication, setScenarioStatus,
} from '@okrylyaet/db/catalog-management';

function optionalNumber(value: FormDataEntryValue | null) {
  const text = typeof value === 'string' ? value.trim() : '';
  return text ? Number(text) : null;
}

export async function createVehicleAction(formData: FormData) {
  const body = await createVehicleFromBuilder({
    manufacturerName: formData.get('manufacturerName'), manufacturerSlug: formData.get('manufacturerSlug'),
    modelName: formData.get('modelName'), modelSlug: formData.get('modelSlug'),
    bodyCode: formData.get('bodyCode'), bodySlug: formData.get('bodySlug'),
    productionYearFrom: optionalNumber(formData.get('productionYearFrom')),
    productionYearTo: optionalNumber(formData.get('productionYearTo')),
    description: typeof formData.get('description') === 'string' && formData.get('description') !== '' ? formData.get('description') : null,
  });
  revalidatePath('/control/vehicles');
  redirect(`/control/vehicles/${body.id}`);
}

export async function createProductAction(formData: FormData) {
  const product = await createProductFromBuilder({
    categoryId: formData.get('categoryId'), vehicleBodyId: formData.get('vehicleBodyId'), internalName: formData.get('internalName'),
    publicName: formData.get('publicName'), slug: formData.get('slug'), sku: formData.get('sku'), side: formData.get('side'),
    shortDescription: typeof formData.get('shortDescription') === 'string' && formData.get('shortDescription') !== '' ? formData.get('shortDescription') : null,
    fullDescription: typeof formData.get('fullDescription') === 'string' && formData.get('fullDescription') !== '' ? formData.get('fullDescription') : null,
    defaultLeadTimeMinDays: optionalNumber(formData.get('defaultLeadTimeMinDays')),
    defaultLeadTimeMaxDays: optionalNumber(formData.get('defaultLeadTimeMaxDays')),
    warehouseId: formData.get('warehouseId'), basePriceMinor: Math.round(Number(formData.get('basePriceRub')) * 100),
  });
  revalidatePath('/control/catalog');
  revalidatePath('/control/products');
  redirect(`/control/products/${product.id}`);
}

export async function addScenarioAction(productId: string, formData: FormData) {
  await createConfigurationGroup(productId, {
    code: String(formData.get('code')).trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_'),
    internalName: String(formData.get('internalName')).trim(), customerTitle: String(formData.get('customerTitle')).trim(),
    presentationType: String(formData.get('presentationType')), required: formData.get('required') === 'on', displayScope: String(formData.get('displayScope')),
  });
  revalidatePath(`/control/products/${productId}`);
  revalidatePath(`/control/products/${productId}/configuration`);
}

export async function attachLibraryOptionAction(productId: string, formData: FormData) {
  await attachLibraryOptionToGroup({ productId, groupId: String(formData.get('groupId')), optionId: String(formData.get('optionId')) });
  revalidatePath(`/control/products/${productId}`);
  revalidatePath(`/control/products/${productId}/configuration`);
}

export async function setScenarioStatusAction(productId: string, status: 'draft' | 'published') {
  await setScenarioStatus(productId, status);
  revalidatePath(`/control/products/${productId}`);
  revalidatePath(`/control/products/${productId}/configuration`);
}

export async function setProductPublicationAction(productId: string, status: 'draft' | 'internal_review' | 'published' | 'archived') {
  await setProductPublication(productId, status);
  revalidatePath('/control/catalog');
  revalidatePath('/control/products');
  revalidatePath(`/control/products/${productId}`);
}

export async function savePriceAction(formData: FormData) {
  await saveWarehousePrice({ warehouseId: String(formData.get('warehouseId')), sellableItemId: String(formData.get('sellableItemId')), amountMinor: Math.round(Number(formData.get('amountRub')) * 100), actor: 'control-catalog-builder' });
  revalidatePath('/control/prices');
  revalidatePath('/control/products');
}

/** Local development storage adapter. Production replaces this write with the approved S3 adapter. */
export async function uploadProductMediaAction(productId: string, formData: FormData) {
  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) throw new Error('Выберите файл для загрузки.');
  if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) throw new Error('Поддерживаются только изображения и видео.');
  if (file.size > 15 * 1024 * 1024) throw new Error('Файл больше 15 МБ.');
  const extension = extname(file.name) || (file.type.startsWith('image/') ? '.jpg' : '.mp4');
  const objectKey = `development/catalog/${randomUUID()}${extension}`;
  const directory = join(process.cwd(), 'public', 'uploads', 'catalog');
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, objectKey.split('/').at(-1)!), Buffer.from(await file.arrayBuffer()));
  await registerProductMedia(productId, { objectKey, fileName: file.name, contentType: file.type, byteSize: file.size, mediaRole: String(formData.get('mediaRole')), altText: String(formData.get('altText')) });
  revalidatePath('/control/media');
  revalidatePath(`/control/products/${productId}`);
}
