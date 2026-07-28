import { and, asc, desc, eq, ilike, isNull, ne, or, sql } from 'drizzle-orm';

import { database } from './client';
import { product, productVariant, productVariantMold, tool } from './schema';

export const toolStatuses = [
  'draft',
  'production',
  'maintenance',
  'repair',
  'retired',
  'archived',
] as const;

export type ToolStatus = (typeof toolStatuses)[number];

export type ToolWriteInput = {
  currentShots: number;
  internalNumber: string;
  manufacturedAt: string | null;
  manufacturer: string | null;
  maxShots: number;
  name: string;
  nextServiceAtShots: number | null;
  notes: string | null;
  productId: string;
  purchasePriceMinor: number | null;
  purchasedAt: string | null;
  serviceInterval: number | null;
  status: Exclude<ToolStatus, 'archived'>;
  storageLocation: string | null;
  version: number;
};

export type ToolListInput = {
  productId?: string;
  query?: string;
  status?: ToolStatus | 'all';
};

export async function listTools(input: ToolListInput = {}) {
  const query = input.query?.trim();
  const conditions = [
    input.status && input.status !== 'all'
      ? eq(tool.status, input.status)
      : ne(tool.status, 'archived'),
    input.productId ? eq(tool.productId, input.productId) : undefined,
    query
      ? or(
          ilike(tool.internalNumber, `%${query}%`),
          ilike(tool.name, `%${query}%`),
          ilike(product.publicName, `%${query}%`),
        )
      : undefined,
  ].filter(Boolean);

  return database()
    .select({
      archivedAt: tool.archivedAt,
      currentShots: tool.currentShots,
      id: tool.id,
      internalNumber: tool.internalNumber,
      maxShots: tool.maxShots,
      name: tool.name,
      nextServiceAtShots: tool.nextServiceAtShots,
      productId: tool.productId,
      productName: product.publicName,
      status: sql<ToolStatus>`${tool.status}`,
      updatedAt: tool.updatedAt,
    })
    .from(tool)
    .innerJoin(product, eq(tool.productId, product.id))
    .where(and(...conditions))
    .orderBy(desc(tool.updatedAt), asc(tool.internalNumber));
}

export async function listToolProducts() {
  return database()
    .select({ id: product.id, name: product.publicName })
    .from(product)
    .where(isNull(product.archivedAt))
    .orderBy(asc(product.publicName));
}

export async function resolveTool(toolId: string) {
  const [record] = await database()
    .select({
      archivedAt: tool.archivedAt,
      createdAt: tool.createdAt,
      currentShots: tool.currentShots,
      id: tool.id,
      internalNumber: tool.internalNumber,
      manufacturedAt: tool.manufacturedAt,
      manufacturer: tool.manufacturer,
      maxShots: tool.maxShots,
      name: tool.name,
      nextServiceAtShots: tool.nextServiceAtShots,
      notes: tool.notes,
      productId: tool.productId,
      productName: product.publicName,
      purchasePriceMinor: tool.purchasePriceMinor,
      purchasedAt: tool.purchasedAt,
      serviceInterval: tool.serviceInterval,
      status: sql<ToolStatus>`${tool.status}`,
      storageLocation: tool.storageLocation,
      updatedAt: tool.updatedAt,
      version: tool.version,
    })
    .from(tool)
    .innerJoin(product, eq(tool.productId, product.id))
    .where(eq(tool.id, toolId))
    .limit(1);

  if (!record) return null;

  const relatedVariants = await database()
    .select({
      productId: product.id,
      productName: product.publicName,
      side: productVariant.side,
      sku: productVariant.sku,
    })
    .from(productVariantMold)
    .innerJoin(productVariant, eq(productVariantMold.productVariantId, productVariant.id))
    .innerJoin(product, eq(productVariant.productId, product.id))
    .where(
      and(
        eq(productVariantMold.moldId, record.id),
        eq(productVariantMold.active, true),
        isNull(productVariantMold.archivedAt),
      ),
    )
    .orderBy(asc(product.publicName), asc(productVariant.side));

  return { ...record, relatedVariants };
}

export async function createTool(input: ToolWriteInput) {
  const [created] = await database()
    .insert(tool)
    .values(input)
    .returning({ id: tool.id });
  if (!created) throw new Error('Tool record was not created.');
  return created;
}

export async function updateTool(toolId: string, input: ToolWriteInput) {
  const [updated] = await database()
    .update(tool)
    .set({ ...input, archivedAt: null, updatedAt: new Date() })
    .where(and(eq(tool.id, toolId), ne(tool.status, 'archived')))
    .returning({ id: tool.id });
  return updated ?? null;
}

export async function archiveTool(toolId: string) {
  const now = new Date();
  const [archived] = await database()
    .update(tool)
    .set({ archivedAt: now, status: 'archived', updatedAt: now })
    .where(and(eq(tool.id, toolId), ne(tool.status, 'archived')))
    .returning({ id: tool.id });
  return archived ?? null;
}

export async function restoreTool(toolId: string) {
  const [restored] = await database()
    .update(tool)
    .set({ archivedAt: null, status: 'draft', updatedAt: new Date() })
    .where(and(eq(tool.id, toolId), eq(tool.status, 'archived')))
    .returning({ id: tool.id });
  return restored ?? null;
}
