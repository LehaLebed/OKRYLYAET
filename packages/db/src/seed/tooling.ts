import { eq } from 'drizzle-orm';

import { database } from '../client';
import { product, productVariant, productVariantMold, tool } from '../schema';

const toolingDemo = [
  {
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
      await db
        .insert(productVariantMold)
        .values({ moldId: record.id, productVariantId: variant.id })
        .onConflictDoUpdate({
          target: [productVariantMold.productVariantId, productVariantMold.moldId],
          set: { active: true, archivedAt: null },
        });
    }
  }
}

export const toolingDemoCount = toolingDemo.length;
