export type ConfigurationScope = 'whole_item' | 'whole_bundle' | 'each_component' | 'left_component' | 'right_component' | 'selected_component';
export type ConfigurationGroup<T> = { id: string; title: string; presentationType: string; options: T[] };
export type OperationMapping = { operationCode: string; stage: string; scope: ConfigurationScope; sortOrder: number; dependsOnOperationCode?: string; irreversibleOnCompletion?: boolean };
export type SelectedConfiguration = { assignmentId: string; choiceId: string; scope: ConfigurationScope; component?: 'left' | 'right' };

/** Renderer-neutral grouping makes customer structure a data concern, not a product-category branch. */
export function groupConfiguration<T extends { groupId: string | null }>(groups: Array<Omit<ConfigurationGroup<T>, 'options'>>, options: T[]) {
  return groups.map((group) => ({ ...group, options: options.filter((option) => option.groupId === group.id) })).filter((group) => group.options.length > 0);
}
export function cleanupSelections(selections: SelectedConfiguration[], isApplicable: (selection: SelectedConfiguration) => boolean) {
  const kept = selections.filter(isApplicable); return { selections: kept, removed: selections.filter((selection) => !kept.includes(selection)) };
}
export function generateOperations(base: OperationMapping[], selected: Array<{ selection: SelectedConfiguration; mappings: OperationMapping[] }>) {
  const keyed = new Map<string, OperationMapping>();
  for (const mapping of [...base, ...selected.flatMap((item) => item.mappings)]) keyed.set(`${mapping.operationCode}:${mapping.scope}`, mapping);
  return [...keyed.values()].sort((a, b) => a.sortOrder - b.sortOrder || a.operationCode.localeCompare(b.operationCode));
}
export function canChangeSelection(operation: { completed: boolean; irreversibleOnCompletion: boolean }) { return !(operation.completed && operation.irreversibleOnCompletion); }
