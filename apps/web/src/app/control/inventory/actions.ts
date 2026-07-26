'use server';

import {
  changePhysicalInventoryStatus,
  movePhysicalInventoryItem,
  receiveProductionJob,
  releasePhysicalInventoryReservation,
  reservePhysicalInventoryItem,
} from '@okrylyaet/db/physical-inventory';
import { revalidatePath } from 'next/cache';

import { auth } from '../../../auth';

async function actor() {
  return (await auth())?.user?.email ?? 'development-user';
}

function revalidateInventory(itemId?: string, jobId?: string) {
  revalidatePath('/control/inventory');
  revalidatePath('/control/inventory/items');
  revalidatePath('/control/inventory/receiving');
  revalidatePath('/control/inventory/reservations');
  revalidatePath('/control/production');
  if (itemId) revalidatePath(`/control/inventory/items/${itemId}`);
  if (jobId) revalidatePath(`/control/production/jobs/${jobId}`);
}

export async function receiveProductionJobAction(formData: FormData) {
  const jobId = String(formData.get('jobId') ?? '');
  const warehouseId = String(formData.get('warehouseId') ?? '');
  const storageLocationId = String(formData.get('storageLocationId') ?? '') || undefined;
  if (!jobId || !warehouseId) throw new Error('Для приёмки выберите склад.');
  const item = await receiveProductionJob({ jobId, warehouseId, storageLocationId, actorSubject: await actor(), notes: String(formData.get('notes') ?? '') });
  revalidateInventory(item.id, jobId);
}

export async function reservePhysicalItemAction(formData: FormData) {
  const itemId = String(formData.get('itemId') ?? '');
  if (!itemId) throw new Error('Изделие не определено.');
  await reservePhysicalInventoryItem({ itemId, actorSubject: await actor(), contextNote: String(formData.get('contextNote') ?? '') });
  revalidateInventory(itemId);
}

export async function releasePhysicalItemAction(formData: FormData) {
  const itemId = String(formData.get('itemId') ?? '');
  if (!itemId) throw new Error('Изделие не определено.');
  await releasePhysicalInventoryReservation({ itemId, actorSubject: await actor(), reason: String(formData.get('reason') ?? '') });
  revalidateInventory(itemId);
}

export async function changePhysicalItemStatusAction(formData: FormData) {
  const itemId = String(formData.get('itemId') ?? '');
  const status = String(formData.get('status') ?? '');
  if (!itemId || !['quarantined', 'available', 'defective', 'written_off', 'picking'].includes(status)) throw new Error('Недопустимая команда склада.');
  await changePhysicalInventoryStatus({ itemId, status: status as 'quarantined' | 'available' | 'defective' | 'written_off' | 'picking', actorSubject: await actor(), reason: String(formData.get('reason') ?? '') });
  revalidateInventory(itemId);
}

export async function movePhysicalItemAction(formData: FormData) {
  const itemId = String(formData.get('itemId') ?? '');
  const warehouseId = String(formData.get('warehouseId') ?? '');
  if (!itemId || !warehouseId) throw new Error('Выберите склад для перемещения.');
  await movePhysicalInventoryItem({ itemId, warehouseId, storageLocationId: String(formData.get('storageLocationId') ?? '') || undefined, actorSubject: await actor(), reason: String(formData.get('reason') ?? '') });
  revalidateInventory(itemId);
}
