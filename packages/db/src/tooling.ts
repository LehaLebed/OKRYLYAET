import { and, asc, desc, eq, ilike, isNull, ne, or, sql } from 'drizzle-orm';

import { database } from './client';
import {
  product,
  productVariant,
  productVariantMold,
  tool,
  toolLifecycleEvent,
} from './schema';

export const toolStatuses = [
  'draft',
  'production',
  'maintenance',
  'repair',
  'retired',
  'archived',
] as const;

export type ToolStatus = (typeof toolStatuses)[number];

export const toolLifecycleEventTypes = [
  'scheduled_maintenance',
  'repair',
  'polishing',
  'cleaning',
  'diagnostics',
  'shot_increment',
] as const;

export type ToolLifecycleEventType = (typeof toolLifecycleEventTypes)[number];
export type ToolMaintenanceType = Exclude<ToolLifecycleEventType, 'shot_increment'>;
export type ToolAttentionFilter = 'all' | 'service_due' | 'repair' | 'low_resource';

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
  attention?: ToolAttentionFilter;
  productId?: string;
  query?: string;
  status?: ToolStatus | 'all';
};

export function calculateNextServiceThreshold({
  afterScheduledMaintenance = false,
  currentShots,
  nextServiceAtShots,
  serviceInterval,
}: {
  afterScheduledMaintenance?: boolean;
  currentShots: number;
  nextServiceAtShots: number | null;
  serviceInterval: number | null;
}) {
  if (serviceInterval === null) return nextServiceAtShots;
  if (nextServiceAtShots !== null && !afterScheduledMaintenance) {
    return nextServiceAtShots;
  }
  const threshold = currentShots + serviceInterval;
  if (threshold > 2_147_483_647) {
    throw new Error('Service threshold exceeds the supported integer range.');
  }
  return threshold;
}

const serviceDueCondition = sql`${tool.nextServiceAtShots} IS NOT NULL AND ${tool.currentShots} >= ${tool.nextServiceAtShots}`;
const lowResourceCondition = sql`(${tool.maxShots} - ${tool.currentShots}) * 5 < ${tool.maxShots}`;

export async function listTools(input: ToolListInput = {}) {
  const query = input.query?.trim();
  const conditions = [
    input.status && input.status !== 'all'
      ? eq(tool.status, input.status)
      : ne(tool.status, 'archived'),
    input.productId ? eq(tool.productId, input.productId) : undefined,
    input.attention === 'service_due'
      ? serviceDueCondition
      : input.attention === 'repair'
        ? eq(tool.status, 'repair')
        : input.attention === 'low_resource'
          ? lowResourceCondition
          : undefined,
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
      serviceInterval: tool.serviceInterval,
      status: sql<ToolStatus>`${tool.status}`,
      updatedAt: tool.updatedAt,
    })
    .from(tool)
    .innerJoin(product, eq(tool.productId, product.id))
    .where(and(...conditions))
    .orderBy(desc(tool.updatedAt), asc(tool.internalNumber));
}

export async function toolDashboardSummary() {
  const records = await database()
    .select({
      currentShots: tool.currentShots,
      maxShots: tool.maxShots,
      nextServiceAtShots: tool.nextServiceAtShots,
      status: sql<ToolStatus>`${tool.status}`,
    })
    .from(tool)
    .where(ne(tool.status, 'archived'));

  return records.reduce(
    (summary, record) => {
      summary.total += 1;
      if (
        record.nextServiceAtShots !== null &&
        record.currentShots >= record.nextServiceAtShots
      ) {
        summary.requiresService += 1;
      }
      if (record.status === 'repair') summary.inRepair += 1;
      if ((record.maxShots - record.currentShots) * 5 < record.maxShots) {
        summary.lowResource += 1;
      }
      return summary;
    },
    { inRepair: 0, lowResource: 0, requiresService: 0, total: 0 },
  );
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

  const [relatedVariants, events] = await Promise.all([
    database()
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
      .orderBy(asc(product.publicName), asc(productVariant.side)),
    database()
      .select({
        comment: toolLifecycleEvent.comment,
        createdAt: toolLifecycleEvent.createdAt,
        eventType: sql<ToolLifecycleEventType>`${toolLifecycleEvent.eventType}`,
        id: toolLifecycleEvent.id,
        occurredOn: toolLifecycleEvent.occurredOn,
        performedBy: toolLifecycleEvent.performedBy,
        recordedBySubject: toolLifecycleEvent.recordedBySubject,
        shotCountAtEvent: toolLifecycleEvent.shotCountAtEvent,
        shotDelta: toolLifecycleEvent.shotDelta,
      })
      .from(toolLifecycleEvent)
      .where(eq(toolLifecycleEvent.toolId, record.id))
      .orderBy(desc(toolLifecycleEvent.occurredOn), desc(toolLifecycleEvent.createdAt)),
  ]);

  return { ...record, events, relatedVariants };
}

export async function createTool(input: ToolWriteInput) {
  const nextServiceAtShots = calculateNextServiceThreshold({
    currentShots: input.currentShots,
    nextServiceAtShots: input.nextServiceAtShots,
    serviceInterval: input.serviceInterval,
  });
  const [created] = await database()
    .insert(tool)
    .values({ ...input, nextServiceAtShots })
    .returning({ id: tool.id });
  if (!created) throw new Error('Tool record was not created.');
  return created;
}

export async function updateTool(toolId: string, input: ToolWriteInput) {
  return database().transaction(async (transaction) => {
    const [record] = await transaction
      .select({ currentShots: tool.currentShots })
      .from(tool)
      .where(and(eq(tool.id, toolId), ne(tool.status, 'archived')))
      .for('update');
    if (!record) return null;

    const { currentShots: _ignoredShotCount, ...editableInput } = input;
    const nextServiceAtShots = calculateNextServiceThreshold({
      currentShots: record.currentShots,
      nextServiceAtShots: input.nextServiceAtShots,
      serviceInterval: input.serviceInterval,
    });
    const [updated] = await transaction
      .update(tool)
      .set({
        ...editableInput,
        archivedAt: null,
        nextServiceAtShots,
        updatedAt: new Date(),
      })
      .where(eq(tool.id, toolId))
      .returning({ id: tool.id });
    return updated ?? null;
  });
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

export type ToolMaintenanceInput = {
  comment: string | null;
  idempotencyKey: string;
  occurredOn: string;
  performedBy: string;
  recordedBySubject: string;
  shotCountAtEvent: number;
  type: ToolMaintenanceType;
};

export async function addToolMaintenance(toolId: string, input: ToolMaintenanceInput) {
  return database().transaction(async (transaction) => {
    const [record] = await transaction
      .select({
        currentShots: tool.currentShots,
        nextServiceAtShots: tool.nextServiceAtShots,
        serviceInterval: tool.serviceInterval,
      })
      .from(tool)
      .where(and(eq(tool.id, toolId), ne(tool.status, 'archived')))
      .for('update');
    if (!record) return null;
    if (input.shotCountAtEvent > record.currentShots) {
      throw new Error('Maintenance shot count cannot exceed current counter.');
    }

    const [existing] = await transaction
      .select({
        id: toolLifecycleEvent.id,
        shotCountAtEvent: toolLifecycleEvent.shotCountAtEvent,
      })
      .from(toolLifecycleEvent)
      .where(
        and(
          eq(toolLifecycleEvent.toolId, toolId),
          eq(toolLifecycleEvent.idempotencyKey, input.idempotencyKey),
        ),
      )
      .limit(1);
    if (existing) return existing;

    const [event] = await transaction
      .insert(toolLifecycleEvent)
      .values({
        comment: input.comment,
        eventType: input.type,
        idempotencyKey: input.idempotencyKey,
        occurredOn: input.occurredOn,
        performedBy: input.performedBy,
        recordedBySubject: input.recordedBySubject,
        shotCountAtEvent: input.shotCountAtEvent,
        toolId,
      })
      .returning({
        id: toolLifecycleEvent.id,
        shotCountAtEvent: toolLifecycleEvent.shotCountAtEvent,
      });

    const nextServiceAtShots = calculateNextServiceThreshold({
      afterScheduledMaintenance: input.type === 'scheduled_maintenance',
      currentShots: input.shotCountAtEvent,
      nextServiceAtShots: record.nextServiceAtShots,
      serviceInterval: record.serviceInterval,
    });
    await transaction
      .update(tool)
      .set({ nextServiceAtShots, updatedAt: new Date() })
      .where(eq(tool.id, toolId));

    return event ?? null;
  });
}

export type ToolShotIncrementInput = {
  idempotencyKey: string;
  occurredOn: string;
  quantity: number;
  recordedBySubject: string;
};

export async function incrementToolShots(toolId: string, input: ToolShotIncrementInput) {
  return database().transaction(async (transaction) => {
    const [record] = await transaction
      .select({ currentShots: tool.currentShots })
      .from(tool)
      .where(and(eq(tool.id, toolId), ne(tool.status, 'archived')))
      .for('update');
    if (!record) return null;

    const [existing] = await transaction
      .select({
        id: toolLifecycleEvent.id,
        shotCountAtEvent: toolLifecycleEvent.shotCountAtEvent,
      })
      .from(toolLifecycleEvent)
      .where(
        and(
          eq(toolLifecycleEvent.toolId, toolId),
          eq(toolLifecycleEvent.idempotencyKey, input.idempotencyKey),
        ),
      )
      .limit(1);
    if (existing) return existing;

    const nextShotCount = record.currentShots + input.quantity;
    if (nextShotCount > 2_147_483_647) {
      throw new Error('Shot counter exceeds the supported integer range.');
    }

    await transaction
      .update(tool)
      .set({ currentShots: nextShotCount, updatedAt: new Date() })
      .where(eq(tool.id, toolId));
    const [event] = await transaction
      .insert(toolLifecycleEvent)
      .values({
        eventType: 'shot_increment',
        idempotencyKey: input.idempotencyKey,
        occurredOn: input.occurredOn,
        recordedBySubject: input.recordedBySubject,
        shotCountAtEvent: nextShotCount,
        shotDelta: input.quantity,
        toolId,
      })
      .returning({
        id: toolLifecycleEvent.id,
        shotCountAtEvent: toolLifecycleEvent.shotCountAtEvent,
      });
    return event ?? null;
  });
}
