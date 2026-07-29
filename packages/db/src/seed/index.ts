import { config } from 'dotenv';
import { and, eq } from 'drizzle-orm';
import { resolve } from 'node:path';

import { closeDatabase, database } from '../client';
import {
  fitmentAttributeDefinition,
  fitmentAttributeValue,
  manufacturer,
  vehicleBody,
  vehicleBodyAttribute,
  vehicleModel,
} from '../schema';
import { vehicleTaxonomySeed } from './vehicle-taxonomy';
import { seedCatalogFoundation } from './catalog';
import { seedToolingFoundation } from './tooling';
import { seedProductionFoundation } from './production';
import { seedVehicleDetails } from './vehicle-details';

export { seedCatalogFoundation } from './catalog';
export { seedToolingFoundation } from './tooling';
export { seedProductionFoundation } from './production';

config({ path: resolve(process.cwd(), '../../.env.local') });

export async function seedVehicleTaxonomy(): Promise<void> {
  const db = database();

  for (const group of vehicleTaxonomySeed) {
    const [manufacturerRecord] = await db
      .insert(manufacturer)
      .values({ name: group.manufacturer.name, slug: group.manufacturer.slug })
      .onConflictDoUpdate({ target: manufacturer.slug, set: { name: group.manufacturer.name, active: true, archivedAt: null } })
      .returning({ id: manufacturer.id });

    const [modelRecord] = await db
      .insert(vehicleModel)
      .values({ manufacturerId: manufacturerRecord.id, name: group.model.name, slug: group.model.slug })
      .onConflictDoUpdate({
        target: [vehicleModel.manufacturerId, vehicleModel.slug],
        set: { name: group.model.name, active: true, archivedAt: null },
      })
      .returning({ id: vehicleModel.id });

    for (const [sortOrder, body] of group.bodies.entries()) {
      await db
        .insert(vehicleBody)
        .values({
          vehicleModelId: modelRecord.id,
          code: body.code,
          slug: body.slug,
          productionYearFrom: body.productionYearFrom,
          productionYearTo: body.productionYearTo,
          sortOrder,
        })
        .onConflictDoUpdate({
          target: [vehicleBody.vehicleModelId, vehicleBody.slug],
          set: {
            code: body.code,
            productionYearFrom: body.productionYearFrom,
            productionYearTo: body.productionYearTo,
            active: true,
            archivedAt: null,
            sortOrder,
          },
        });
    }
  }

  const [faceliftDefinition] = await db
    .insert(fitmentAttributeDefinition)
    .values({ code: 'facelift', name: 'Фейслифт', sortOrder: 0 })
    .onConflictDoUpdate({ target: fitmentAttributeDefinition.code, set: { name: 'Фейслифт', active: true, archivedAt: null } })
    .returning({ id: fitmentAttributeDefinition.id });

  const attributeValues = [
    { code: 'pre-facelift', name: 'До рестайлинга', sortOrder: 0 },
    { code: 'facelift', name: 'Рестайлинг', sortOrder: 1 },
  ] as const;

  const valueIds: string[] = [];
  for (const value of attributeValues) {
    const [valueRecord] = await db
      .insert(fitmentAttributeValue)
      .values({ definitionId: faceliftDefinition.id, ...value })
      .onConflictDoUpdate({
        target: [fitmentAttributeValue.definitionId, fitmentAttributeValue.code],
        set: { name: value.name, active: true, archivedAt: null, sortOrder: value.sortOrder },
      })
      .returning({ id: fitmentAttributeValue.id });
    valueIds.push(valueRecord.id);
  }

  const [landCruiser100] = await db
    .select({ id: vehicleBody.id })
    .from(vehicleBody)
    .innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id))
    .innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id))
    .where(and(
      eq(manufacturer.slug, 'toyota'),
      eq(vehicleModel.slug, 'land-cruiser'),
      eq(vehicleBody.slug, '100'),
    ));

  if (!landCruiser100) {
    throw new Error('Expected Toyota Land Cruiser 100 seed record was not created.');
  }

  for (const attributeValueId of valueIds) {
    await db
      .insert(vehicleBodyAttribute)
      .values({ vehicleBodyId: landCruiser100.id, attributeValueId })
      .onConflictDoNothing();
  }
}

if (process.argv[1]?.includes('src/seed/index.ts')) {
  try {
    await seedVehicleTaxonomy();
    await seedVehicleDetails();
    await seedCatalogFoundation();
    await seedToolingFoundation();
    await seedProductionFoundation();
    console.log(`Seeded ${vehicleTaxonomySeed.length} vehicle model groups, the LC100 development catalog, 3 tooling records and 3 production jobs without duplicates.`);
  } finally {
    await closeDatabase();
  }
}
