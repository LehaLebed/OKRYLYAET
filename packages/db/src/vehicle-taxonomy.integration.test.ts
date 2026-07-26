import { and, eq, sql } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';

import { closeDatabase, database } from './client';
import { fitmentAttributeValue, manufacturer, vehicleBody, vehicleModel } from './schema';
import { seedVehicleTaxonomy } from './seed/index';
import { canonicalVehiclePath, resolveVehiclePageFromDatabase } from './vehicle-taxonomy';

const databaseAvailable = Boolean(process.env.DATABASE_URL);
const suffix = `test-${Date.now()}`;

describe.skipIf(!databaseAvailable)('vehicle taxonomy PostgreSQL integration', () => {
  afterAll(async () => {
    const db = database();
    await db.delete(vehicleBody).where(sql`${vehicleBody.slug} like ${`${suffix}%`}`);
    await db.delete(vehicleModel).where(sql`${vehicleModel.slug} like ${`${suffix}%`}`);
    await db.delete(manufacturer).where(sql`${manufacturer.slug} like ${`${suffix}%`}`);
    await closeDatabase();
  });

  it('enforces scoped slugs, foreign keys, non-numeric codes, and valid year ranges', async () => {
    const db = database();
    const [firstManufacturer] = await db.insert(manufacturer).values({ name: 'Test One', slug: `${suffix}-one` }).returning();
    const [secondManufacturer] = await db.insert(manufacturer).values({ name: 'Test Two', slug: `${suffix}-two` }).returning();

    await expect(db.insert(manufacturer).values({ name: 'Duplicate', slug: firstManufacturer.slug })).rejects.toThrow();

    const [firstModel] = await db.insert(vehicleModel).values({ manufacturerId: firstManufacturer.id, name: 'Shared', slug: `${suffix}-shared` }).returning();
    await db.insert(vehicleModel).values({ manufacturerId: secondManufacturer.id, name: 'Shared', slug: `${suffix}-shared` });
    await expect(db.insert(vehicleModel).values({ manufacturerId: firstManufacturer.id, name: 'Duplicate', slug: `${suffix}-shared` })).rejects.toThrow();
    await expect(db.insert(vehicleModel).values({ manufacturerId: crypto.randomUUID(), name: 'Invalid', slug: `${suffix}-invalid` })).rejects.toThrow();

    await db.insert(vehicleBody).values({ vehicleModelId: firstModel.id, code: 'Y60', slug: `${suffix}-y60`, productionYearFrom: 1987, productionYearTo: 1997 });
    await expect(db.insert(vehicleBody).values({ vehicleModelId: firstModel.id, code: 'Y60 duplicate', slug: `${suffix}-y60` })).rejects.toThrow();
    await expect(db.insert(vehicleBody).values({ vehicleModelId: firstModel.id, code: 'Bad', slug: `${suffix}-bad-years`, productionYearFrom: 2007, productionYearTo: 1998 })).rejects.toThrow();
    await expect(db.insert(fitmentAttributeValue).values({ definitionId: crypto.randomUUID(), code: `${suffix}-value`, name: 'Invalid definition' })).rejects.toThrow();
  });

  it('seeds canonical records idempotently and excludes archived bodies from page lookup', async () => {
    const db = database();
    await seedVehicleTaxonomy();
    await seedVehicleTaxonomy();

    const seededModels = await db
      .select({ modelId: vehicleModel.id, manufacturerId: manufacturer.id })
      .from(vehicleModel)
      .innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id))
      .where(and(eq(manufacturer.slug, 'toyota'), eq(vehicleModel.slug, 'land-cruiser')));
    expect(seededModels).toHaveLength(1);

    expect(canonicalVehiclePath('toyota', 'land-cruiser', '100')).toBe('/toyota/land-cruiser/100');
    expect(await resolveVehiclePageFromDatabase('toyota', 'land-cruiser', 'missing')).toBeNull();

    const [archivedModel] = await db.insert(vehicleModel).values({ manufacturerId: seededModels[0]!.manufacturerId, name: 'Archive test', slug: `${suffix}-archive` }).returning();
    await db.insert(vehicleBody).values({ vehicleModelId: archivedModel.id, code: 'X', slug: `${suffix}-body`, archivedAt: new Date() });
    expect(await resolveVehiclePageFromDatabase('toyota', `${suffix}-archive`, `${suffix}-body`)).toBeNull();
  });
});
