import { and, eq } from 'drizzle-orm';

import { database } from '../client';
import { changePhysicalInventoryStatus, receiveProductionJob, reservePhysicalInventoryItem } from '../physical-inventory';
import { physicalInventoryItem, productionJob, warehouse, warehouseStorageLocation } from '../schema';

const receivedCodes = [
  'DEV-LC100-PAIR-LEFT-001',
  'DEV-LC100-LEFT-STOCK-RECEIVED-001',
  'DEV-LC100-RIGHT-REINF-RECEIVED-001',
  'DEV-LC100-LEFT-PREPARED-RECEIVED-001',
  'DEV-LC100-LEFT-PARTIAL-RECEIVED-001',
  'DEV-LC100-RIGHT-CANCELLED-RECEIVED-001',
  'DEV-LC100-LEFT-RESERVED-RECEIVED-001',
  'DEV-LC100-LEFT-QUARANTINE-RECEIVED-001',
] as const;

export async function seedPhysicalInventory(): Promise<void> {
  const db = database();
  const [salesWarehouse] = await db.select({ id: warehouse.id }).from(warehouse).where(eq(warehouse.code, 'VVO-SALES')).limit(1);
  if (!salesWarehouse) throw new Error('Physical inventory seed requires the Vladivostok sales warehouse.');
  const [storage] = await db.insert(warehouseStorageLocation).values({ warehouseId: salesWarehouse.id, code: 'A-03', name: 'Стеллаж A-03', locationType: 'rack' }).onConflictDoUpdate({ target: [warehouseStorageLocation.warehouseId, warehouseStorageLocation.code], set: { name: 'Стеллаж A-03', active: true, archivedAt: null } }).returning({ id: warehouseStorageLocation.id });
  const [quarantine] = await db.insert(warehouseStorageLocation).values({ warehouseId: salesWarehouse.id, code: 'Q-01', name: 'Зона карантина Q-01', locationType: 'quarantine' }).onConflictDoUpdate({ target: [warehouseStorageLocation.warehouseId, warehouseStorageLocation.code], set: { name: 'Зона карантина Q-01', active: true, archivedAt: null } }).returning({ id: warehouseStorageLocation.id });

  const itemByCode = new Map<string, string>();
  for (const code of receivedCodes) {
    const [job] = await db.select({ id: productionJob.id }).from(productionJob).where(eq(productionJob.code, code)).limit(1);
    if (!job) throw new Error(`Physical inventory seed requires ${code}.`);
    const [existing] = await db.select({ id: physicalInventoryItem.id }).from(physicalInventoryItem).where(eq(physicalInventoryItem.productionJobId, job.id)).limit(1);
    const item = existing ?? await receiveProductionJob({ jobId: job.id, warehouseId: salesWarehouse.id, storageLocationId: storage!.id, actorSubject: 'development-seed', notes: 'Демонстрационные данные Sprint 24' });
    itemByCode.set(code, item.id);
  }

  const partialId = itemByCode.get('DEV-LC100-LEFT-PARTIAL-RECEIVED-001')!;
  await db.update(physicalInventoryItem).set({ preparationState: 'partially_prepared', updatedAt: new Date() }).where(eq(physicalInventoryItem.id, partialId));

  const reservedId = itemByCode.get('DEV-LC100-LEFT-RESERVED-RECEIVED-001')!;
  const [reserved] = await db.select({ id: physicalInventoryItem.id, status: physicalInventoryItem.inventoryStatus }).from(physicalInventoryItem).where(eq(physicalInventoryItem.id, reservedId)).limit(1);
  if (reserved?.status === 'available') await reservePhysicalInventoryItem({ itemId: reservedId, actorSubject: 'development-seed', contextNote: 'Демонстрационный ручной резерв' });

  const quarantinedId = itemByCode.get('DEV-LC100-LEFT-QUARANTINE-RECEIVED-001')!;
  const [quarantinedItem] = await db.select({ id: physicalInventoryItem.id, status: physicalInventoryItem.inventoryStatus }).from(physicalInventoryItem).where(eq(physicalInventoryItem.id, quarantinedId)).limit(1);
  if (quarantinedItem?.status !== 'quarantined') {
    await db.update(physicalInventoryItem).set({ storageLocationId: quarantine!.id, updatedAt: new Date() }).where(eq(physicalInventoryItem.id, quarantinedId));
    await changePhysicalInventoryStatus({ itemId: quarantinedId, status: 'quarantined', actorSubject: 'development-seed', reason: 'Демонстрационный карантин' });
  }
}
