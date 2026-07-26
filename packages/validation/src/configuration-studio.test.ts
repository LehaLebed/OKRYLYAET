import { describe, expect, it } from 'vitest';
import { configurationGroupInput, configurationOptionInput, optionEffectInput } from './configuration-studio.js';
const id = '00000000-0000-4000-8000-000000000000';
describe('Configuration Studio validation', () => {
  it('accepts a data-driven group and option without product-family names', () => {
    expect(configurationGroupInput.parse({ productId: id, customerTitle: 'Поверхность', presentationType: 'radio_cards', displayScope: 'whole_item', required: true }).customerTitle).toBe('Поверхность');
    expect(configurationOptionInput.parse({ code: 'SURFACE_FINISH', customerName: 'Выберите поверхность', productionName: 'Поверхность', inputType: 'single_choice', choiceName: 'Матовая', choiceProductionName: 'Матовая поверхность' }).code).toBe('SURFACE_FINISH');
  });
  it('requires percentage data for a percentage effect', () => {
    expect(optionEffectInput.safeParse({ assignmentId: id, choiceId: id, effectType: 'percentage', amountMinor: 0 }).success).toBe(false);
  });
});
