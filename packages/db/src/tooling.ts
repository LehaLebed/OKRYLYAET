import { and, asc, desc, eq, ilike, isNull, ne, or, sql } from 'drizzle-orm';
import { productionToolEligibility } from '@okrylyaet/domain/production';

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
  'created',
  'activated',
  'replaced',
  'archived',
  'scheduled_maintenance',
  'repair',
  'polishing',
  'cleaning',
  'diagnostics',
  'shot_increment',
] as const;

export const toolMaintenanceTypes = [
  'scheduled_maintenance',
  'repair',
  'polishing',
  'cleaning',
  'diagnostics',
] as const;

export type ToolLifecycleEventType = (typeof toolLifecycleEventTypes)[number];
export type ToolMaintenanceType = (typeof toolMaintenanceTypes)[number];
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
  purchasePriceMinor: number | null;
  purchasedAt: string | null;
  serviceInterval: number | null;
  status: Exclude<ToolStatus, 'archived'>;
  storageLocation: string | null;
  variantIds: string[];
  version: number;
};

export type ToolLifecycleAudit = {
  idempotencyKey: string;
  occurredOn: string;
  recordedBySubject: string;
};

export type ToolListInput = {
  attention?: ToolAttentionFilter;
  productId?: string;
  query?: string;
  status?: ToolStatus | 'all';
};

export type ToolActivationInput = ToolLifecycleAudit & {
  productId: string;
  productVariantId: string;
  replacementToolId: string;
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
const activeToolCondition = sql`EXISTS (
  SELECT 1
  FROM product_variant_mold active_link
  WHERE active_link.mold_id = ${tool.id}
    AND active_link.active = true
    AND active_link.archived_at IS NULL
)`;
const relatedProductNames = sql<string>`COALESCE((
  SELECT string_agg(DISTINCT related_product.public_name, ', ' ORDER BY related_product.public_name)
  FROM product_variant_mold related_link
  JOIN product_variant related_variant ON related_variant.id = related_link.product_variant_id
  JOIN product related_product ON related_product.id = related_variant.product_id
  WHERE related_link.mold_id = ${tool.id}
    AND related_link.archived_at IS NULL
), 'Не связана')`;

export async function listTools(input: ToolListInput = {}) {
  const query = input.query?.trim();
  const conditions = [
    input.status && input.status !== 'all'
      ? eq(tool.status, input.status)
      : ne(tool.status, 'archived'),
    input.productId
      ? sql`EXISTS (
          SELECT 1
          FROM product_variant_mold filtered_link
          JOIN product_variant filtered_variant
            ON filtered_variant.id = filtered_link.product_variant_id
          WHERE filtered_link.mold_id = ${tool.id}
            AND filtered_link.archived_at IS NULL
            AND filtered_variant.product_id = ${input.productId}
        )`
      : undefined,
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
          sql`EXISTS (
            SELECT 1
            FROM product_variant_mold search_link
            JOIN product_variant search_variant
              ON search_variant.id = search_link.product_variant_id
            JOIN product search_product ON search_product.id = search_variant.product_id
            WHERE search_link.mold_id = ${tool.id}
              AND search_link.archived_at IS NULL
              AND (
                search_product.public_name ILIKE ${`%${query}%`}
                OR search_variant.sku ILIKE ${`%${query}%`}
              )
          )`,
        )
      : undefined,
  ].filter(Boolean);

  return database()
    .select({
      active: sql<boolean>`${activeToolCondition}`,
      archivedAt: tool.archivedAt,
      currentShots: tool.currentShots,
      id: tool.id,
      internalNumber: tool.internalNumber,
      maxShots: tool.maxShots,
      name: tool.name,
      nextServiceAtShots: tool.nextServiceAtShots,
      productName: relatedProductNames,
      serviceInterval: tool.serviceInterval,
      status: sql<ToolStatus>`${tool.status}`,
      updatedAt: tool.updatedAt,
      version: tool.version,
    })
    .from(tool)
    .where(and(...conditions))
    .orderBy(desc(tool.updatedAt), asc(tool.internalNumber));
}

export async function toolDashboardSummary() {
  const db = database();
  const [records, activeLinks, variants] = await Promise.all([
    db
      .select({
        currentShots: tool.currentShots,
        id: tool.id,
        maxShots: tool.maxShots,
        nextServiceAtShots: tool.nextServiceAtShots,
        status: sql<ToolStatus>`${tool.status}`,
      })
      .from(tool),
    db
      .select({
        moldId: productVariantMold.moldId,
        productVariantId: productVariantMold.productVariantId,
      })
      .from(productVariantMold)
      .where(and(eq(productVariantMold.active, true), isNull(productVariantMold.archivedAt))),
    db
      .select({ id: productVariant.id })
      .from(productVariant)
      .innerJoin(product, eq(productVariant.productId, product.id))
      .where(
        and(
          eq(productVariant.active, true),
          isNull(productVariant.archivedAt),
          isNull(product.archivedAt),
        ),
      ),
  ]);

  const activeToolIds = new Set(activeLinks.map((link) => link.moldId));
  const activeVariantIds = new Set(activeLinks.map((link) => link.productVariantId));
  const summary = {
    activeTools: activeToolIds.size,
    archived: 0,
    inRepair: 0,
    lowResource: 0,
    productsWithoutActiveTool: variants.filter((variant) => !activeVariantIds.has(variant.id)).length,
    requiresService: 0,
    total: records.filter((record) => record.status !== 'archived').length,
    unused: 0,
  };

  for (const record of records) {
    if (record.status === 'archived') {
      summary.archived += 1;
      continue;
    }
    if (!activeToolIds.has(record.id)) summary.unused += 1;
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
  }

  return summary;
}

export async function listToolProducts() {
  const rows = await database()
    .select({
      id: product.id,
      name: product.publicName,
      side: productVariant.side,
      sku: productVariant.sku,
      variantId: productVariant.id,
    })
    .from(product)
    .innerJoin(productVariant, eq(productVariant.productId, product.id))
    .where(
      and(
        isNull(product.archivedAt),
        isNull(productVariant.archivedAt),
        eq(productVariant.active, true),
      ),
    )
    .orderBy(asc(product.publicName), asc(productVariant.side), asc(productVariant.sku));

  return rows.reduce<Array<{
    id: string;
    name: string;
    variants: Array<{ id: string; side: string; sku: string }>;
  }>>((products, row) => {
    let productRecord = products.find((item) => item.id === row.id);
    if (!productRecord) {
      productRecord = { id: row.id, name: row.name, variants: [] };
      products.push(productRecord);
    }
    productRecord.variants.push({ id: row.variantId, side: row.side, sku: row.sku });
    return products;
  }, []);
}

/**
 * Public Tooling read contract for Production. Consumers do not need to know
 * how active compatibility and serviceability are stored.
 */
export async function listProductionToolSelections(
  input: { productVariantId?: string } = {},
) {
  const rows = await database()
    .select({
      active: productVariantMold.active,
      archivedAt: tool.archivedAt,
      currentShots: tool.currentShots,
      nextServiceAtShots: tool.nextServiceAtShots,
      productId: product.id,
      productName: product.publicName,
      side: productVariant.side,
      sku: productVariant.sku,
      status: tool.status,
      toolId: tool.id,
      toolInternalNumber: tool.internalNumber,
      toolName: tool.name,
      variantId: productVariant.id,
    })
    .from(productVariant)
    .innerJoin(product, eq(productVariant.productId, product.id))
    .leftJoin(
      productVariantMold,
      and(
        eq(productVariantMold.productVariantId, productVariant.id),
        eq(productVariantMold.active, true),
        isNull(productVariantMold.archivedAt),
      ),
    )
    .leftJoin(tool, eq(productVariantMold.moldId, tool.id))
    .where(
      and(
        eq(productVariant.active, true),
        isNull(productVariant.archivedAt),
        isNull(product.archivedAt),
        input.productVariantId
          ? eq(productVariant.id, input.productVariantId)
          : undefined,
      ),
    )
    .orderBy(asc(product.publicName), asc(productVariant.side), asc(productVariant.sku));

  return rows.map((row) => {
    if (
      !row.toolId ||
      !row.toolInternalNumber ||
      !row.toolName ||
      !row.status ||
      row.currentShots === null
    ) {
      return {
        eligible: false as const,
        productId: row.productId,
        productName: row.productName,
        reason: 'inactive' as const,
        side: row.side,
        sku: row.sku,
        tool: null,
        variantId: row.variantId,
      };
    }

    const eligibility = productionToolEligibility({
      active: row.active === true,
      archivedAt: row.archivedAt,
      currentShots: row.currentShots,
      nextServiceAtShots: row.nextServiceAtShots,
      status: row.status,
    });

    return {
      eligible: eligibility.eligible,
      productId: row.productId,
      productName: row.productName,
      reason: eligibility.eligible ? null : eligibility.reason,
      side: row.side,
      sku: row.sku,
      tool: {
        id: row.toolId,
        internalNumber: row.toolInternalNumber,
        name: row.toolName,
      },
      variantId: row.variantId,
    };
  });
}

export async function resolveProductionToolSelection(
  productVariantId: string,
  toolId: string,
) {
  const selections = await listProductionToolSelections({ productVariantId });
  return (
    selections.find(
      (selection) =>
        selection.variantId === productVariantId && selection.tool?.id === toolId,
    ) ?? null
  );
}

export async function resolveTool(toolId: string) {
  const db = database();
  const [record] = await db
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
      purchasePriceMinor: tool.purchasePriceMinor,
      purchasedAt: tool.purchasedAt,
      serviceInterval: tool.serviceInterval,
      status: sql<ToolStatus>`${tool.status}`,
      storageLocation: tool.storageLocation,
      updatedAt: tool.updatedAt,
      version: tool.version,
    })
    .from(tool)
    .where(eq(tool.id, toolId))
    .limit(1);

  if (!record) return null;

  const [relatedVariants, events] = await Promise.all([
    db
      .select({
        active: productVariantMold.active,
        productId: product.id,
        productName: product.publicName,
        side: productVariant.side,
        sku: productVariant.sku,
        variantId: productVariant.id,
      })
      .from(productVariantMold)
      .innerJoin(productVariant, eq(productVariantMold.productVariantId, productVariant.id))
      .innerJoin(product, eq(productVariant.productId, product.id))
      .where(
        and(
          eq(productVariantMold.moldId, record.id),
          isNull(productVariantMold.archivedAt),
        ),
      )
      .orderBy(asc(product.publicName), asc(productVariant.side)),
    db
      .select({
        comment: toolLifecycleEvent.comment,
        createdAt: toolLifecycleEvent.createdAt,
        eventType: sql<ToolLifecycleEventType>`${toolLifecycleEvent.eventType}`,
        id: toolLifecycleEvent.id,
        occurredOn: toolLifecycleEvent.occurredOn,
        performedBy: toolLifecycleEvent.performedBy,
        productName: sql<string | null>`(
          SELECT event_product.public_name
          FROM product_variant event_variant
          JOIN product event_product ON event_product.id = event_variant.product_id
          WHERE event_variant.id = ${toolLifecycleEvent.productVariantId}
        )`,
        productVariantId: toolLifecycleEvent.productVariantId,
        recordedBySubject: toolLifecycleEvent.recordedBySubject,
        relatedToolId: toolLifecycleEvent.relatedToolId,
        relatedToolName: sql<string | null>`(
          SELECT related_mold.name
          FROM mold related_mold
          WHERE related_mold.id = ${toolLifecycleEvent.relatedToolId}
        )`,
        shotCountAtEvent: toolLifecycleEvent.shotCountAtEvent,
        shotDelta: toolLifecycleEvent.shotDelta,
        variantSku: sql<string | null>`(
          SELECT event_variant.sku
          FROM product_variant event_variant
          WHERE event_variant.id = ${toolLifecycleEvent.productVariantId}
        )`,
      })
      .from(toolLifecycleEvent)
      .where(eq(toolLifecycleEvent.toolId, record.id))
      .orderBy(desc(toolLifecycleEvent.occurredOn), desc(toolLifecycleEvent.createdAt)),
  ]);

  return { ...record, events, relatedVariants };
}

export async function resolveProductTooling(productId: string) {
  const variants = await database()
    .select({
      id: productVariant.id,
      side: productVariant.side,
      sku: productVariant.sku,
    })
    .from(productVariant)
    .where(
      and(
        eq(productVariant.productId, productId),
        eq(productVariant.active, true),
        isNull(productVariant.archivedAt),
      ),
    )
    .orderBy(asc(productVariant.side), asc(productVariant.sku));

  const links = await database()
    .select({
      active: productVariantMold.active,
      currentShots: tool.currentShots,
      internalNumber: tool.internalNumber,
      maxShots: tool.maxShots,
      name: tool.name,
      nextServiceAtShots: tool.nextServiceAtShots,
      serviceInterval: tool.serviceInterval,
      status: sql<ToolStatus>`${tool.status}`,
      toolId: tool.id,
      variantId: productVariantMold.productVariantId,
      version: tool.version,
    })
    .from(productVariantMold)
    .innerJoin(tool, eq(productVariantMold.moldId, tool.id))
    .innerJoin(productVariant, eq(productVariantMold.productVariantId, productVariant.id))
    .where(
      and(
        eq(productVariant.productId, productId),
        isNull(productVariantMold.archivedAt),
      ),
    )
    .orderBy(asc(productVariant.side), desc(tool.version), asc(tool.internalNumber));

  return variants.map((variant) => ({
    ...variant,
    tools: links.filter((link) => link.variantId === variant.id),
  }));
}

async function resolveVariantsForWrite(
  transaction: Parameters<Parameters<ReturnType<typeof database>['transaction']>[0]>[0],
  variantIds: string[],
) {
  const uniqueVariantIds = [...new Set(variantIds)];
  if (!uniqueVariantIds.length) return [];
  const variants = await transaction
    .select({ id: productVariant.id, productId: productVariant.productId })
    .from(productVariant)
    .innerJoin(product, eq(productVariant.productId, product.id))
    .where(
      and(
        sql`${productVariant.id} IN (${sql.join(uniqueVariantIds.map((id) => sql`${id}`), sql`, `)})`,
        eq(productVariant.active, true),
        isNull(productVariant.archivedAt),
        isNull(product.archivedAt),
      ),
    );
  if (variants.length !== uniqueVariantIds.length) {
    throw new Error('One or more product variants are unavailable.');
  }
  return variants;
}

export async function createTool(input: ToolWriteInput, audit: ToolLifecycleAudit) {
  return database().transaction(async (transaction) => {
    const variants = await resolveVariantsForWrite(transaction, input.variantIds);
    const nextServiceAtShots = calculateNextServiceThreshold({
      currentShots: input.currentShots,
      nextServiceAtShots: input.nextServiceAtShots,
      serviceInterval: input.serviceInterval,
    });
    const { variantIds: _variantIds, ...toolInput } = input;
    const [created] = await transaction
      .insert(tool)
      .values({
        ...toolInput,
        nextServiceAtShots,
        productId: variants[0]?.productId ?? null,
      })
      .returning({ id: tool.id });
    if (!created) throw new Error('Tool record was not created.');

    if (variants.length) {
      await transaction.insert(productVariantMold).values(
        variants.map((variant) => ({
          active: false,
          moldId: created.id,
          productVariantId: variant.id,
        })),
      );
    }
    await transaction.insert(toolLifecycleEvent).values({
      eventType: 'created',
      idempotencyKey: audit.idempotencyKey,
      occurredOn: audit.occurredOn,
      recordedBySubject: audit.recordedBySubject,
      shotCountAtEvent: input.currentShots,
      toolId: created.id,
    });
    return created;
  });
}

export async function updateTool(toolId: string, input: ToolWriteInput) {
  return database().transaction(async (transaction) => {
    const [record] = await transaction
      .select({ currentShots: tool.currentShots })
      .from(tool)
      .where(and(eq(tool.id, toolId), ne(tool.status, 'archived')))
      .for('update');
    if (!record) return null;

    const variants = await resolveVariantsForWrite(transaction, input.variantIds);
    const existingLinks = await transaction
      .select({
        active: productVariantMold.active,
        archivedAt: productVariantMold.archivedAt,
        productVariantId: productVariantMold.productVariantId,
      })
      .from(productVariantMold)
      .where(eq(productVariantMold.moldId, toolId))
      .for('update');
    const requestedIds = new Set(variants.map((variant) => variant.id));
    if (existingLinks.some((link) => link.active && !requestedIds.has(link.productVariantId))) {
      throw new Error('Active product compatibility cannot be removed.');
    }

    const { currentShots: _ignoredShotCount, variantIds: _variantIds, ...editableInput } = input;
    const nextServiceAtShots = calculateNextServiceThreshold({
      currentShots: record.currentShots,
      nextServiceAtShots: input.nextServiceAtShots,
      serviceInterval: input.serviceInterval,
    });
    const now = new Date();
    const [updated] = await transaction
      .update(tool)
      .set({
        ...editableInput,
        archivedAt: null,
        nextServiceAtShots,
        productId: variants[0]?.productId ?? null,
        updatedAt: now,
      })
      .where(eq(tool.id, toolId))
      .returning({ id: tool.id });

    for (const variant of variants) {
      const existing = existingLinks.find((link) => link.productVariantId === variant.id);
      if (existing?.archivedAt) {
        await transaction
          .update(productVariantMold)
          .set({ active: false, archivedAt: null, inactivatedAt: null, updatedAt: now })
          .where(
            and(
              eq(productVariantMold.moldId, toolId),
              eq(productVariantMold.productVariantId, variant.id),
            ),
          );
      } else if (!existing) {
        await transaction.insert(productVariantMold).values({
          active: false,
          moldId: toolId,
          productVariantId: variant.id,
        });
      }
    }

    const removedIds = existingLinks
      .filter((link) => !link.archivedAt && !requestedIds.has(link.productVariantId))
      .map((link) => link.productVariantId);
    if (removedIds.length) {
      await transaction
        .update(productVariantMold)
        .set({ archivedAt: now, inactivatedAt: now, updatedAt: now })
        .where(
          and(
            eq(productVariantMold.moldId, toolId),
            sql`${productVariantMold.productVariantId} IN (${sql.join(removedIds.map((id) => sql`${id}`), sql`, `)})`,
          ),
        );
    }
    return updated ?? null;
  });
}

export async function archiveTool(toolId: string, audit: ToolLifecycleAudit) {
  return database().transaction(async (transaction) => {
    const [record] = await transaction
      .select({ currentShots: tool.currentShots, status: tool.status })
      .from(tool)
      .where(eq(tool.id, toolId))
      .for('update');
    if (!record) return null;

    const [existingEvent] = await transaction
      .select({ id: toolLifecycleEvent.id })
      .from(toolLifecycleEvent)
      .where(
        and(
          eq(toolLifecycleEvent.toolId, toolId),
          eq(toolLifecycleEvent.idempotencyKey, audit.idempotencyKey),
        ),
      )
      .limit(1);
    if (existingEvent) return { id: toolId };
    if (record.status === 'archived') return null;

    const now = new Date();
    await transaction
      .update(productVariantMold)
      .set({ active: false, inactivatedAt: now, updatedAt: now })
      .where(
        and(
          eq(productVariantMold.moldId, toolId),
          eq(productVariantMold.active, true),
          isNull(productVariantMold.archivedAt),
        ),
      );
    const [archived] = await transaction
      .update(tool)
      .set({ archivedAt: now, status: 'archived', updatedAt: now })
      .where(eq(tool.id, toolId))
      .returning({ id: tool.id });
    await transaction.insert(toolLifecycleEvent).values({
      eventType: 'archived',
      idempotencyKey: audit.idempotencyKey,
      occurredOn: audit.occurredOn,
      recordedBySubject: audit.recordedBySubject,
      shotCountAtEvent: record.currentShots,
      toolId,
    });
    return archived ?? null;
  });
}

export async function restoreTool(toolId: string) {
  const [restored] = await database()
    .update(tool)
    .set({ archivedAt: null, status: 'draft', updatedAt: new Date() })
    .where(and(eq(tool.id, toolId), eq(tool.status, 'archived')))
    .returning({ id: tool.id });
  return restored ?? null;
}

export async function activateToolForVariant(input: ToolActivationInput) {
  return database().transaction(async (transaction) => {
    const [variant] = await transaction
      .select({ id: productVariant.id })
      .from(productVariant)
      .where(
        and(
          eq(productVariant.id, input.productVariantId),
          eq(productVariant.productId, input.productId),
          eq(productVariant.active, true),
          isNull(productVariant.archivedAt),
        ),
      )
      .for('update');
    if (!variant) throw new Error('Product variant is unavailable.');

    const links = await transaction
      .select({
        active: productVariantMold.active,
        currentShots: tool.currentShots,
        moldId: productVariantMold.moldId,
        status: sql<ToolStatus>`${tool.status}`,
      })
      .from(productVariantMold)
      .innerJoin(tool, eq(productVariantMold.moldId, tool.id))
      .where(
        and(
          eq(productVariantMold.productVariantId, input.productVariantId),
          isNull(productVariantMold.archivedAt),
        ),
      )
      .for('update');
    const replacement = links.find((link) => link.moldId === input.replacementToolId);
    if (!replacement) throw new Error('Replacement tool is not linked to the product variant.');
    if (replacement.status === 'archived') {
      throw new Error('Archived tool cannot be activated.');
    }
    if (replacement.status === 'repair') {
      throw new Error('Tool in repair cannot be activated.');
    }
    if (replacement.active) return { id: replacement.moldId };

    const current = links.find((link) => link.active);
    const now = new Date();
    if (current) {
      await transaction
        .update(productVariantMold)
        .set({ active: false, inactivatedAt: now, updatedAt: now })
        .where(
          and(
            eq(productVariantMold.productVariantId, input.productVariantId),
            eq(productVariantMold.moldId, current.moldId),
          ),
        );
    }
    await transaction
      .update(productVariantMold)
      .set({
        active: true,
        activatedAt: now,
        archivedAt: null,
        inactivatedAt: null,
        updatedAt: now,
      })
      .where(
        and(
          eq(productVariantMold.productVariantId, input.productVariantId),
          eq(productVariantMold.moldId, replacement.moldId),
        ),
      );

    if (current) {
      await transaction.insert(toolLifecycleEvent).values({
        eventType: 'replaced',
        idempotencyKey: input.idempotencyKey,
        occurredOn: input.occurredOn,
        productVariantId: input.productVariantId,
        recordedBySubject: input.recordedBySubject,
        relatedToolId: replacement.moldId,
        shotCountAtEvent: current.currentShots,
        toolId: current.moldId,
      });
    }
    await transaction.insert(toolLifecycleEvent).values({
      eventType: 'activated',
      idempotencyKey: input.idempotencyKey,
      occurredOn: input.occurredOn,
      productVariantId: input.productVariantId,
      recordedBySubject: input.recordedBySubject,
      relatedToolId: current?.moldId,
      shotCountAtEvent: replacement.currentShots,
      toolId: replacement.moldId,
    });
    return { id: replacement.moldId };
  });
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
