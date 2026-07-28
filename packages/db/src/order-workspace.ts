import { randomUUID } from 'node:crypto';

import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm';

import { database } from './client';
import { resolveBundleAvailability, resolveWarehouseAvailability } from './catalog-read-model';
import {
  bundleItem, customer, customerOrder, customerOrderItem, customerOrderItemReservation,
  customerTimelineEvent, inventoryBalance, inventoryMovement, inventoryReservation,
  manufacturer, product, productFitment, productVariant, productionGroup, productionJob,
  productionStageDefinition, sellableItem, stockItem, vehicleBody, vehicleModel, warehouse,
} from './schema';

const actorOrSystem = (actor?: string | null) => actor?.trim() || 'control-development-user';

export type InventoryMatch = 'exact_match' | 'adaptable_match' | 'not_available';

function hasConfiguration(snapshot: unknown) {
  if (!snapshot || typeof snapshot !== 'object') return false;
  const candidate = snapshot as { selections?: unknown; selectedOptions?: unknown };
  return (Array.isArray(candidate.selections) && candidate.selections.length > 0)
    || (Array.isArray(candidate.selectedOptions) && candidate.selectedOptions.length > 0);
}

async function findPrimaryWarehouse() {
  const [record] = await database().select({ id: warehouse.id, code: warehouse.code, name: warehouse.name })
    .from(warehouse).where(and(eq(warehouse.code, 'VVO-SALES'), eq(warehouse.active, true), isNull(warehouse.archivedAt))).limit(1);
  if (!record) throw new Error('Не найден активный склад для проверки наличия.');
  return record;
}

async function matchOrderItem(item: { sellableItemId: string; selectedProductVariantId: string | null; acceptedConfigurationSnapshot: unknown; quantity: number }, warehouseId: string): Promise<{ result: InventoryMatch; stockItemIds: string[]; availableQuantity: number; note: string }> {
  const db = database();
  const [sellable] = await db.select({ variantId: sellableItem.productVariantId, bundleId: sellableItem.bundleId }).from(sellableItem).where(eq(sellableItem.id, item.sellableItemId)).limit(1);
  if (!sellable) throw new Error('Коммерческая позиция заказа не найдена.');
  let available = 0;
  let stockItemIds: string[] = [];
  if (sellable.bundleId) {
    const bundleAvailability = await resolveBundleAvailability(sellable.bundleId, warehouseId);
    available = bundleAvailability.availability?.availableQuantity ?? 0;
    const components = await db.select({ stockItemId: stockItem.id, quantity: bundleItem.quantity, available: sql<number>`${inventoryBalance.onHandQuantity} - ${inventoryBalance.reservedQuantity}` })
      .from(bundleItem).innerJoin(stockItem, eq(stockItem.productVariantId, bundleItem.productVariantId))
      .leftJoin(inventoryBalance, and(eq(inventoryBalance.stockItemId, stockItem.id), eq(inventoryBalance.warehouseId, warehouseId)))
      .where(eq(bundleItem.bundleId, sellable.bundleId));
    stockItemIds = components.filter((row) => Number(row.available ?? 0) >= row.quantity * item.quantity).map((row) => row.stockItemId);
  } else {
    const variantId = item.selectedProductVariantId ?? sellable.variantId;
    if (!variantId) return { result: 'not_available', stockItemIds: [], availableQuantity: 0, note: 'Для позиции не выбрана физическая сторона.' };
    const [stock] = await db.select({ id: stockItem.id }).from(stockItem).where(eq(stockItem.productVariantId, variantId)).limit(1);
    if (stock) {
      stockItemIds = [stock.id];
      const availability = await resolveWarehouseAvailability(stock.id, warehouseId);
      available = availability.availableQuantity;
    }
  }
  if (available < item.quantity || !stockItemIds.length) return { result: 'not_available', stockItemIds: [], availableQuantity: available, note: 'Готового совместимого остатка нет. Можно создать производство после разрешения.' };
  if (hasConfiguration(item.acceptedConfigurationSnapshot)) return { result: 'adaptable_match', stockItemIds, availableQuantity: available, note: 'Есть базовое изделие. Перед резервом требуется подтвердить, что подготовка ещё выполнима.' };
  return { result: 'exact_match', stockItemIds, availableQuantity: available, note: 'Готовый остаток соответствует позиции заказа.' };
}

export async function getOrderWorkspace(orderId: string) {
  const db = database();
  const [order] = await db.select({ id: customerOrder.id, orderNumber: customerOrder.orderNumber, status: customerOrder.status, priority: customerOrder.priority, fulfillmentMethod: customerOrder.fulfillmentMethod, recipientName: customerOrder.recipientName, recipientPhone: customerOrder.recipientPhone, destinationCity: customerOrder.destinationCity, transportCompany: customerOrder.transportCompany, shippingStatus: customerOrder.shippingStatus, trackingNumber: customerOrder.trackingNumber, customerNotes: customerOrder.customerNotes, productionAuthorizationMethod: customerOrder.productionAuthorizationMethod, productionAuthorizedAt: customerOrder.productionAuthorizedAt, productionAuthorizationReason: customerOrder.productionAuthorizationReason, createdAt: customerOrder.createdAt, customerId: customer.id, customerName: customer.fullName, customerPhone: customer.phone, customerCity: customer.city })
    .from(customerOrder).innerJoin(customer, eq(customerOrder.customerId, customer.id)).where(eq(customerOrder.id, orderId)).limit(1);
  if (!order) return null;
  const targetWarehouse = await findPrimaryWarehouse();
  const items = await db.select({ id: customerOrderItem.id, sellableItemId: customerOrderItem.sellableItemId, selectedProductVariantId: customerOrderItem.selectedProductVariantId, productionGroupId: customerOrderItem.productionGroupId, quantity: customerOrderItem.quantity, fulfillmentStatus: customerOrderItem.fulfillmentStatus, snapshot: customerOrderItem.acceptedConfigurationSnapshot, basePriceMinor: customerOrderItem.basePriceMinor, totalPriceMinor: customerOrderItem.totalPriceMinor, requiredAt: customerOrderItem.requiredAt, productName: product.publicName, side: productVariant.side, vehicle: sql<string>`${manufacturer.name} || ' ' || ${vehicleModel.name} || ' ' || ${vehicleBody.code}` })
    .from(customerOrderItem).innerJoin(sellableItem, eq(customerOrderItem.sellableItemId, sellableItem.id)).leftJoin(productVariant, eq(customerOrderItem.selectedProductVariantId, productVariant.id)).leftJoin(product, eq(productVariant.productId, product.id)).leftJoin(productFitment, eq(productFitment.productVariantId, productVariant.id)).leftJoin(vehicleBody, eq(productFitment.vehicleBodyId, vehicleBody.id)).leftJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).leftJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id)).where(eq(customerOrderItem.customerOrderId, orderId)).orderBy(asc(customerOrderItem.createdAt));
  const enrichedItems = await Promise.all(items.map(async (item) => ({ ...item, match: await matchOrderItem({ sellableItemId: item.sellableItemId, selectedProductVariantId: item.selectedProductVariantId, acceptedConfigurationSnapshot: item.snapshot, quantity: item.quantity }, targetWarehouse.id) })));
  const [reservations, groups, events] = await Promise.all([
    db.select({ id: inventoryReservation.id, status: inventoryReservation.status, quantity: inventoryReservation.quantity, createdAt: inventoryReservation.createdAt, itemId: customerOrderItemReservation.customerOrderItemId }).from(customerOrderItemReservation).innerJoin(inventoryReservation, eq(customerOrderItemReservation.inventoryReservationId, inventoryReservation.id)).innerJoin(customerOrderItem, eq(customerOrderItemReservation.customerOrderItemId, customerOrderItem.id)).where(eq(customerOrderItem.customerOrderId, orderId)),
    db.select({ id: productionGroup.id, title: productionGroup.title, completedAt: productionGroup.completedAt, itemId: customerOrderItem.id, jobs: sql<number>`(SELECT count(*) FROM production_job pj WHERE pj.production_group_id = ${productionGroup.id})` }).from(customerOrderItem).innerJoin(productionGroup, eq(customerOrderItem.productionGroupId, productionGroup.id)).where(eq(customerOrderItem.customerOrderId, orderId)),
    db.select({ id: customerTimelineEvent.id, type: customerTimelineEvent.eventType, occurredAt: customerTimelineEvent.occurredAt, payload: customerTimelineEvent.payload, groupTitle: productionGroup.title }).from(customerTimelineEvent).leftJoin(productionGroup, eq(customerTimelineEvent.productionGroupId, productionGroup.id)).where(eq(customerTimelineEvent.customerOrderId, orderId)).orderBy(desc(customerTimelineEvent.occurredAt)),
  ]);
  const totalMinor = enrichedItems.reduce((total, item) => total + Number(item.totalPriceMinor ?? item.basePriceMinor ?? 0) * item.quantity, 0);
  return { order, warehouse: targetWarehouse, items: enrichedItems, reservations, groups, events, totalMinor };
}

export async function listOrderDashboard(query?: string) {
  const records = await database().select({ id: customerOrder.id, orderNumber: customerOrder.orderNumber, status: customerOrder.status, priority: customerOrder.priority, fulfillmentMethod: customerOrder.fulfillmentMethod, createdAt: customerOrder.createdAt, customerName: customer.fullName, customerPhone: customer.phone, total: sql<number>`coalesce((SELECT sum(coalesce(oi.total_price_minor, oi.base_price_minor, 0) * oi.quantity) FROM customer_order_item oi WHERE oi.customer_order_id = ${customerOrder.id}), 0)`, itemStatuses: sql<string[]>`coalesce((SELECT array_agg(DISTINCT oi.fulfillment_status) FROM customer_order_item oi WHERE oi.customer_order_id = ${customerOrder.id}), ARRAY[]::text[])` }).from(customerOrder).innerJoin(customer, eq(customerOrder.customerId, customer.id)).orderBy(desc(customerOrder.createdAt));
  const needle = query?.trim().toLocaleLowerCase('ru-RU');
  const filtered = needle ? records.filter((row) => `${row.orderNumber} ${row.customerName ?? ''} ${row.customerPhone}`.toLocaleLowerCase('ru-RU').includes(needle)) : records;
  const kpi = { new: 0, waiting: 0, reserved: 0, production: 0, ready: 0, completed: 0, cancelled: 0 };
  for (const row of filtered) {
    if (row.status === 'cancelled') kpi.cancelled += 1; else if (row.status === 'completed') kpi.completed += 1; else if (row.itemStatuses.includes('ready')) kpi.ready += 1; else if (row.itemStatuses.includes('in_production')) kpi.production += 1; else if (row.itemStatuses.includes('reserved')) kpi.reserved += 1; else if (row.status === 'awaiting_confirmation') kpi.waiting += 1; else kpi.new += 1;
  }
  return { records: filtered, kpi };
}

async function appendOrderEvent(tx: Parameters<Parameters<ReturnType<typeof database>['transaction']>[0]>[0], input: { customerId: string; orderId: string; eventType: 'reservation_created' | 'production_started' | 'note_recorded'; actor?: string | null; productionGroupId?: string; inventoryReservationId?: string; payload: Record<string, unknown> }) {
  await tx.insert(customerTimelineEvent).values({ customerId: input.customerId, customerOrderId: input.orderId, eventType: input.eventType, actorSubject: actorOrSystem(input.actor), productionGroupId: input.productionGroupId, inventoryReservationId: input.inventoryReservationId, payload: input.payload });
}

export async function reserveOrderItem(input: { orderId: string; itemId: string; actor?: string | null }) {
  const workspace = await getOrderWorkspace(input.orderId);
  const item = workspace?.items.find((row) => row.id === input.itemId);
  if (!workspace || !item) throw new Error('Позиция заказа не найдена.');
  if (item.fulfillmentStatus === 'reserved') throw new Error('Эта позиция уже зарезервирована.');
  if (item.match.result !== 'exact_match') throw new Error(item.match.result === 'adaptable_match' ? 'Эта позиция требует подтверждения подготовки, а не прямого резерва.' : 'Нет готового остатка для резерва.');
  return database().transaction(async (tx) => {
    const created: string[] = [];
    for (const stockItemId of item.match.stockItemIds) {
      const balance = (await tx.execute(sql`SELECT * FROM inventory_balance WHERE warehouse_id = ${workspace.warehouse.id} AND stock_item_id = ${stockItemId} FOR UPDATE`)).rows[0];
      if (!balance || Number(balance.on_hand_quantity) - Number(balance.reserved_quantity) < item.quantity) throw new Error('Остаток изменился. Обновите заказ перед резервированием.');
      const idempotencyKey = randomUUID();
      const [reservation] = await tx.insert(inventoryReservation).values({ warehouseId: workspace.warehouse.id, stockItemId, referenceType: 'customer_order_item', referenceId: item.id, quantity: item.quantity, idempotencyKey }).returning();
      await tx.update(inventoryBalance).set({ reservedQuantity: sql`${inventoryBalance.reservedQuantity} + ${item.quantity}`, updatedAt: new Date() }).where(and(eq(inventoryBalance.warehouseId, workspace.warehouse.id), eq(inventoryBalance.stockItemId, stockItemId)));
      await tx.insert(customerOrderItemReservation).values({ customerOrderItemId: item.id, inventoryReservationId: reservation.id });
      created.push(reservation.id);
      await appendOrderEvent(tx, { customerId: workspace.order.customerId, orderId: workspace.order.id, eventType: 'reservation_created', actor: input.actor, inventoryReservationId: reservation.id, payload: { itemId: item.id, stockItemId, quantity: item.quantity } });
    }
    await tx.update(customerOrderItem).set({ fulfillmentStatus: 'reserved', updatedAt: new Date() }).where(eq(customerOrderItem.id, item.id));
    await tx.update(customerOrder).set({ status: 'in_fulfillment', updatedAt: new Date() }).where(eq(customerOrder.id, workspace.order.id));
    return { reservationIds: created };
  });
}

export async function createProductionForOrderItem(input: { orderId: string; itemId: string; actor?: string | null }) {
  const workspace = await getOrderWorkspace(input.orderId);
  const item = workspace?.items.find((row) => row.id === input.itemId);
  if (!workspace || !item) throw new Error('Позиция заказа не найдена.');
  if (item.productionGroupId) return { productionGroupId: item.productionGroupId, existing: true };
  if (!workspace.order.productionAuthorizationMethod) throw new Error('Производство можно создать только после выполнения условия оплаты или явного решения владельца.');
  const db = database();
  return db.transaction(async (tx) => {
    const [stage] = await tx.select({ id: productionStageDefinition.id }).from(productionStageDefinition).where(eq(productionStageDefinition.code, 'new')).limit(1);
    if (!stage) throw new Error('Начальная стадия производства не настроена.');
    const [sellable] = await tx.select({ variantId: sellableItem.productVariantId, bundleId: sellableItem.bundleId }).from(sellableItem).where(eq(sellableItem.id, item.sellableItemId)).limit(1);
    if (!sellable) throw new Error('Коммерческая позиция не найдена.');
    const variants = sellable.bundleId ? await tx.select({ id: bundleItem.productVariantId }).from(bundleItem).where(eq(bundleItem.bundleId, sellable.bundleId)) : [{ id: item.selectedProductVariantId ?? sellable.variantId }];
    if (variants.some((variant) => !variant.id)) throw new Error('Не определён физический вариант для производства.');
    const suffix = randomUUID().slice(0, 8).toUpperCase();
    const [group] = await tx.insert(productionGroup).values({ code: `ORD-${workspace.order.orderNumber}-${suffix}`, title: item.quantity > 1 || variants.length > 1 ? `Заказ ${workspace.order.orderNumber} · комплект` : `Заказ ${workspace.order.orderNumber} · ${item.productName ?? 'изделие'}`, groupType: variants.length > 1 ? 'commercial_pair' : 'commercial_item', commercialContextSnapshot: { orderNumber: workspace.order.orderNumber, orderItemId: item.id, configuration: item.snapshot ?? {}, frozenAt: new Date().toISOString() } }).returning();
    for (const [index, variant] of variants.entries()) await tx.insert(productionJob).values({ code: `${group.code}-${index + 1}`, productionGroupId: group.id, productVariantId: variant.id!, currentStageDefinitionId: stage.id, configurationSnapshot: item.snapshot ?? { source: 'order', frozenAt: new Date().toISOString() }, priority: workspace.order.priority, plannedCompletionAt: item.requiredAt });
    await tx.update(customerOrderItem).set({ productionGroupId: group.id, fulfillmentStatus: 'in_production', updatedAt: new Date() }).where(eq(customerOrderItem.id, item.id));
    await tx.update(customerOrder).set({ status: 'in_fulfillment', updatedAt: new Date() }).where(eq(customerOrder.id, workspace.order.id));
    await appendOrderEvent(tx, { customerId: workspace.order.customerId, orderId: workspace.order.id, eventType: 'production_started', actor: input.actor, productionGroupId: group.id, payload: { itemId: item.id, jobCount: variants.length } });
    return { productionGroupId: group.id, existing: false };
  });
}
