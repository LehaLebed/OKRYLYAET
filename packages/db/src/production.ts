import {
  transitionProductionJobLifecycle,
  type ProductionJobStatus,
} from '@okrylyaet/domain/production';
import { and, asc, desc, eq, ilike, or, sql } from 'drizzle-orm';

import { database } from './client';
import { product, productionJob, productVariant, tool } from './schema';
import {
  listProductionToolSelections,
  resolveProductionToolSelection,
} from './tooling';

export type ProductionJobWriteInput = {
  internalNumber: string;
  notes: string | null;
  productVariantId: string;
  quantity: number;
  toolId: string;
};

export type ProductionJobListInput = {
  productId?: string;
  query?: string;
  sort?: 'newest' | 'oldest';
  status?: ProductionJobStatus | 'all';
};

export async function listProductionJobs(input: ProductionJobListInput = {}) {
  const query = input.query?.trim();
  const conditions = [
    input.status && input.status !== 'all'
      ? eq(productionJob.status, input.status)
      : undefined,
    input.productId ? eq(product.id, input.productId) : undefined,
    query
      ? or(
          ilike(productionJob.internalNumber, `%${query}%`),
          ilike(product.publicName, `%${query}%`),
          ilike(productVariant.sku, `%${query}%`),
          ilike(tool.internalNumber, `%${query}%`),
          ilike(tool.name, `%${query}%`),
        )
      : undefined,
  ].filter(Boolean);

  return database()
    .select({
      completedAt: productionJob.completedAt,
      completedQuantity: productionJob.completedQuantity,
      createdAt: productionJob.createdAt,
      id: productionJob.id,
      internalNumber: productionJob.internalNumber,
      notes: productionJob.notes,
      productId: product.id,
      productName: product.publicName,
      productSide: productVariant.side,
      productSku: productVariant.sku,
      productVariantId: productionJob.productVariantId,
      quantity: productionJob.quantity,
      rejectedQuantity: productionJob.rejectedQuantity,
      startedAt: productionJob.startedAt,
      status: sql<ProductionJobStatus>`${productionJob.status}`,
      toolId: productionJob.toolId,
      toolInternalNumber: tool.internalNumber,
      toolName: tool.name,
      updatedAt: productionJob.updatedAt,
    })
    .from(productionJob)
    .innerJoin(productVariant, eq(productionJob.productVariantId, productVariant.id))
    .innerJoin(product, eq(productVariant.productId, product.id))
    .innerJoin(tool, eq(productionJob.toolId, tool.id))
    .where(and(...conditions))
    .orderBy(
      input.sort === 'oldest'
        ? asc(productionJob.createdAt)
        : desc(productionJob.createdAt),
      asc(productionJob.internalNumber),
    );
}

export async function resolveProductionJob(productionJobId: string) {
  const records = await database()
    .select({
      completedAt: productionJob.completedAt,
      completedQuantity: productionJob.completedQuantity,
      createdAt: productionJob.createdAt,
      id: productionJob.id,
      internalNumber: productionJob.internalNumber,
      notes: productionJob.notes,
      productId: product.id,
      productName: product.publicName,
      productSide: productVariant.side,
      productSku: productVariant.sku,
      productVariantId: productionJob.productVariantId,
      quantity: productionJob.quantity,
      rejectedQuantity: productionJob.rejectedQuantity,
      startedAt: productionJob.startedAt,
      status: sql<ProductionJobStatus>`${productionJob.status}`,
      toolId: productionJob.toolId,
      toolInternalNumber: tool.internalNumber,
      toolName: tool.name,
      updatedAt: productionJob.updatedAt,
    })
    .from(productionJob)
    .innerJoin(productVariant, eq(productionJob.productVariantId, productVariant.id))
    .innerJoin(product, eq(productVariant.productId, product.id))
    .innerJoin(tool, eq(productionJob.toolId, tool.id))
    .where(eq(productionJob.id, productionJobId))
    .limit(1);

  return records[0] ?? null;
}

export async function productionJobDashboardSummary() {
  const records = await database()
    .select({ status: sql<ProductionJobStatus>`${productionJob.status}` })
    .from(productionJob);

  return {
    awaitingStart: records.filter((record) => record.status === 'ready').length,
    cancelled: records.filter((record) => record.status === 'cancelled').length,
    completed: records.filter((record) => record.status === 'completed').length,
    inProgress: records.filter((record) => record.status === 'in_progress').length,
    total: records.length,
  };
}

export async function listProductionProducts() {
  const selections = await listProductionToolSelections();
  return selections.reduce<Array<{ id: string; name: string }>>((products, selection) => {
    if (!products.some((record) => record.id === selection.productId)) {
      products.push({ id: selection.productId, name: selection.productName });
    }
    return products;
  }, []);
}

export async function createProductionJob(input: ProductionJobWriteInput) {
  const selection = await resolveProductionToolSelection(
    input.productVariantId,
    input.toolId,
  );
  if (!selection?.eligible) {
    const error = new Error('Production tool is unavailable.');
    Object.assign(error, { reason: selection?.reason ?? 'inactive' });
    throw error;
  }

  const [created] = await database()
    .insert(productionJob)
    .values({ ...input, status: 'draft' })
    .returning({ id: productionJob.id });
  return created;
}

export async function transitionProductionJob(
  productionJobId: string,
  nextStatus: ProductionJobStatus,
) {
  return database().transaction(async (transaction) => {
    const [record] = await transaction
      .select({
        startedAt: productionJob.startedAt,
        status: sql<ProductionJobStatus>`${productionJob.status}`,
      })
      .from(productionJob)
      .where(eq(productionJob.id, productionJobId))
      .for('update')
      .limit(1);

    if (!record) return null;
    const now = new Date();
    const lifecycle = transitionProductionJobLifecycle(record, nextStatus, now);
    const [updated] = await transaction
      .update(productionJob)
      .set({
        ...lifecycle,
        updatedAt: now,
      })
      .where(eq(productionJob.id, productionJobId))
      .returning({
        completedAt: productionJob.completedAt,
        id: productionJob.id,
        startedAt: productionJob.startedAt,
        status: productionJob.status,
      });

    return updated;
  });
}
