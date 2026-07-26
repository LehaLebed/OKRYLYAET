import { describe, expect, it } from 'vitest';
import { canStartProduction, decideFulfillment, regionalDeliveryRequirements } from './customer-workflow.js';

describe('customer workflow policy', () => {
  it('reserves compatible physical inventory before suggesting production', () => {
    expect(decideFulfillment({ compatibleInventoryAvailable: true })).toBe('reserve_inventory');
    expect(decideFulfillment({ compatibleInventoryAvailable: false })).toBe('suggest_production');
  });

  it('does not start production from an inquiry without payment condition or an owner decision', () => {
    expect(canStartProduction({ paymentConditionMet: false, manualOwnerDecision: false })).toBe(false);
    expect(canStartProduction({ paymentConditionMet: true, manualOwnerDecision: false })).toBe(true);
    expect(canStartProduction({ paymentConditionMet: false, manualOwnerDecision: true })).toBe(true);
  });

  it('keeps pickup minimal but validates regional delivery details', () => {
    expect(regionalDeliveryRequirements({ fulfillmentMethod: 'pickup', phone: '+79990000000' }).valid).toBe(true);
    expect(regionalDeliveryRequirements({ fulfillmentMethod: 'transport_company', phone: '+79990000000' }).missing).toEqual(['fullName', 'city', 'transportCompany']);
  });
});
