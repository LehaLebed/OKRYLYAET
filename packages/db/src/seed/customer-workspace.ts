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

  // Deterministic Order Workspace gallery: 10 customers and 20 realistic internal orders.
  // These are local fixtures only; they do not create payments or shipments.
  const names = ['Алексей Петров', 'Мария Орлова', 'Иван Чернов', 'Елена Власова', 'Сергей Ким', 'Антон Белый', 'Ольга Жукова', 'Дмитрий Ли', 'Наталья Смирнова', 'Павел Орехов'];
  const orderStates = ['awaiting_confirmation', 'confirmed', 'in_fulfillment', 'completed', 'cancelled'] as const;
  for (const [index, name] of names.entries()) {
    const phone = `+7 999 210-${String(index + 1).padStart(2, '0')}-00`;
    const [knownPerson] = await db.select({ id: customer.id }).from(customer).where(eq(customer.phone, phone)).limit(1);
    const personRecord = knownPerson ?? (await db.insert(customer).values({ fullName: name, phone, city: index % 3 === 0 ? 'Южно-Сахалинск' : 'Владивосток', fulfillmentPreference: index % 2 === 0 ? 'pickup' : 'shipping', preferredTransportCompany: index % 2 === 0 ? null : 'Энергия', notes: 'Демонстрационные данные заказа.' }).returning({ id: customer.id }))[0]!;
    if (knownPerson) await db.update(customer).set({ fullName: name, archivedAt: null, updatedAt: new Date() }).where(eq(customer.id, knownPerson.id));
    await db.insert(customerVehicle).values({ customerId: personRecord.id, vehicleBodyId: lc100.id, isPrimary: true }).onConflictDoNothing();
    for (const offset of index === 0 ? [0] : [0, 1]) {
      const sequence = index * 2 + offset + 2;
      const number = `OKR-DEMO-${String(sequence).padStart(4, '0')}`;
      const status = orderStates[(index + offset) % orderStates.length];
      const shipping = index % 2 === 1;
      const [seedOrder] = await db.insert(customerOrder).values({ orderNumber: number, customerId: personRecord.id, fulfillmentMethod: shipping ? 'transport_company' : 'pickup', recipientName: shipping ? name : null, recipientPhone: phone, destinationCity: shipping ? 'Южно-Сахалинск' : null, transportCompany: shipping ? 'Энергия' : null, status, priority: index === 3 && offset === 0 ? 'high' : 'normal', shippingStatus: status === 'completed' ? 'completed' : 'not_ready', productionAuthorizationMethod: status === 'in_fulfillment' ? 'owner_manual_override' : null, productionAuthorizedBySubject: status === 'in_fulfillment' ? 'development-seed' : null, productionAuthorizedAt: status === 'in_fulfillment' ? new Date() : null, productionAuthorizationReason: status === 'in_fulfillment' ? 'Демонстрационный запуск производства.' : null }).onConflictDoUpdate({ target: customerOrder.orderNumber, set: { status, priority: index === 3 && offset === 0 ? 'high' : 'normal', updatedAt: new Date() } }).returning({ id: customerOrder.id });
      const fulfillmentStatus = status === 'completed' ? 'ready' : status === 'in_fulfillment' ? 'in_production' : status === 'cancelled' ? 'cancelled' : status === 'confirmed' ? 'reserved' : 'unplanned';
      const [existingOrderItem] = await db.select({ id: customerOrderItem.id }).from(customerOrderItem).where(and(eq(customerOrderItem.customerOrderId, seedOrder.id), eq(customerOrderItem.sellableItemId, left.sellableId))).limit(1);
      if (!existingOrderItem) await db.insert(customerOrderItem).values({ customerOrderId: seedOrder.id, sellableItemId: left.sellableId, selectedProductVariantId: left.variantId, quantity: 1, fulfillmentStatus, basePriceMinor: 1_400_000, totalPriceMinor: 1_400_000, requiredAt: new Date(Date.now() + (index + 2) * 86_400_000), acceptedConfigurationSnapshot: offset ? { selections: ['Монтажные отверстия'], source: 'development-seed' } : { selections: [], source: 'development-seed' } });
      const [event] = await db.select({ id: customerTimelineEvent.id }).from(customerTimelineEvent).where(and(eq(customerTimelineEvent.customerId, personRecord.id), eq(customerTimelineEvent.customerOrderId, seedOrder.id))).limit(1);
      if (!event) await db.insert(customerTimelineEvent).values({ customerId: personRecord.id, customerOrderId: seedOrder.id, eventType: 'note_recorded', actorSubject: 'development-seed', payload: { message: `Создан демонстрационный заказ ${number}.` } });
    }
  }
}
