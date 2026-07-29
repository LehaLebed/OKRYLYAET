import { eq } from 'drizzle-orm';

import { database } from '../client';
import {
  product,
  productVariant,
  productVariantMold,
  tool,
  toolLifecycleEvent,
} from '../schema';

const toolingDemo = [
  {
    active: true,
    activationEventKey: '550e8400-e29b-41d4-a716-446655440011',
    createdEventKey: '550e8400-e29b-41d4-a716-446655440001',
    currentShots: 620,
    internalNumber: 'LC100-FENDER-L-MOLD',
    maxShots: 2_000,
    name: 'Land Cruiser 100: левое крыло',
    nextServiceAtShots: 1_000,
    serviceInterval: 500,
    status: 'production',
    storageLocation: 'Стеллаж М-01',
    variantSku: 'LC100-FENDER-L',
    version: 1,
  },
  {
    active: true,
    activationEventKey: '550e8400-e29b-41d4-a716-446655440012',
    createdEventKey: '550e8400-e29b-41d4-a716-446655440002',
    currentShots: 1_680,
    internalNumber: 'LC100-FENDER-R-MOLD',
    maxShots: 2_000,
    name: 'Land Cruiser 100: правое крыло',
    nextServiceAtShots: 1_500,
    serviceInterval: 500,
    status: 'maintenance',
    storageLocation: 'Стеллаж М-02',
    variantSku: 'LC100-FENDER-R',
    version: 1,
  },
  {
    active: false,
    activationEventKey: '550e8400-e29b-41d4-a716-446655440013',
    createdEventKey: '550e8400-e29b-41d4-a716-446655440003',
    currentShots: 1_020,
    internalNumber: 'LC100-FENDER-L-MOLD-V2',
    maxShots: 1_000,
    name: 'Land Cruiser 100: резервная матрица левого крыла',
    nextServiceAtShots: 1_000,
    serviceInterval: 250,
    status: 'repair',
    storageLocation: 'Зона осмотра',
    variantSku: 'LC100-FENDER-L',
    version: 2,
  },
] as const;

export async function seedToolingFoundation() {
  const db = database();
  const [productRecord] = await db
    .select({ id: product.id })
    .from(product)
    .where(eq(product.internalName, 'LC100 front fender'))
    .limit(1);

  if (!productRecord) {
    throw new Error('Catalog foundation must be seeded before tooling demo data.');
  }

  for (const demo of toolingDemo) {
    const [record] = await db
      .insert(tool)
      .values({
        currentShots: demo.currentShots,
        internalNumber: demo.internalNumber,
        manufacturer: 'Собственное изготовление',
        maxShots: demo.maxShots,
        name: demo.name,
        nextServiceAtShots: demo.nextServiceAtShots,
        notes: 'Development-only tooling demo.',
        productId: productRecord.id,
        serviceInterval: demo.serviceInterval,
        status: demo.status,
        storageLocation: demo.storageLocation,
        version: demo.version,
      })
      .onConflictDoUpdate({
        target: tool.internalNumber,
        set: {
          archivedAt: null,
          currentShots: demo.currentShots,
          maxShots: demo.maxShots,
          name: demo.name,
          nextServiceAtShots: demo.nextServiceAtShots,
          productId: productRecord.id,
          serviceInterval: demo.serviceInterval,
          status: demo.status,
          storageLocation: demo.storageLocation,
          updatedAt: new Date(),
          version: demo.version,
        },
      })
      .returning({ id: tool.id });

    const [variant] = await db
      .select({ id: productVariant.id })
      .from(productVariant)
      .where(eq(productVariant.sku, demo.variantSku))
      .limit(1);
    if (record && variant) {
      const now = new Date();
      await db
        .insert(productVariantMold)
        .values({
          activatedAt: demo.active ? now : null,
          active: demo.active,
          moldId: record.id,
          productVariantId: variant.id,
        })
        .onConflictDoUpdate({
          target: [productVariantMold.productVariantId, productVariantMold.moldId],
          set: {
            activatedAt: demo.active ? now : null,
            active: demo.active,
            archivedAt: null,
            inactivatedAt: demo.active ? null : now,
            updatedAt: now,
          },
        });
      await db
        .insert(toolLifecycleEvent)
        .values({
          comment: 'Development-only tooling demo.',
          eventType: 'created',
          idempotencyKey: demo.createdEventKey,
          occurredOn: '2026-07-29',
          recordedBySubject: 'seed:tooling',
          shotCountAtEvent: demo.currentShots,
          toolId: record.id,
        })
        .onConflictDoNothing({
          target: [toolLifecycleEvent.toolId, toolLifecycleEvent.idempotencyKey],
        });
      if (demo.active) {
        await db
          .insert(toolLifecycleEvent)
          .values({
            eventType: 'activated',
            idempotencyKey: demo.activationEventKey,
            occurredOn: '2026-07-29',
            productVariantId: variant.id,
            recordedBySubject: 'seed:tooling',
            shotCountAtEvent: demo.currentShots,
            toolId: record.id,
          })
          .onConflictDoNothing({
            target: [toolLifecycleEvent.toolId, toolLifecycleEvent.idempotencyKey],
          });
      }
    }
  }
}

export const toolingDemoCount = toolingDemo.length;
export const toolingActiveDemoCount = toolingDemo.filter((record) => record.active).length;
