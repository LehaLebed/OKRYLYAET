export type OptionInputType = 'boolean' | 'single_choice' | 'multiple_choice';
export type ChargeScope = 'per_configuration' | 'per_component' | 'per_bundle';
export type RuleEffect = 'visibility' | 'requirement' | 'prohibition';
export type RuleSubject = 'variant_side' | 'vehicle_body' | 'fitment_attribute' | 'option_choice' | 'product_category';
export type RuleOperator = 'equals' | 'not_equals' | 'in' | 'not_in' | 'selected' | 'not_selected';

export type OptionChoice = {
  id: string;
  code: string;
  publicName: string;
  internalProductionName: string;
  shortExplanation?: string;
  detailedExplanation?: string;
  priceAdjustmentMinor?: number;
  priceEffectType?: 'fixed_amount' | 'percentage' | 'none';
  percentageBasisPoints?: number | null;
  weightAdjustmentGrams?: number;
  leadTimeAdjustmentDays?: number;
  productionTimeMinutes?: number;
  manufacturingInstructions?: string;
  active?: boolean;
};

export type OptionRule = {
  effect: RuleEffect;
  subject: RuleSubject;
  operator: RuleOperator;
  values: string[];
};

export type ConfigurableOption = {
  assignmentId: string;
  code: string;
  publicName: string;
  inputType: OptionInputType;
  required?: boolean;
  chargeScope?: ChargeScope;
  choices: OptionChoice[];
  rules?: OptionRule[];
};

export type ConfigurationContext = {
  side: 'left' | 'right' | 'none';
  vehicleBodyId?: string;
  productCategoryId?: string;
  fitmentAttributeValueIds?: string[];
};

export type ConfigurationSelectionInput = {
  assignmentId: string;
  choiceIds: string[];
  appliesTo?: 'configuration' | 'bundle' | 'component';
  componentKey?: string;
};

export type ConfigurationValidation = { valid: boolean; errors: string[]; visibleAssignmentIds: string[] };

function matches(rule: OptionRule, context: ConfigurationContext, selectedChoiceIds: Set<string>): boolean {
  const values = rule.subject === 'variant_side' ? [context.side]
    : rule.subject === 'vehicle_body' ? context.vehicleBodyId ? [context.vehicleBodyId] : []
      : rule.subject === 'product_category' ? context.productCategoryId ? [context.productCategoryId] : []
        : rule.subject === 'fitment_attribute' ? context.fitmentAttributeValueIds ?? []
          : [...selectedChoiceIds];
  const overlap = values.some((value) => rule.values.includes(value));
  if (rule.operator === 'equals' || rule.operator === 'in' || rule.operator === 'selected') return overlap;
  if (rule.operator === 'not_equals' || rule.operator === 'not_in' || rule.operator === 'not_selected') return !overlap;
  return false;
}

export function validateConfiguration(options: ConfigurableOption[], selections: ConfigurationSelectionInput[], context: ConfigurationContext): ConfigurationValidation {
  const errors: string[] = [];
  const selectionByAssignment = new Map(selections.map((selection) => [selection.assignmentId, selection]));
  const selectedChoiceIds = new Set(selections.flatMap((selection) => selection.choiceIds));
  const visibleAssignmentIds: string[] = [];

  for (const option of options) {
    const rules = option.rules ?? [];
    const visibilityRules = rules.filter((rule) => rule.effect === 'visibility');
    const visible = visibilityRules.every((rule) => matches(rule, context, selectedChoiceIds));
    if (!visible) {
      const hiddenSelection = selectionByAssignment.get(option.assignmentId);
      if (hiddenSelection?.choiceIds.length) errors.push(`${option.code} is not available for this configuration.`);
      continue;
    }
    visibleAssignmentIds.push(option.assignmentId);
    const selection = selectionByAssignment.get(option.assignmentId);
    const selected = selection?.choiceIds ?? [];
    const requiredByRule = rules.filter((rule) => rule.effect === 'requirement').some((rule) => matches(rule, context, selectedChoiceIds));
    if ((option.required || requiredByRule) && selected.length === 0) errors.push(`${option.code} requires a selection.`);
    if (option.inputType !== 'multiple_choice' && selected.length > 1) errors.push(`${option.code} allows only one choice.`);
    for (const choiceId of selected) {
      if (!option.choices.some((choice) => choice.id === choiceId && choice.active !== false)) errors.push(`${option.code} contains an invalid choice.`);
    }
    if (rules.filter((rule) => rule.effect === 'prohibition').some((rule) => matches(rule, context, selectedChoiceIds)) && selected.length > 0) {
      errors.push(`${option.code} is incompatible with the current selections.`);
    }
  }
  return { valid: errors.length === 0, errors, visibleAssignmentIds };
}

export type PriceBreakdownLine = { label: string; amountMinor: number; source: 'base' | 'option' };
export type ConfigurationCalculation = {
  price: { basePriceMinor: number; optionAdjustmentMinor: number; totalPriceMinor: number; lines: PriceBreakdownLine[] };
  weightAdjustmentGrams: number;
  leadTimeAdjustmentDays: number;
  productionTimeMinutes: number;
};

export function calculateConfiguration(basePriceMinor: number, options: ConfigurableOption[], selections: ConfigurationSelectionInput[]): ConfigurationCalculation {
  const lines: PriceBreakdownLine[] = [{ label: 'Базовая деталь', amountMinor: basePriceMinor, source: 'base' }];
  let optionAdjustmentMinor = 0;
  let weightAdjustmentGrams = 0;
  let leadTimeAdjustmentDays = 0;
  let productionTimeMinutes = 0;
  const appliedPerBundle = new Set<string>();
  for (const selection of selections) {
    const option = options.find((candidate) => candidate.assignmentId === selection.assignmentId);
    if (!option) continue;
    for (const choiceId of selection.choiceIds) {
      const choice = option.choices.find((candidate) => candidate.id === choiceId);
      if (!choice) continue;
      const key = `${option.assignmentId}:${choice.id}`;
      if (option.chargeScope === 'per_bundle' && appliedPerBundle.has(key)) continue;
      if (option.chargeScope === 'per_bundle') appliedPerBundle.add(key);
      const amountMinor = choice.priceEffectType === 'percentage'
        ? Math.round(basePriceMinor * (choice.percentageBasisPoints ?? 0) / 10_000)
        : choice.priceEffectType === 'none' ? 0 : choice.priceAdjustmentMinor ?? 0;
      optionAdjustmentMinor += amountMinor;
      weightAdjustmentGrams += choice.weightAdjustmentGrams ?? 0;
      leadTimeAdjustmentDays += choice.leadTimeAdjustmentDays ?? 0;
      productionTimeMinutes += choice.productionTimeMinutes ?? 0;
      if (amountMinor) lines.push({ label: choice.publicName, amountMinor, source: 'option' });
    }
  }
  return { price: { basePriceMinor, optionAdjustmentMinor, totalPriceMinor: basePriceMinor + optionAdjustmentMinor, lines }, weightAdjustmentGrams, leadTimeAdjustmentDays, productionTimeMinutes };
}

export type ImmutableConfigurationSnapshot = Readonly<{
  createdAt: string;
  validation: Readonly<{ valid: boolean; errors: ReadonlyArray<string>; visibleAssignmentIds: ReadonlyArray<string> }>;
  calculation: Readonly<{ price: Readonly<{ basePriceMinor: number; optionAdjustmentMinor: number; totalPriceMinor: number; lines: ReadonlyArray<Readonly<PriceBreakdownLine>> }>; weightAdjustmentGrams: number; leadTimeAdjustmentDays: number; productionTimeMinutes: number }>;
  selections: ReadonlyArray<Readonly<{ assignmentId: string; choiceId: string; publicOptionName: string; publicChoiceName: string; internalProductionName: string }>>;
}>;

export function createConfigurationSnapshot(options: ConfigurableOption[], selections: ConfigurationSelectionInput[], validation: ConfigurationValidation, calculation: ConfigurationCalculation, createdAt = new Date().toISOString()): ImmutableConfigurationSnapshot {
  const normalized = selections.flatMap((selection) => {
    const option = options.find((candidate) => candidate.assignmentId === selection.assignmentId);
    return option ? selection.choiceIds.map((choiceId) => {
      const choice = option.choices.find((candidate) => candidate.id === choiceId);
      if (!choice) throw new Error('Cannot snapshot an unknown choice.');
      return Object.freeze({ assignmentId: option.assignmentId, choiceId, publicOptionName: option.publicName, publicChoiceName: choice.publicName, internalProductionName: choice.internalProductionName });
    }) : [];
  });
  return Object.freeze({ createdAt, validation: Object.freeze({ ...validation, errors: Object.freeze([...validation.errors]), visibleAssignmentIds: Object.freeze([...validation.visibleAssignmentIds]) }), calculation: Object.freeze({ ...calculation, price: Object.freeze({ ...calculation.price, lines: Object.freeze(calculation.price.lines.map((line) => Object.freeze({ ...line }))) }) }), selections: Object.freeze(normalized) });
}

export function applyPreset(presetSelections: ConfigurationSelectionInput[], userSelections: ConfigurationSelectionInput[]): ConfigurationSelectionInput[] {
  const merged = new Map(presetSelections.map((selection) => [selection.assignmentId, { ...selection, choiceIds: [...selection.choiceIds] }]));
  for (const selection of userSelections) merged.set(selection.assignmentId, { ...selection, choiceIds: [...selection.choiceIds] });
  return [...merged.values()];
}

export function projectConfigurationForSalesChannel(policy: 'base_product' | 'preset' | 'describe_options', presetCode?: string) {
  return policy === 'preset' ? { mode: 'preset' as const, presetCode } : policy === 'describe_options' ? { mode: 'describe_options' as const } : { mode: 'base_product' as const };
}
