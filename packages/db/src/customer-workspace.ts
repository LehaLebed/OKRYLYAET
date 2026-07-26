import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';

import { customerInput, inquiryInput, orderInput } from '@okrylyaet/validation/customer-workspace';

import { database } from './client';
import {
  customer, customerInquiry, customerOrder, customerOrderItem, customerOrderItemReservation,
  customerTimelineEvent, customerVehicle, inventoryReservation, manufacturer, product,
  productVariant, productionGroup, productionJob, sellableItem, vehicleBody, vehicleModel,
} from './schema';

type Actor = string | null | undefined;

function actorOrSystem(actor: Actor) { return actor?.trim() || 'control-development-user'; }

export async function appendCustomerTimelineEvent(input: {
  customerId: string; eventType: 'customer_created' | 'inquiry_created' | 'reservation_created' | 'production_started' | 'shipment_recorded' | 'cancellation_recorded' | 'note_recorded';
  actor?: Actor; inquiryId?: string; customerOrderId?: string; productionGroupId?: string; inventoryReservationId?: string; payload?: Record<string, unknown>;
}) {
  const [event] = await database().insert(customerTimelineEvent).values({
    customerId: input.customerId, eventType: input.eventType, actorSubject: actorOrSystem(input.actor), inquiryId: input.inquiryId,
    customerOrderId: input.customerOrderId, productionGroupId: input.productionGroupId, inventoryReservationId: input.inventoryReservationId,
    payload: input.payload ?? {},
  }).returning();
  return event;
}

export async function createCustomer(raw: unknown, actor?: Actor) {
  const input = customerInput.parse(raw);
  const db = database();
  return db.transaction(async (tx) => {
    const [created] = await tx.insert(customer).values(input).returning();
    await tx.insert(customerTimelineEvent).values({ customerId: created.id, eventType: 'customer_created', actorSubject: actorOrSystem(actor), payload: { source: 'control' } });
    return created;
  });
}

export async function createCustomerInquiry(raw: unknown, actor?: Actor) {
  const input = inquiryInput.parse(raw);
  const db = database();
  return db.transaction(async (tx) => {
    const [created] = await tx.insert(customerInquiry).values({ ...input, assignedToSubject: actorOrSystem(actor) }).returning();
    await tx.insert(customerTimelineEvent).values({ customerId: input.customerId, inquiryId: created.id, eventType: 'inquiry_created', actorSubject: actorOrSystem(actor), payload: { source: input.source } });
    return created;
  });
}

async function nextOrderNumber() {
  const [row] = await database().select({ total: sql<number>`count(*)` }).from(customerOrder);
  return `OKR-${String(Number(row?.total ?? 0) + 1).padStart(6, '0')}`;
}

export async function createCustomerOrder(raw: unknown, actor?: Actor) {
  const input = orderInput.parse(raw);
  const db = database();
  const orderNumber = await nextOrderNumber();
  return db.transaction(async (tx) => {
    const [created] = await tx.insert(customerOrder).values({ ...input, orderNumber, status: 'awaiting_confirmation' }).returning();
    await tx.insert(customerTimelineEvent).values({ customerId: input.customerId, customerOrderId: created.id, eventType: 'note_recorded', actorSubject: actorOrSystem(actor), payload: { message: `Создан внутренний заказ ${orderNumber}` } });
    return created;
  });
}

export async function linkCustomerVehicle(input: { customerId: string; vehicleBodyId: string; note?: string | null; primary?: boolean }) {
  const db = database();
  await db.insert(customerVehicle).values({ customerId: input.customerId, vehicleBodyId: input.vehicleBodyId, registrationNote: input.note ?? null, isPrimary: input.primary ?? false }).onConflictDoUpdate({ target: [customerVehicle.customerId, customerVehicle.vehicleBodyId], set: { archivedAt: null, registrationNote: input.note ?? null, isPrimary: input.primary ?? false } });
}

export async function listCustomers(input: { query?: string } = {}) {
  const db = database();
  const query = input.query?.trim();
  const conditions = [isNull(customer.archivedAt)];
  if (query) conditions.push(sql`(${customer.fullName} ILIKE ${`%${query}%`} OR ${customer.phone} ILIKE ${`%${query}%`} OR ${customer.city} ILIKE ${`%${query}%`})`);
  const outerCustomerId = sql.raw('"customer"."id"');
  return db.select({
    id: customer.id, fullName: customer.fullName, phone: customer.phone, city: customer.city, fulfillmentPreference: customer.fulfillmentPreference,
    preferredTransportCompany: customer.preferredTransportCompany, updatedAt: customer.updatedAt,
    inquiryCount: sql<number>`(SELECT count(*) FROM customer_inquiry ci WHERE ci.customer_id = ${outerCustomerId})`,
    orderCount: sql<number>`(SELECT count(*) FROM customer_order co WHERE co.customer_id = ${outerCustomerId})`,
  }).from(customer).where(and(...conditions)).orderBy(desc(customer.updatedAt), asc(customer.phone));
}

export async function listOrders() {
  const outerOrderId = sql.raw('"customer_order"."id"');
  return database().select({
    id: customerOrder.id, orderNumber: customerOrder.orderNumber, status: customerOrder.status, fulfillmentMethod: customerOrder.fulfillmentMethod,
    createdAt: customerOrder.createdAt, customerName: customer.fullName, customerPhone: customer.phone,
    itemCount: sql<number>`(SELECT count(*) FROM customer_order_item oi WHERE oi.customer_order_id = ${outerOrderId})`,
  }).from(customerOrder).innerJoin(customer, eq(customerOrder.customerId, customer.id)).orderBy(desc(customerOrder.createdAt));
}

export async function listCustomerWorkspaceOptions() {
  const db = database();
  const [vehicles, sellables] = await Promise.all([
    db.select({ id: vehicleBody.id, label: sql<string>`${manufacturer.name} || ' ' || ${vehicleModel.name} || ' ' || ${vehicleBody.code}` }).from(vehicleBody).innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id)).where(and(eq(vehicleBody.active, true), isNull(vehicleBody.archivedAt))).orderBy(asc(manufacturer.name), asc(vehicleModel.name), asc(vehicleBody.sortOrder)),
    db.select({ id: sellableItem.id, label: product.publicName, side: productVariant.side }).from(sellableItem).innerJoin(productVariant, eq(sellableItem.productVariantId, productVariant.id)).innerJoin(product, eq(productVariant.productId, product.id)).where(and(eq(sellableItem.active, true), isNull(product.archivedAt), isNull(productVariant.archivedAt))).orderBy(asc(product.publicName), asc(productVariant.side)),
  ]);
  return { vehicles, sellables };
}

export async function getCustomerWorkspace(customerId: string) {
  const db = database();
  const [record] = await db.select().from(customer).where(and(eq(customer.id, customerId), isNull(customer.archivedAt))).limit(1);
  if (!record) return null;
  const outerOrderId = sql.raw('"customer_order"."id"');
  const [vehicles, inquiries, orders, events, reservations, jobs] = await Promise.all([
    db.select({ id: customerVehicle.id, vehicleBodyId: vehicleBody.id, manufacturer: manufacturer.name, model: vehicleModel.name, body: vehicleBody.code, isPrimary: customerVehicle.isPrimary, note: customerVehicle.registrationNote }).from(customerVehicle).innerJoin(vehicleBody, eq(customerVehicle.vehicleBodyId, vehicleBody.id)).innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id)).where(and(eq(customerVehicle.customerId, customerId), isNull(customerVehicle.archivedAt))).orderBy(desc(customerVehicle.isPrimary), asc(manufacturer.name)),
    db.select({ id: customerInquiry.id, source: customerInquiry.source, status: customerInquiry.status, context: customerInquiry.context, createdAt: customerInquiry.createdAt, vehicle: sql<string | null>`${manufacturer.name} || ' ' || ${vehicleModel.name} || ' ' || ${vehicleBody.code}` }).from(customerInquiry).leftJoin(vehicleBody, eq(customerInquiry.vehicleBodyId, vehicleBody.id)).leftJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).leftJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id)).where(eq(customerInquiry.customerId, customerId)).orderBy(desc(customerInquiry.createdAt)),
    db.select({ id: customerOrder.id, number: customerOrder.orderNumber, status: customerOrder.status, fulfillmentMethod: customerOrder.fulfillmentMethod, createdAt: customerOrder.createdAt, itemCount: sql<number>`(SELECT count(*) FROM customer_order_item oi WHERE oi.customer_order_id = ${outerOrderId})` }).from(customerOrder).where(eq(customerOrder.customerId, customerId)).orderBy(desc(customerOrder.createdAt)),
    db.select({ id: customerTimelineEvent.id, type: customerTimelineEvent.eventType, occurredAt: customerTimelineEvent.occurredAt, payload: customerTimelineEvent.payload, orderNumber: customerOrder.orderNumber, groupTitle: productionGroup.title }).from(customerTimelineEvent).leftJoin(customerOrder, eq(customerTimelineEvent.customerOrderId, customerOrder.id)).leftJoin(productionGroup, eq(customerTimelineEvent.productionGroupId, productionGroup.id)).where(eq(customerTimelineEvent.customerId, customerId)).orderBy(desc(customerTimelineEvent.occurredAt)),
    db.select({ id: inventoryReservation.id, status: inventoryReservation.status, quantity: inventoryReservation.quantity, createdAt: inventoryReservation.createdAt, releasedAt: inventoryReservation.releasedAt, orderNumber: customerOrder.orderNumber }).from(customerOrderItemReservation).innerJoin(inventoryReservation, eq(customerOrderItemReservation.inventoryReservationId, inventoryReservation.id)).innerJoin(customerOrderItem, eq(customerOrderItemReservation.customerOrderItemId, customerOrderItem.id)).innerJoin(customerOrder, eq(customerOrderItem.customerOrderId, customerOrder.id)).where(eq(customerOrder.customerId, customerId)).orderBy(desc(inventoryReservation.createdAt)),
    db.select({ id: productionJob.id, code: productionJob.code, groupTitle: productionGroup.title, stage: sql<string>`coalesce((select psd.title from production_stage_definition psd where psd.id = ${productionJob.currentStageDefinitionId}), 'Не определена')` }).from(customerOrderItem).innerJoin(customerOrder, eq(customerOrderItem.customerOrderId, customerOrder.id)).innerJoin(productionGroup, eq(customerOrderItem.productionGroupId, productionGroup.id)).innerJoin(productionJob, eq(productionJob.productionGroupId, productionGroup.id)).where(eq(customerOrder.customerId, customerId)),
  ]);
  return { customer: record, vehicles, inquiries, orders, events, reservations, jobs };
}

export async function orderAvailabilityForCustomer(customerId: string) {
  const orders = await database().select({ orderId: customerOrder.id, itemId: customerOrderItem.id, sellableItemId: customerOrderItem.sellableItemId, status: customerOrderItem.fulfillmentStatus }).from(customerOrderItem).innerJoin(customerOrder, eq(customerOrderItem.customerOrderId, customerOrder.id)).where(eq(customerOrder.customerId, customerId));
  return orders.map((order) => ({ ...order, nextDecision: order.status === 'reserved' ? 'inventory_reserved' : 'check_compatible_inventory' as const }));
}
