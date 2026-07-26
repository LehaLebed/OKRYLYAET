import { and, eq } from 'drizzle-orm';

import { database } from '../client';
import { customer, customerInquiry, customerOrder, customerOrderItem, customerTimelineEvent, customerVehicle, manufacturer, productVariant, sellableItem, vehicleBody, vehicleModel } from '../schema';

/** Deterministic local data only; it never creates production or a payment. */
export async function seedCustomerWorkspace() {
  const db = database();
  const [lc100] = await db.select({ id: vehicleBody.id }).from(vehicleBody).innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id)).where(and(eq(manufacturer.slug, 'toyota'), eq(vehicleModel.slug, 'land-cruiser'), eq(vehicleBody.slug, '100'))).limit(1);
  const [left] = await db.select({ sellableId: sellableItem.id, variantId: productVariant.id }).from(sellableItem).innerJoin(productVariant, eq(sellableItem.productVariantId, productVariant.id)).where(eq(productVariant.sku, 'LC100-FENDER-L')).limit(1);
  if (!lc100 || !left) return;
  const [existingPerson] = await db.select({ id: customer.id }).from(customer).where(eq(customer.phone, '+7 999 100-20-30')).limit(1);
  const person = existingPerson ?? (await db.insert(customer).values({ fullName: 'Тестовый клиент LC100', phone: '+7 999 100-20-30', city: 'Владивосток', fulfillmentPreference: 'pickup', messengerPreference: 'Telegram', notes: 'Демонстрационная карточка для локальной разработки.' }).returning({ id: customer.id }))[0]!;
  if (existingPerson) await db.update(customer).set({ fullName: 'Тестовый клиент LC100', city: 'Владивосток', fulfillmentPreference: 'pickup', messengerPreference: 'Telegram', notes: 'Демонстрационная карточка для локальной разработки.', archivedAt: null, updatedAt: new Date() }).where(eq(customer.id, person.id));
  await db.insert(customerVehicle).values({ customerId: person.id, vehicleBodyId: lc100.id, isPrimary: true, registrationNote: 'Автомобиль для обращения по LC100.' }).onConflictDoUpdate({ target: [customerVehicle.customerId, customerVehicle.vehicleBodyId], set: { isPrimary: true, registrationNote: 'Автомобиль для обращения по LC100.', archivedAt: null } });
  const inquiryContext = 'Интересует переднее левое крыло LC100. Нужна проверка наличия.';
  const [existingInquiry] = await db.select({ id: customerInquiry.id }).from(customerInquiry).where(and(eq(customerInquiry.customerId, person.id), eq(customerInquiry.context, inquiryContext))).limit(1);
  const inquiry = existingInquiry ?? (await db.insert(customerInquiry).values({ customerId: person.id, source: 'farpost', status: 'discussing', context: inquiryContext, vehicleBodyId: lc100.id, sellableItemId: left.sellableId }).returning({ id: customerInquiry.id }))[0]!;
  const [order] = await db.insert(customerOrder).values({ orderNumber: 'OKR-DEMO-0001', customerId: person.id, inquiryId: inquiry.id, fulfillmentMethod: 'pickup', recipientPhone: '+7 999 100-20-30', status: 'awaiting_confirmation', customerNotes: 'Только foundation: производство не запускается без оплаты или явного решения.' }).onConflictDoUpdate({ target: customerOrder.orderNumber, set: { status: 'awaiting_confirmation', updatedAt: new Date() } }).returning({ id: customerOrder.id });
  const [existingItem] = await db.select({ id: customerOrderItem.id }).from(customerOrderItem).where(and(eq(customerOrderItem.customerOrderId, order.id), eq(customerOrderItem.sellableItemId, left.sellableId))).limit(1);
  if (!existingItem) await db.insert(customerOrderItem).values({ customerOrderId: order.id, sellableItemId: left.sellableId, selectedProductVariantId: left.variantId, quantity: 1, fulfillmentStatus: 'unplanned' });
  for (const event of [
    { eventType: 'customer_created' as const, payload: { source: 'development-seed' } },
    { eventType: 'inquiry_created' as const, inquiryId: inquiry.id, payload: { source: 'farpost' } },
    { eventType: 'note_recorded' as const, customerOrderId: order.id, payload: { message: 'Создан демонстрационный внутренний заказ без подтверждения.' } },
  ]) {
    const [existingEvent] = await db.select({ id: customerTimelineEvent.id }).from(customerTimelineEvent).where(and(eq(customerTimelineEvent.customerId, person.id), eq(customerTimelineEvent.eventType, event.eventType))).limit(1);
    if (!existingEvent) await db.insert(customerTimelineEvent).values({ customerId: person.id, actorSubject: 'development-seed', ...event });
  }
}
