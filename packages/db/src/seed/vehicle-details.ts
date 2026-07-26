import { and, eq } from 'drizzle-orm';

import { database } from '../client';
import { manufacturer, mediaAsset, vehicleBody, vehicleBodyAlias, vehicleBodyCompatibility, vehicleBodyDetail, vehicleBodyMedia, vehicleBodyRestylePhase, vehicleModel, vehicleOemReference } from '../schema';

async function bodyId(manufacturerSlug: string, modelSlug: string, bodySlug: string) {
  const [record] = await database().select({ id: vehicleBody.id }).from(vehicleBody).innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id)).innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id)).where(and(eq(manufacturer.slug, manufacturerSlug), eq(vehicleModel.slug, modelSlug), eq(vehicleBody.slug, bodySlug))).limit(1);
  if (!record) throw new Error(`Expected seeded vehicle body ${manufacturerSlug}/${modelSlug}/${bodySlug}.`);
  return record.id;
}

export async function seedVehicleDetails(): Promise<void> {
  const db = database();
  const lc100Id = await bodyId('toyota', 'land-cruiser', '100');
  const lx470Id = await bodyId('lexus', 'lx', '470');

  await db.insert(vehicleBodyDetail).values({ vehicleBodyId: lc100Id, publicDisplayName: 'Toyota Land Cruiser 100', seriesLabel: '100 Series', platformCode: 'J100', countryCode: 'JP', driveSide: 'both', doorCount: 5, seoTitle: 'Toyota Land Cruiser 100 — кузовные детали', seoDescription: 'Кузовные детали для Toyota Land Cruiser 100.', seoKeywords: 'Toyota Land Cruiser 100, J100, UZJ100, HDJ100' }).onConflictDoUpdate({ target: vehicleBodyDetail.vehicleBodyId, set: { publicDisplayName: 'Toyota Land Cruiser 100', seriesLabel: '100 Series', platformCode: 'J100', countryCode: 'JP', driveSide: 'both', doorCount: 5, updatedAt: new Date() } });
  for (const [sortOrder, alias] of [{ aliasType: 'platform', value: 'J100' }, { aliasType: 'chassis_code', value: 'UZJ100' }, { aliasType: 'chassis_code', value: 'HDJ100' }, { aliasType: 'chassis_code', value: 'FZJ100' }, { aliasType: 'market_name', value: 'Toyota Cygnus' }].entries()) {
    await db.insert(vehicleBodyAlias).values({ vehicleBodyId: lc100Id, ...alias, sortOrder }).onConflictDoUpdate({ target: [vehicleBodyAlias.vehicleBodyId, vehicleBodyAlias.aliasType, vehicleBodyAlias.value], set: { active: true, archivedAt: null, sortOrder } });
  }
  for (const [sortOrder, phase] of [{ code: 'pre-facelift', name: 'До рестайлинга', productionYearFrom: 1998, productionYearTo: 2002 }, { code: 'first-facelift', name: 'Первый рестайлинг', productionYearFrom: 2002, productionYearTo: 2005 }, { code: 'second-facelift', name: 'Второй рестайлинг', productionYearFrom: 2005, productionYearTo: 2007 }].entries()) {
    await db.insert(vehicleBodyRestylePhase).values({ vehicleBodyId: lc100Id, ...phase, sortOrder }).onConflictDoUpdate({ target: [vehicleBodyRestylePhase.vehicleBodyId, vehicleBodyRestylePhase.code], set: { name: phase.name, productionYearFrom: phase.productionYearFrom, productionYearTo: phase.productionYearTo, active: true, archivedAt: null, sortOrder } });
  }
  const [firstId, secondId] = [lc100Id, lx470Id].sort();
  await db.insert(vehicleBodyCompatibility).values({ vehicleBodyId: firstId!, compatibleVehicleBodyId: secondId!, notes: 'Совместимость требует проверки по конкретной детали.' }).onConflictDoUpdate({ target: [vehicleBodyCompatibility.vehicleBodyId, vehicleBodyCompatibility.compatibleVehicleBodyId], set: { active: true, archivedAt: null } });
  await db.insert(vehicleOemReference).values({ vehicleBodyId: lc100Id, oemNumber: '53802-60080', description: 'Переднее левое крыло', brand: 'Toyota', marketCode: 'JP', notes: 'Справочный OEM номер.' }).onConflictDoUpdate({ target: [vehicleOemReference.vehicleBodyId, vehicleOemReference.oemNumber], set: { active: true, archivedAt: null } });
  const [asset] = await db.insert(mediaAsset).values({ objectKey: 'development/vehicles/lc100/hero-placeholder.jpg', mediaType: 'image', contentType: 'image/jpeg', fileName: 'lc100-vehicle-placeholder.jpg', processingStatus: 'ready' }).onConflictDoUpdate({ target: mediaAsset.objectKey, set: { processingStatus: 'ready', archivedAt: null } }).returning({ id: mediaAsset.id });
  if (asset) await db.insert(vehicleBodyMedia).values({ vehicleBodyId: lc100Id, mediaAssetId: asset.id, mediaRole: 'hero', sortOrder: 0, altText: 'Toyota Land Cruiser 100' }).onConflictDoUpdate({ target: [vehicleBodyMedia.vehicleBodyId, vehicleBodyMedia.mediaAssetId], set: { mediaRole: 'hero', sortOrder: 0, altText: 'Toyota Land Cruiser 100' } });
}
