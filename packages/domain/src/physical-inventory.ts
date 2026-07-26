export type PhysicalPreparationState = 'unprepared' | 'partially_prepared' | 'prepared_configured';
export type PhysicalInventoryStatus = 'available' | 'reserved' | 'picking' | 'packaged' | 'shipped' | 'quarantined' | 'defective' | 'written_off' | 'archived';

export type ManufacturedConfiguration = { execution?: string; selections?: string[]; component?: string; [key: string]: unknown };
export type PhysicalItemCandidate = { productVariantId: string; preparationState: PhysicalPreparationState; inventoryStatus: PhysicalInventoryStatus; configuration: ManufacturedConfiguration };
export type ConfigurationRequest = { productVariantId: string; configuration: ManufacturedConfiguration };
export type PhysicalMatchKind = 'EXACT_MATCH' | 'ADAPTABLE_MATCH' | 'INCOMPATIBLE';

function normalise(value: ManufacturedConfiguration) {
  return { execution: value.execution ?? 'STANDARD', selections: [...new Set(value.selections ?? [])].sort() };
}

/** Existing irreversible selections must be a subset of the request to remain adaptable. */
export function matchPhysicalItem(request: ConfigurationRequest, item: PhysicalItemCandidate): PhysicalMatchKind {
  if (request.productVariantId !== item.productVariantId || item.inventoryStatus !== 'available') return 'INCOMPATIBLE';
  const wanted = normalise(request.configuration);
  const actual = normalise(item.configuration);
  if (wanted.execution !== actual.execution) return 'INCOMPATIBLE';
  if (wanted.selections.length === actual.selections.length && wanted.selections.every((selection, index) => selection === actual.selections[index])) return 'EXACT_MATCH';
  if (item.preparationState === 'prepared_configured') return 'INCOMPATIBLE';
  return actual.selections.every((selection) => wanted.selections.includes(selection)) ? 'ADAPTABLE_MATCH' : 'INCOMPATIBLE';
}

export function classifyManufacturedConfiguration(configuration: ManufacturedConfiguration): PhysicalPreparationState {
  const irreversible = (configuration.selections ?? []).filter((selection) => !/^(Стандартная толщина|Усиленное исполнение)$/u.test(selection));
  return irreversible.length === 0 ? 'unprepared' : 'prepared_configured';
}
