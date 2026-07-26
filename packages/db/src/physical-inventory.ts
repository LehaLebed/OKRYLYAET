import { and, asc, desc, eq, isNull } from 'drizzle-orm';
import { classifyManufacturedConfiguration, matchPhysicalItem, type ManufacturedConfiguration, type PhysicalMatchKind } from '@okrylyaet/domain/physical-inventory';

import { database } from './client';
import {
  manufacturer,
  physicalInventoryItem,
  physicalInventoryMovement,
  physicalInventoryReservation,
  product,
  productVariant,
  productionGroup,
  productionJob,
  productionJobQualityInspection,
  productionStageDefinition,
  vehicleBody,
  vehicleModel,
  warehouse,
  warehouseStorageLocation,
} from './schema';

export type InventoryFilters = { query?: string; status?: string; preparation?: string; warehouseId?: string; side?: string };

function snapshot(value: unknown): ManufacturedConfiguration {
  return value && typeof value === 'object' ? value as ManufacturedConfiguration : {};
}

function displayPreparation(state: string) {
  return ({ unprepared: 'Без необратимой подготовки', partially_prepared: 'Частично подготовлено', prepared_configured: 'Подготовлено под конфигурацию' } as Record<string, string>)[state] ?? state;
}

export async function listWarehouseLocations() {
  return database().select({ id: warehouseStorageLocation.id, code: warehouseStorageLocation.code, name: warehouseStorageLocation.name, warehouseId: warehouse.id, warehouseName: warehouse.name }).from(warehouseStorageLocation).innerJoin(warehouse, eq(warehouseStorageLocation.warehouseId, warehouse.id)).where(and(eq(warehouseStorageLocation.active, true), isNull(warehouseStorageLocation.archivedAt))).orderBy(asc(warehouse.name), asc(warehouseStorageLocation.code));
}

export async function listPhysicalInventoryItems(filters: InventoryFilters = {}) {
  const rows = await database().select({
    id: physicalInventoryItem.id, productVariantId: physicalInventoryItem.productVariantId, inventoryNumber: physicalInventoryItem.inventoryNumber, inventoryStatus: physicalInventoryItem.inventoryStatus, preparationState: physicalInventoryItem.preparationState, qcStatus: physicalInventoryItem.qcStatus, receivedAt: physicalInventoryItem.receivedAt, configurationSnapshot: physicalInventoryItem.manufacturedConfigurationSnapshot,
    product: product.publicName, side: productVariant.side, variantSku: productVariant.sku, warehouse: warehouse.name, warehouseId: warehouse.id, location: warehouseStorageLocation.code, productionJobId: productionJob.id, productionJobCode: productionJob.code, productionGroupTitle: productionGroup.title, manufacturer: manufacturer.name, vehicleModel: vehicleModel.name, vehicleBody: vehicleBody.code,
  }).from(physicalInventoryItem)
    .innerJoin(productVariant, eq(physicalInventoryItem.productVariantId, productVariant.id))
    .innerJoin(product, eq(productVariant.productId, product.id))
    .innerJoin(warehouse, eq(physicalInventoryItem.warehouseId, warehouse.id))
    .leftJoin(warehouseStorageLocation, eq(physicalInventoryItem.storageLocationId, warehouseStorageLocation.id))
    .leftJoin(productionJob, eq(physicalInventoryItem.productionJobId, productionJob.id))
    .leftJoin(productionGroup, eq(physicalInventoryItem.productionGroupId, productionGroup.id))
    .leftJoin(vehicleBody, eq(productionJob.vehicleBodyId, vehicleBody.id))
    .leftJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id))
    .leftJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id))
    .where(isNull(physicalInventoryItem.archivedAt))
    .orderBy(desc(physicalInventoryItem.receivedAt));
  const needle = filters.query?.trim().toLocaleLowerCase('ru-RU');
  return rows.filter((row) => {
    const haystack = [row.inventoryNumber, row.product, row.variantSku, row.manufacturer, row.vehicleModel, row.vehicleBody].filter(Boolean).join(' ').toLocaleLowerCase('ru-RU');
    return (!needle || haystack.includes(needle)) && (!filters.status || row.inventoryStatus === filters.status) && (!filters.preparation || row.preparationState === filters.preparation) && (!filters.warehouseId || row.warehouseId === filters.warehouseId) && (!filters.side || row.side === filters.side);
  }).map((row) => ({ ...row, configuration: snapshot(row.configurationSnapshot), preparationLabel: displayPreparation(row.preparationState) }));
}

export async function getInventoryDashboard() {
  const items = await listPhysicalInventoryItems();
  const count = (predicate: (item: (typeof items)[number]) => boolean) => items.filter(predicate).length;
  return { items, kpis: {
    available: count((item) => item.inventoryStatus === 'available'),
    reserved: count((item) => item.inventoryStatus === 'reserved'),
    unprepared: count((item) => item.preparationState === 'unprepared'),
    prepared: count((item) => item.preparationState === 'prepared_configured'),
    awaitingReceipt: count((item) => item.inventoryStatus === 'awaiting_qc'),
    quarantined: count((item) => item.inventoryStatus === 'quarantined'),
  } };
}

export async function getPhysicalInventoryItemWorkspace(id: string) {
  const [item] = await database().select({
    id: physicalInventoryItem.id, inventoryNumber: physicalInventoryItem.inventoryNumber, inventoryStatus: physicalInventoryItem.inventoryStatus, preparationState: physicalInventoryItem.preparationState, qcStatus: physicalInventoryItem.qcStatus, receivedAt: physicalInventoryItem.receivedAt, manufacturedAt: physicalInventoryItem.manufacturedAt, weightGrams: physicalInventoryItem.weightGrams, notes: physicalInventoryItem.notes, qrPayload: physicalInventoryItem.qrPayload, configurationSnapshot: physicalInventoryItem.manufacturedConfigurationSnapshot,
    product: product.publicName, side: productVariant.side, variantSku: productVariant.sku, warehouse: warehouse.name, warehouseId: warehouse.id, location: warehouseStorageLocation.name, locationCode: warehouseStorageLocation.code, productionJobId: productionJob.id, productionJobCode: productionJob.code, productionGroupId: productionGroup.id, productionGroupTitle: productionGroup.title, manufacturer: manufacturer.name, vehicleModel: vehicleModel.name, vehicleBody: vehicleBody.code,
  }).from(physicalInventoryItem)
    .innerJoin(productVariant, eq(physicalInventoryItem.productVariantId, productVariant.id))
    .innerJoin(product, eq(productVariant.productId, product.id))
    .innerJoin(warehouse, eq(physicalInventoryItem.warehouseId, warehouse.id))
    .leftJoin(warehouseStorageLocation, eq(physicalInventoryItem.storageLocationId, warehouseStorageLocation.id))
    .leftJoin(productionJob, eq(physicalInventoryItem.productionJobId, productionJob.id))
    .leftJoin(productionGroup, eq(physicalInventoryItem.productionGroupId, productionGroup.id))
    .leftJoin(vehicleBody, eq(productionJob.vehicleBodyId, vehicleBody.id))
    .leftJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id))
    .leftJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id))
    .where(and(eq(physicalInventoryItem.id, id), isNull(physicalInventoryItem.archivedAt))).limit(1);
  if (!item) return null;
  const [movements, reservations] = await Promise.all([
    database().select({ id: physicalInventoryMovement.id, type: physicalInventoryMovement.movementType, occurredAt: physicalInventoryMovement.occurredAt, actor: physicalInventoryMovement.actorSubject, reason: physicalInventoryMovement.reason, from: warehouseStorageLocation.code, to: warehouseStorageLocation.code }).from(physicalInventoryMovement).leftJoin(warehouseStorageLocation, eq(physicalInventoryMovement.toStorageLocationId, warehouseStorageLocation.id)).where(eq(physicalInventoryMovement.physicalInventoryItemId, item.id)).orderBy(desc(physicalInventoryMovement.occurredAt)),
    database().select().from(physicalInventoryReservation).where(eq(physicalInventoryReservation.physicalInventoryItemId, item.id)).orderBy(desc(physicalInventoryReservation.reservedAt)),
  ]);
  return { ...item, configuration: snapshot(item.configurationSnapshot), preparationLabel: displayPreparation(item.preparationState), movements, reservations };
}

export async function getReceiptEligibleProductionJobs() {
  const db = database();
  const jobs = await db.select({ id: productionJob.id, code: productionJob.code, product: product.publicName, side: productVariant.side, stage: productionStageDefinition.code, warehouseStatus: productionJob.warehouseStatus, manufacturer: manufacturer.name, vehicleModel: vehicleModel.name, vehicleBody: vehicleBody.code }).from(productionJob).innerJoin(productionStageDefinition, eq(productionJob.currentStageDefinitionId, productionStageDefinition.id)).innerJoin(productVariant, eq(productionJob.productVariantId, productVariant.id)).innerJoin(product, eq(productVariant.productId, product.id)).leftJoin(vehicleBody, eq(productionJob.vehicleBodyId, vehicleBody.id)).leftJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).leftJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id)).where(eq(productionJob.warehouseStatus, 'not_received'));
  const eligible = [] as typeof jobs;
  for (const job of jobs) {
    if (!['warehouse', 'completed'].includes(job.stage)) continue;
    const [qc] = await db.select({ result: productionJobQualityInspection.result }).from(productionJobQualityInspection).where(eq(productionJobQualityInspection.productionJobId, job.id)).orderBy(desc(productionJobQualityInspection.createdAt)).limit(1);
    if (qc?.result === 'approved') eligible.push(job);
  }
  return eligible;
}

export async function receiveProductionJob(input: { jobId: string; warehouseId: string; storageLocationId?: string; actorSubject?: string | null; notes?: string }) {
  return database().transaction(async (tx) => {
    const [job] = await tx.select({ id: productionJob.id, stageId: productionJob.currentStageDefinitionId, groupId: productionJob.productionGroupId, variantId: productionJob.productVariantId, configuration: productionJob.configurationSnapshot, completedAt: productionJob.completedAt, warehouseStatus: productionJob.warehouseStatus }).from(productionJob).where(eq(productionJob.id, input.jobId)).limit(1);
    if (!job) throw new Error('Производственное задание не найдено.');
    if (job.warehouseStatus === 'received') throw new Error('Это задание уже принято на склад.');
    const [stage] = await tx.select({ code: productionStageDefinition.code }).from(productionStageDefinition).where(eq(productionStageDefinition.id, job.stageId)).limit(1);
    if (!stage || !['warehouse', 'completed'].includes(stage.code)) throw new Error('Принять на склад можно только изделие на стадии «Склад» или после завершения производства.');
    const [qc] = await tx.select({ result: productionJobQualityInspection.result }).from(productionJobQualityInspection).where(eq(productionJobQualityInspection.productionJobId, job.id)).orderBy(desc(productionJobQualityInspection.createdAt)).limit(1);
    if (qc?.result !== 'approved') throw new Error('Перед приёмкой необходим пройденный контроль качества.');
    const [existing] = await tx.select({ id: physicalInventoryItem.id }).from(physicalInventoryItem).where(eq(physicalInventoryItem.productionJobId, job.id)).limit(1);
    if (existing) throw new Error('Для этого производственного задания уже существует физическое изделие.');
    const [warehouseRecord] = await tx.select({ id: warehouse.id }).from(warehouse).where(eq(warehouse.id, input.warehouseId)).limit(1);
    if (!warehouseRecord) throw new Error('Склад приёмки не найден.');
    if (input.storageLocationId) {
      const [location] = await tx.select({ id: warehouseStorageLocation.id }).from(warehouseStorageLocation).where(and(eq(warehouseStorageLocation.id, input.storageLocationId), eq(warehouseStorageLocation.warehouseId, input.warehouseId), eq(warehouseStorageLocation.active, true))).limit(1);
      if (!location) throw new Error('Ячейка не принадлежит выбранному складу.');
    }
    const configuration = snapshot(job.configuration);
    const [item] = await tx.insert(physicalInventoryItem).values({ productVariantId: job.variantId, productionJobId: job.id, productionGroupId: job.groupId, manufacturedConfigurationSnapshot: configuration, preparationState: classifyManufacturedConfiguration(configuration), qcStatus: 'approved', inventoryStatus: 'available', warehouseId: input.warehouseId, storageLocationId: input.storageLocationId ?? null, manufacturedAt: job.completedAt, notes: input.notes?.trim() || null }).returning({ id: physicalInventoryItem.id, inventoryNumber: physicalInventoryItem.inventoryNumber });
    await tx.update(physicalInventoryItem).set({ qrPayload: `/control/inventory/items/${item!.id}`, updatedAt: new Date() }).where(eq(physicalInventoryItem.id, item!.id));
    await tx.insert(physicalInventoryMovement).values({ physicalInventoryItemId: item!.id, movementType: 'received_from_production', toWarehouseId: input.warehouseId, toStorageLocationId: input.storageLocationId ?? null, actorSubject: input.actorSubject ?? null, reason: 'Приёмка из производства', payload: { productionJobId: job.id, configuration } });
    await tx.update(productionJob).set({ warehouseStatus: 'received', updatedAt: new Date() }).where(eq(productionJob.id, job.id));
    return item!;
  });
}

export async function reservePhysicalInventoryItem(input: { itemId: string; actorSubject?: string | null; contextNote?: string }) {
  return database().transaction(async (tx) => {
    const [item] = await tx.select({ id: physicalInventoryItem.id, status: physicalInventoryItem.inventoryStatus }).from(physicalInventoryItem).where(eq(physicalInventoryItem.id, input.itemId)).limit(1);
    if (!item || item.status !== 'available') throw new Error('Резервировать можно только доступное изделие.');
    const [reservation] = await tx.insert(physicalInventoryReservation).values({ physicalInventoryItemId: item.id, referenceType: 'manual', contextNote: input.contextNote?.trim() || 'Ручной резерв', reservedBySubject: input.actorSubject ?? null }).returning({ id: physicalInventoryReservation.id });
    await tx.update(physicalInventoryItem).set({ inventoryStatus: 'reserved', updatedAt: new Date() }).where(eq(physicalInventoryItem.id, item.id));
    await tx.insert(physicalInventoryMovement).values({ physicalInventoryItemId: item.id, movementType: 'reserved', actorSubject: input.actorSubject ?? null, reason: input.contextNote?.trim() || 'Ручной резерв', payload: { reservationId: reservation!.id } });
    return reservation!;
  });
}

export async function releasePhysicalInventoryReservation(input: { itemId: string; actorSubject?: string | null; reason?: string }) {
  return database().transaction(async (tx) => {
    const [reservation] = await tx.select().from(physicalInventoryReservation).where(and(eq(physicalInventoryReservation.physicalInventoryItemId, input.itemId), eq(physicalInventoryReservation.status, 'active'))).limit(1);
    if (!reservation) throw new Error('Активный резерв для изделия не найден.');
    await tx.update(physicalInventoryReservation).set({ status: 'released', releasedAt: new Date(), releasedBySubject: input.actorSubject ?? null, releaseReason: input.reason?.trim() || 'Резерв снят' }).where(eq(physicalInventoryReservation.id, reservation.id));
    await tx.update(physicalInventoryItem).set({ inventoryStatus: 'available', updatedAt: new Date() }).where(eq(physicalInventoryItem.id, input.itemId));
    await tx.insert(physicalInventoryMovement).values({ physicalInventoryItemId: input.itemId, movementType: 'reservation_released', actorSubject: input.actorSubject ?? null, reason: input.reason?.trim() || 'Резерв снят', payload: { reservationId: reservation.id } });
  });
}

export async function changePhysicalInventoryStatus(input: { itemId: string; status: 'quarantined' | 'available' | 'defective' | 'written_off' | 'picking'; actorSubject?: string | null; reason?: string }) {
  return database().transaction(async (tx) => {
    const [item] = await tx.select({ id: physicalInventoryItem.id, status: physicalInventoryItem.inventoryStatus, warehouseId: physicalInventoryItem.warehouseId, locationId: physicalInventoryItem.storageLocationId }).from(physicalInventoryItem).where(eq(physicalInventoryItem.id, input.itemId)).limit(1);
    if (!item) throw new Error('Физическое изделие не найдено.');
    if (item.status === 'reserved' && input.status !== 'picking') throw new Error('Сначала снимите резерв с изделия.');
    await tx.update(physicalInventoryItem).set({ inventoryStatus: input.status, qcStatus: input.status === 'quarantined' ? 'quarantined' : item.status === 'quarantined' ? 'approved' : undefined, updatedAt: new Date() }).where(eq(physicalInventoryItem.id, item.id));
    await tx.insert(physicalInventoryMovement).values({ physicalInventoryItemId: item.id, movementType: input.status, fromWarehouseId: item.warehouseId, toWarehouseId: item.warehouseId, fromStorageLocationId: item.locationId, toStorageLocationId: item.locationId, actorSubject: input.actorSubject ?? null, reason: input.reason?.trim() || null, payload: {} });
  });
}

export async function movePhysicalInventoryItem(input: { itemId: string; warehouseId: string; storageLocationId?: string; actorSubject?: string | null; reason?: string }) {
  return database().transaction(async (tx) => {
    const [item] = await tx.select({ id: physicalInventoryItem.id, warehouseId: physicalInventoryItem.warehouseId, locationId: physicalInventoryItem.storageLocationId, status: physicalInventoryItem.inventoryStatus }).from(physicalInventoryItem).where(eq(physicalInventoryItem.id, input.itemId)).limit(1);
    if (!item || ['written_off', 'archived', 'shipped'].includes(item.status)) throw new Error('Это изделие нельзя переместить.');
    await tx.update(physicalInventoryItem).set({ warehouseId: input.warehouseId, storageLocationId: input.storageLocationId ?? null, updatedAt: new Date() }).where(eq(physicalInventoryItem.id, input.itemId));
    await tx.insert(physicalInventoryMovement).values({ physicalInventoryItemId: input.itemId, movementType: 'moved', fromWarehouseId: item.warehouseId, toWarehouseId: input.warehouseId, fromStorageLocationId: item.locationId, toStorageLocationId: input.storageLocationId ?? null, actorSubject: input.actorSubject ?? null, reason: input.reason?.trim() || 'Перемещение изделия', payload: {} });
  });
}

export async function findPhysicalInventoryMatches(input: { productVariantId: string; configuration: ManufacturedConfiguration }) {
  const items = await listPhysicalInventoryItems({});
  return items.filter((item) => item.inventoryStatus === 'available').map((item) => ({ item, kind: matchPhysicalItem(input, { productVariantId: item.productVariantId, preparationState: item.preparationState as 'unprepared' | 'partially_prepared' | 'prepared_configured', inventoryStatus: 'available', configuration: item.configuration }) as PhysicalMatchKind })).filter((result) => result.kind !== 'INCOMPATIBLE');
}
