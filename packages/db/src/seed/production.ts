import { eq } from 'drizzle-orm';

import { database } from '../client';
import { productionJob, productVariant, tool } from '../schema';

const productionDemo = [
  {
    completedAt: null,
    completedQuantity: 0,
    internalNumber: 'PRD-DEMO-001',
    notes: 'Черновик демонстрационного выпуска.',
    quantity: 12,
    rejectedQuantity: 0,
    startedAt: null,
    status: 'draft',
  },
  {
    completedAt: null,
    completedQuantity: 8,
    internalNumber: 'PRD-DEMO-002',
    notes: 'Выпуск выполняется без автоматического изменения счётчика матрицы.',
    quantity: 20,
    rejectedQuantity: 1,
    startedAt: new Date('2026-07-29T01:00:00+10:00'),
    status: 'in_progress',
  },
  {
    completedAt: new Date('2026-07-29T04:30:00+10:00'),
    completedQuantity: 10,
    internalNumber: 'PRD-DEMO-003',
    notes: 'Завершённое демонстрационное задание.',
    quantity: 12,
    rejectedQuantity: 2,
    startedAt: new Date('2026-07-29T02:00:00+10:00'),
    status: 'completed',
  },
] as const;

export async function seedProductionFoundation() {
  const db = database();
  const [variant] = await db
    .select({ id: productVariant.id })
    .from(productVariant)
    .where(eq(productVariant.sku, 'LC100-FENDER-L'))
    .limit(1);
  const [activeTool] = await db
    .select({ id: tool.id })
    .from(tool)
    .where(eq(tool.internalNumber, 'LC100-FENDER-L-MOLD'))
    .limit(1);

  if (!variant || !activeTool) {
    throw new Error('Catalog and Tooling foundation must be seeded before Production.');
  }

  for (const demo of productionDemo) {
    await db
      .insert(productionJob)
      .values({
        ...demo,
        productVariantId: variant.id,
        toolId: activeTool.id,
      })
      .onConflictDoUpdate({
        target: productionJob.internalNumber,
        set: {
          completedAt: demo.completedAt,
          completedQuantity: demo.completedQuantity,
          notes: demo.notes,
          productVariantId: variant.id,
          quantity: demo.quantity,
          rejectedQuantity: demo.rejectedQuantity,
          startedAt: demo.startedAt,
          status: demo.status,
          toolId: activeTool.id,
          updatedAt: new Date(),
        },
      });
  }
}

export const productionDemoCount = productionDemo.length;
