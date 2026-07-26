import { describe, expect, it } from 'vitest';

import { classifyManufacturedConfiguration, matchPhysicalItem } from './physical-inventory.js';

const reinforced = { execution: 'REINFORCED', selections: ['Усиленное исполнение'] };

describe('physical inventory matching policy', () => {
  it('recognises an exact physical configuration', () => {
    expect(matchPhysicalItem({ productVariantId: 'left', configuration: { ...reinforced, selections: ['Отверстие под антенну', 'Отверстия под широкий молдинг', 'Усиленное исполнение'] } }, { productVariantId: 'left', inventoryStatus: 'available', preparationState: 'prepared_configured', configuration: { ...reinforced, selections: ['Усиленное исполнение', 'Отверстия под широкий молдинг', 'Отверстие под антенну'] } })).toBe('EXACT_MATCH');
  });
  it('recognises a compatible unprepared object as adaptable', () => {
    expect(matchPhysicalItem({ productVariantId: 'left', configuration: { ...reinforced, selections: ['Усиленное исполнение', 'Отверстие под антенну'] } }, { productVariantId: 'left', inventoryStatus: 'available', preparationState: 'unprepared', configuration: reinforced })).toBe('ADAPTABLE_MATCH');
  });
  it('rejects an irreversible opening when the request requires no opening', () => {
    expect(matchPhysicalItem({ productVariantId: 'left', configuration: reinforced }, { productVariantId: 'left', inventoryStatus: 'available', preparationState: 'prepared_configured', configuration: { ...reinforced, selections: ['Усиленное исполнение', 'Отверстие под антенну'] } })).toBe('INCOMPATIBLE');
  });
  it('keeps reinforcement distinct while leaving it broadly stock-compatible', () => expect(classifyManufacturedConfiguration(reinforced)).toBe('unprepared'));
});
