import { describe, expect, it } from 'vitest';

import { applyInventoryMovement, reserveInventory, resolveBundleFulfillment, transitionBaseToPreparedStock } from './catalog.js';

describe('catalog and inventory invariants', () => {
  it('does not allow a movement to consume reserved inventory', () => {
    expect(() => applyInventoryMovement({ onHandQuantity: 2, reservedQuantity: 1 }, -2)).toThrow();
  });

  it('reserves only available physical stock', () => {
    expect(reserveInventory({ onHandQuantity: 2, reservedQuantity: 1 }, 1)).toEqual({ onHandQuantity: 2, reservedQuantity: 2 });
    expect(() => reserveInventory({ onHandQuantity: 2, reservedQuantity: 1 }, 2)).toThrow();
  });

  it('prioritizes real prepacked stock before loose components', () => {
    expect(resolveBundleFulfillment({ prepackedAvailable: 1, componentAvailable: [1, 1], componentRequired: [1, 1] })).toBe('prepacked_bundle');
    expect(resolveBundleFulfillment({ prepackedAvailable: 0, componentAvailable: [1, 1], componentRequired: [1, 1] })).toBe('loose_components');
    expect(resolveBundleFulfillment({ prepackedAvailable: 0, componentAvailable: [1, 0], componentRequired: [1, 1] })).toBe('shortage');
  });

  it('moves a base unit into prepared stock without double counting it', () => {
    expect(transitionBaseToPreparedStock({ base: { onHandQuantity: 2, reservedQuantity: 1 }, preparedOnHandQuantity: 0, quantity: 1 })).toEqual({ base: { onHandQuantity: 1, reservedQuantity: 1 }, preparedOnHandQuantity: 1 });
  });
});
