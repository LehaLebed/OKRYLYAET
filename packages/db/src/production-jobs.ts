import { asc, desc, eq, isNull } from 'drizzle-orm';

import { database } from './client';
import {
  manufacturer,
  product,
  productVariant,
  productionGroup,
  productionJob,
  productionJobEvent,
  productionJobOperation,
  productionJobQualityInspection,
  productionStageDefinition,
  productionStageTransition,
  physicalInventoryItem,
  vehicleBody,
  vehicleModel,
} from './schema';

export type ProductionJobSnapshot = {
  execution?: string;
  selections?: string[];
  customerNotes?: string | null;
  managerNotes?: string | null;
};

function asSnapshot(value: unknown): ProductionJobSnapshot {
  return value && typeof value === 'object' ? value as ProductionJobSnapshot : {};
}

export async function listProductionBoard() {
  const db = database();
  const [stages, jobs, operations] = await Promise.all([
    db.select({ id: productionStageDefinition.id, code: productionStageDefinition.code, title: productionStageDefinition.title, sortOrder: productionStageDefinition.sortOrder, terminal: productionStageDefinition.terminal }).from(productionStageDefinition).where(isNull(productionStageDefinition.archivedAt)).orderBy(asc(productionStageDefinition.sortOrder)),
    db.select({ id: productionJob.id, code: productionJob.code, stageCode: productionStageDefinition.code, stageTitle: productionStageDefinition.title, priority: productionJob.priority, plannedCompletionAt: productionJob.plannedCompletionAt, assignedWorkerSubject: productionJob.assignedWorkerSubject, configurationSnapshot: productionJob.configurationSnapshot, createdAt: productionJob.createdAt, completedAt: productionJob.completedAt, warehouseStatus: productionJob.warehouseStatus, inventoryItemId: physicalInventoryItem.id, inventoryNumber: physicalInventoryItem.inventoryNumber, product: product.publicName, side: productVariant.side, vehicleBody: vehicleBody.code, vehicleModel: vehicleModel.name, manufacturer: manufacturer.name, groupTitle: productionGroup.title }).from(productionJob).innerJoin(productionStageDefinition, eq(productionJob.currentStageDefinitionId, productionStageDefinition.id)).innerJoin(productVariant, eq(productionJob.productVariantId, productVariant.id)).innerJoin(product, eq(productVariant.productId, product.id)).leftJoin(vehicleBody, eq(productionJob.vehicleBodyId, vehicleBody.id)).leftJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).leftJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id)).leftJoin(productionGroup, eq(productionJob.productionGroupId, productionGroup.id)).leftJoin(physicalInventoryItem, eq(physicalInventoryItem.productionJobId, productionJob.id)).orderBy(asc(productionStageDefinition.sortOrder), asc(productionJob.createdAt)),
    db.select({ productionJobId: productionJobOperation.productionJobId, title: productionJobOperation.titleSnapshot, status: productionJobOperation.status, sequence: productionJobOperation.sequence }).from(productionJobOperation).orderBy(asc(productionJobOperation.sequence)),
  ]);
  const operationByJob = new Map<string, { title: string; status: string }>();
  for (const operation of operations) if (!operationByJob.has(operation.productionJobId) && operation.status !== 'completed') operationByJob.set(operation.productionJobId, operation);
  const normalizedJobs = jobs.map((job) => ({ ...job, snapshot: asSnapshot(job.configurationSnapshot), currentOperation: operationByJob.get(job.id)?.title ?? 'Нет активной операции' }));
  const completed = normalizedJobs.filter((job) => job.stageCode === 'completed').length;
  const today = normalizedJobs.filter((job) => job.stageCode !== 'completed').length;
  const inProgress = normalizedJobs.filter((job) => !['new', 'scheduled', 'completed'].includes(job.stageCode)).length;
  const qcWaiting = normalizedJobs.filter((job) => job.stageCode === 'quality_control').length;
  const readyToShip = normalizedJobs.filter((job) => ['warehouse', 'completed'].includes(job.stageCode)).length;
  const delayed = normalizedJobs.filter((job) => job.plannedCompletionAt && job.plannedCompletionAt < new Date() && job.stageCode !== 'completed').length;
  return { stages, jobs: normalizedJobs, kpis: { today, inProgress, qcWaiting, readyToShip, delayed, completed } };
}

export async function getProductionJobWorkspace(jobId: string) {
  const db = database();
  const [job] = await db.select({ id: productionJob.id, code: productionJob.code, currentStageDefinitionId: productionJob.currentStageDefinitionId, priority: productionJob.priority, warehouseStatus: productionJob.warehouseStatus, assignedWorkerSubject: productionJob.assignedWorkerSubject, plannedCompletionAt: productionJob.plannedCompletionAt, startedAt: productionJob.startedAt, completedAt: productionJob.completedAt, createdAt: productionJob.createdAt, configurationSnapshot: productionJob.configurationSnapshot, stageCode: productionStageDefinition.code, stageTitle: productionStageDefinition.title, product: product.publicName, side: productVariant.side, vehicleBody: vehicleBody.code, vehicleModel: vehicleModel.name, manufacturer: manufacturer.name, groupId: productionGroup.id, groupTitle: productionGroup.title }).from(productionJob).innerJoin(productionStageDefinition, eq(productionJob.currentStageDefinitionId, productionStageDefinition.id)).innerJoin(productVariant, eq(productionJob.productVariantId, productVariant.id)).innerJoin(product, eq(productVariant.productId, product.id)).leftJoin(vehicleBody, eq(productionJob.vehicleBodyId, vehicleBody.id)).leftJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).leftJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id)).leftJoin(productionGroup, eq(productionJob.productionGroupId, productionGroup.id)).where(eq(productionJob.id, jobId)).limit(1);
  if (!job) return null;
  const [operations, events, quality, nextCommands, inventory] = await Promise.all([
    db.select({ id: productionJobOperation.id, sequence: productionJobOperation.sequence, title: productionJobOperation.titleSnapshot, instruction: productionJobOperation.instructionSnapshot, stageCode: productionJobOperation.stageCodeSnapshot, status: productionJobOperation.status, irreversible: productionJobOperation.irreversibleOnCompletion, startedAt: productionJobOperation.startedAt, completedAt: productionJobOperation.completedAt, worker: productionJobOperation.workerSubject, note: productionJobOperation.note }).from(productionJobOperation).where(eq(productionJobOperation.productionJobId, job.id)).orderBy(asc(productionJobOperation.sequence)),
    db.select({ id: productionJobEvent.id, type: productionJobEvent.eventType, occurredAt: productionJobEvent.occurredAt, actor: productionJobEvent.actorSubject, payload: productionJobEvent.payload }).from(productionJobEvent).where(eq(productionJobEvent.productionJobId, job.id)).orderBy(desc(productionJobEvent.occurredAt)),
    db.select({ id: productionJobQualityInspection.id, result: productionJobQualityInspection.result, inspectedAt: productionJobQualityInspection.inspectedAt, inspector: productionJobQualityInspection.inspectorSubject, comment: productionJobQualityInspection.comment }).from(productionJobQualityInspection).where(eq(productionJobQualityInspection.productionJobId, job.id)).orderBy(desc(productionJobQualityInspection.createdAt)),
    db.select({ id: productionStageTransition.id, code: productionStageTransition.commandCode, label: productionStageTransition.commandLabel, requiresNote: productionStageTransition.requiresNote }).from(productionStageTransition).where(eq(productionStageTransition.fromStageDefinitionId, job.currentStageDefinitionId)).orderBy(asc(productionStageTransition.sortOrder)),
    db.select({ id: physicalInventoryItem.id, inventoryNumber: physicalInventoryItem.inventoryNumber }).from(physicalInventoryItem).where(eq(physicalInventoryItem.productionJobId, job.id)).limit(1),
  ]);
  const receivedItem = inventory[0] ?? null;
  const receiptEligible = !receivedItem && ['warehouse', 'completed'].includes(job.stageCode) && quality[0]?.result === 'approved';
  return { ...job, snapshot: asSnapshot(job.configurationSnapshot), operations, events, quality, nextCommands, receivedItem, receiptEligible };
}
