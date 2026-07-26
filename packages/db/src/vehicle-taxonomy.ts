import { and, asc, eq, isNull } from 'drizzle-orm';

import { database } from './client';
import {
  fitmentAttributeDefinition,
  fitmentAttributeValue,
  manufacturer,
  vehicleBody,
  vehicleBodyAttribute,
  vehicleModel,
} from './schema';

export type VehiclePageRecord = {
  manufacturer: { name: string; slug: string };
  model: { name: string; slug: string };
  body: { code: string; slug: string; years: string };
  relevantFilters: { definition: string; values: string[] }[];
  canonicalPath: string;
  breadcrumbs: { label: string; href?: string }[];
};

export function canonicalVehiclePath(manufacturerSlug: string, modelSlug: string, bodySlug: string): string {
  return `/${manufacturerSlug}/${modelSlug}/${bodySlug}`;
}

export async function resolveVehiclePageFromDatabase(
  manufacturerSlug: string,
  modelSlug: string,
  bodySlug: string,
): Promise<VehiclePageRecord | null> {
  const db = database();
  const [vehicle] = await db
    .select({
      manufacturerName: manufacturer.name,
      manufacturerSlug: manufacturer.slug,
      modelName: vehicleModel.name,
      modelSlug: vehicleModel.slug,
      vehicleBodyId: vehicleBody.id,
      bodyCode: vehicleBody.code,
      bodySlug: vehicleBody.slug,
      productionYearFrom: vehicleBody.productionYearFrom,
      productionYearTo: vehicleBody.productionYearTo,
    })
    .from(manufacturer)
    .innerJoin(vehicleModel, eq(vehicleModel.manufacturerId, manufacturer.id))
    .innerJoin(vehicleBody, eq(vehicleBody.vehicleModelId, vehicleModel.id))
    .where(and(
      eq(manufacturer.slug, manufacturerSlug),
      eq(vehicleModel.slug, modelSlug),
      eq(vehicleBody.slug, bodySlug),
      eq(manufacturer.active, true),
      eq(vehicleModel.active, true),
      eq(vehicleBody.active, true),
      isNull(manufacturer.archivedAt),
      isNull(vehicleModel.archivedAt),
      isNull(vehicleBody.archivedAt),
    ))
    .limit(1);

  if (!vehicle) {
    return null;
  }

  const attributeRows = await db
    .select({
      definition: fitmentAttributeDefinition.name,
      definitionSortOrder: fitmentAttributeDefinition.sortOrder,
      value: fitmentAttributeValue.name,
      valueSortOrder: fitmentAttributeValue.sortOrder,
    })
    .from(vehicleBodyAttribute)
    .innerJoin(vehicleBody, eq(vehicleBodyAttribute.vehicleBodyId, vehicleBody.id))
    .innerJoin(fitmentAttributeValue, eq(vehicleBodyAttribute.attributeValueId, fitmentAttributeValue.id))
    .innerJoin(fitmentAttributeDefinition, eq(fitmentAttributeValue.definitionId, fitmentAttributeDefinition.id))
    .where(and(
      eq(vehicleBodyAttribute.vehicleBodyId, vehicle.vehicleBodyId),
      eq(fitmentAttributeDefinition.active, true),
      eq(fitmentAttributeValue.active, true),
      isNull(fitmentAttributeDefinition.archivedAt),
      isNull(fitmentAttributeValue.archivedAt),
    ))
    .orderBy(asc(fitmentAttributeDefinition.sortOrder), asc(fitmentAttributeValue.sortOrder));

  const filters = new Map<string, string[]>();
  for (const attribute of attributeRows) {
    filters.set(attribute.definition, [...(filters.get(attribute.definition) ?? []), attribute.value]);
  }

  const years = [vehicle.productionYearFrom, vehicle.productionYearTo].filter((year): year is number => year !== null);
  const yearsLabel = years.length === 2 ? `${years[0]}–${years[1]}` : years.length === 1 ? `${years[0]}–` : 'Годы уточняются';
  const canonicalPath = canonicalVehiclePath(manufacturerSlug, modelSlug, bodySlug);

  return {
    manufacturer: { name: vehicle.manufacturerName, slug: vehicle.manufacturerSlug },
    model: { name: vehicle.modelName, slug: vehicle.modelSlug },
    body: { code: vehicle.bodyCode, slug: vehicle.bodySlug, years: yearsLabel },
    relevantFilters: [...filters.entries()].map(([definition, values]) => ({ definition, values })),
    canonicalPath,
    breadcrumbs: [
      { label: vehicle.manufacturerName, href: `/${vehicle.manufacturerSlug}` },
      { label: vehicle.modelName, href: `/${vehicle.manufacturerSlug}/${vehicle.modelSlug}` },
      { label: vehicle.bodyCode },
    ],
  };
}
