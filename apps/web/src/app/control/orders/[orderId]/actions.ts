'use server';

import { createProductionForOrderItem, reserveOrderItem } from '@okrylyaet/db/order-workspace';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

function value(formData: FormData, key: string) {
  const item = formData.get(key);
  if (typeof item !== 'string' || !item) throw new Error('Недостаточно данных для команды.');
  return item;
}

export async function reserveOrderItemAction(formData: FormData) {
  const orderId = value(formData, 'orderId');
  await reserveOrderItem({ orderId, itemId: value(formData, 'itemId') });
  revalidatePath(`/control/orders/${orderId}`);
  revalidatePath('/control/orders');
}

export async function createProductionForOrderItemAction(formData: FormData) {
  const orderId = value(formData, 'orderId');
  const result = await createProductionForOrderItem({ orderId, itemId: value(formData, 'itemId') });
  revalidatePath(`/control/orders/${orderId}`);
  revalidatePath('/control/orders');
  redirect('/control/production');
}
