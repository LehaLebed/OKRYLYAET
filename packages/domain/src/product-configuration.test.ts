import { describe, expect, it } from 'vitest';

import { applyPreset, calculateConfiguration, createConfigurationSnapshot, projectConfigurationForSalesChannel, validateConfiguration, type ConfigurableOption } from './product-configuration.js';

const options: ConfigurableOption[] = [
  { assignmentId: 'thickness', code: 'THICKNESS', publicName: 'Толщина', inputType: 'single_choice', required: true, chargeScope: 'per_component', choices: [{ id: 'standard', code: 'STANDARD', publicName: 'Стандартное', internalProductionName: 'Стандарт' }, { id: 'reinforced', code: 'REINFORCED', publicName: 'Усиленное', internalProductionName: 'Усиление', priceAdjustmentMinor: 0, weightAdjustmentGrams: 500, leadTimeAdjustmentDays: 1 }] },
  { assignmentId: 'holes', code: 'MOUNTING_HOLES', publicName: 'Монтажные отверстия', inputType: 'boolean', choices: [{ id: 'holes-yes', code: 'YES', publicName: 'Подготовить отверстия', internalProductionName: 'Отверстия', priceAdjustmentMinor: 150_000 }] },
  { assignmentId: 'antenna', code: 'ANTENNA_HOLE', publicName: 'Отверстие антенны', inputType: 'boolean', choices: [{ id: 'antenna-yes', code: 'YES', publicName: 'Отверстие антенны', internalProductionName: 'Антенна' }], rules: [{ effect: 'visibility', subject: 'variant_side', operator: 'equals', values: ['left'] }] },
  { assignmentId: 'molding', code: 'MOLDING_TYPE', publicName: 'Молдинг', inputType: 'single_choice', choices: [{ id: 'none', code: 'NONE', publicName: 'Без молдинга', internalProductionName: 'Без молдинга' }, { id: 'narrow', code: 'NARROW', publicName: 'Узкий', internalProductionName: 'Узкий молдинг' }, { id: 'wide', code: 'WIDE', publicName: 'Широкий', internalProductionName: 'Широкий молдинг' }] },
];

describe('product configuration', () => {
  it('keeps reinforcement a selection and validates standard with paid holes', () => {
    const selections = [{ assignmentId: 'thickness', choiceIds: ['standard'] }, { assignmentId: 'holes', choiceIds: ['holes-yes'] }];
    expect(validateConfiguration(options, selections, { side: 'left' }).valid).toBe(true);
    expect(calculateConfiguration(1_400_000, options, selections).price.totalPriceMinor).toBe(1_550_000);
  });
  it('allows reinforced without optional holes and rejects antenna on the wrong side', () => {
    expect(validateConfiguration(options, [{ assignmentId: 'thickness', choiceIds: ['reinforced'] }], { side: 'right' }).valid).toBe(true);
    expect(validateConfiguration(options, [{ assignmentId: 'thickness', choiceIds: ['standard'] }, { assignmentId: 'antenna', choiceIds: ['antenna-yes'] }], { side: 'right' }).valid).toBe(false);
  });
  it('makes narrow and wide mutually exclusive through single-choice validation', () => {
    expect(validateConfiguration(options, [{ assignmentId: 'thickness', choiceIds: ['standard'] }, { assignmentId: 'molding', choiceIds: ['narrow', 'wide'] }], { side: 'left' }).valid).toBe(false);
  });
  it('calculates bundle-scoped choices once and retains an immutable snapshot', () => {
    const bundleOptions = options.map((option) => option.assignmentId === 'thickness' ? { ...option, chargeScope: 'per_bundle' as const } : option);
    const selections = [{ assignmentId: 'thickness', choiceIds: ['reinforced'], appliesTo: 'component' as const, componentKey: 'left' }, { assignmentId: 'thickness', choiceIds: ['reinforced'], appliesTo: 'component' as const, componentKey: 'right' }];
    const calculation = calculateConfiguration(2_700_000, bundleOptions, selections);
    expect(calculation.weightAdjustmentGrams).toBe(500);
    const validation = validateConfiguration(bundleOptions, selections, { side: 'left' });
    const snapshot = createConfigurationSnapshot(bundleOptions, selections, validation, calculation);
    (options[0]!.choices[1]!.publicName) = 'Changed later';
    expect(snapshot.selections[0]!.publicChoiceName).toBe('Усиленное');
  });
  it('allows a preset to be customized and projects one channel policy rather than combinations', () => {
    expect(applyPreset([{ assignmentId: 'thickness', choiceIds: ['standard'] }], [{ assignmentId: 'thickness', choiceIds: ['reinforced'] }])[0]!.choiceIds).toEqual(['reinforced']);
    expect(projectConfigurationForSalesChannel('preset', 'PREPARED')).toEqual({ mode: 'preset', presetCode: 'PREPARED' });
  });
  it('calculates the approved temporary complete-left development result without double charging molding', () => {
    const priced = options.map((option) => ({ ...option, choices: option.choices.map((choice) => ({ ...choice, priceAdjustmentMinor: ({ reinforced: 400_000, 'holes-yes': 100_000, 'antenna-yes': 70_000, narrow: 90_000, wide: 90_000 }[choice.id] ?? choice.priceAdjustmentMinor ?? 0) })) }));
    const complete = [...priced, { assignmentId: 'repeater', code: 'REPEATER', publicName: 'Повторитель', inputType: 'boolean' as const, choices: [{ id: 'repeater-yes', code: 'YES', publicName: 'Повторитель', internalProductionName: 'Повторитель', priceAdjustmentMinor: 70_000 }] }, { assignmentId: 'mirror', code: 'MIRROR', publicName: 'Зеркало', inputType: 'boolean' as const, choices: [{ id: 'mirror-yes', code: 'YES', publicName: 'Зеркало', internalProductionName: 'Зеркало', priceAdjustmentMinor: 120_000 }], rules: [{ effect: 'visibility' as const, subject: 'variant_side' as const, operator: 'equals' as const, values: ['left'] }] }];
    const selections = [{ assignmentId: 'thickness', choiceIds: ['reinforced'] }, { assignmentId: 'holes', choiceIds: ['holes-yes'] }, { assignmentId: 'antenna', choiceIds: ['antenna-yes'] }, { assignmentId: 'repeater', choiceIds: ['repeater-yes'] }, { assignmentId: 'mirror', choiceIds: ['mirror-yes'] }, { assignmentId: 'molding', choiceIds: ['wide'] }];
    expect(calculateConfiguration(1_400_000, complete, selections).price.totalPriceMinor).toBe(2_250_000);
    expect(validateConfiguration(complete, [{ assignmentId: 'molding', choiceIds: ['narrow', 'wide'] }], { side: 'left' }).valid).toBe(false);
    expect(validateConfiguration(complete, [{ assignmentId: 'mirror', choiceIds: ['mirror-yes'] }], { side: 'right' }).valid).toBe(false);
  });
  it('supports an explicit percentage effect without changing the generic renderer contract', () => {
    const percentageOption: ConfigurableOption = { assignmentId: 'finish', code: 'FINISH', publicName: 'Покрытие', inputType: 'single_choice', choices: [{ id: 'premium', code: 'PREMIUM', publicName: 'Особое', internalProductionName: 'Особое', priceEffectType: 'percentage', percentageBasisPoints: 1_000 }] };
    expect(calculateConfiguration(100_000, [percentageOption], [{ assignmentId: 'finish', choiceIds: ['premium'] }]).price.totalPriceMinor).toBe(110_000);
  });
});
