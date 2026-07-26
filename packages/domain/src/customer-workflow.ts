export type AvailabilityDecision = 'reserve_inventory' | 'suggest_production';

/** Inventory wins whenever a compatible finished item is available. */
export function decideFulfillment(input: { compatibleInventoryAvailable: boolean }): AvailabilityDecision {
  return input.compatibleInventoryAvailable ? 'reserve_inventory' : 'suggest_production';
}

/** Production is a deliberate commercial commitment, never an inquiry side effect. */
export function canStartProduction(input: { paymentConditionMet: boolean; manualOwnerDecision: boolean }) {
  return input.paymentConditionMet || input.manualOwnerDecision;
}

export function regionalDeliveryRequirements(input: { fulfillmentMethod: 'pickup' | 'transport_company'; fullName?: string | null; phone?: string | null; city?: string | null; transportCompany?: string | null }) {
  const hasPhone = Boolean(input.phone?.trim());
  if (input.fulfillmentMethod === 'pickup') return { valid: hasPhone, missing: hasPhone ? [] : ['phone'] };
  const required = [['fullName', input.fullName], ['phone', input.phone], ['city', input.city], ['transportCompany', input.transportCompany]] as const;
  return { valid: required.every(([, value]) => Boolean(value?.trim())), missing: required.filter(([, value]) => !value?.trim()).map(([key]) => key) };
}
