export type InventoryBalance = { onHandQuantity: number; reservedQuantity: number };

export function availableQuantity(balance: InventoryBalance): number {
  return balance.onHandQuantity - balance.reservedQuantity;
}

export function applyInventoryMovement(balance: InventoryBalance, quantityDelta: number): InventoryBalance {
  const next = { ...balance, onHandQuantity: balance.onHandQuantity + quantityDelta };
  if (!Number.isInteger(quantityDelta) || quantityDelta === 0 || next.onHandQuantity < next.reservedQuantity) throw new Error('Inventory movement would make available stock negative.');
  return next;
}

export function reserveInventory(balance: InventoryBalance, quantity: number): InventoryBalance {
  if (!Number.isInteger(quantity) || quantity <= 0 || availableQuantity(balance) < quantity) throw new Error('Insufficient available stock.');
  return { ...balance, reservedQuantity: balance.reservedQuantity + quantity };
}

export function resolveBundleFulfillment(input: { prepackedAvailable: number; componentAvailable: number[]; componentRequired: number[] }) {
  if (input.prepackedAvailable > 0) return 'prepacked_bundle' as const;
  if (input.componentAvailable.length !== input.componentRequired.length) throw new Error('Bundle component shape is invalid.');
  return input.componentAvailable.every((available, index) => available >= input.componentRequired[index]!) ? 'loose_components' as const : 'shortage' as const;
}

/** Planning invariant for a future preparation command: one base unit becomes one configured unit, never both. */
export function transitionBaseToPreparedStock(input: { base: InventoryBalance; preparedOnHandQuantity: number; quantity: number }) {
  if (!Number.isInteger(input.quantity) || input.quantity <= 0 || availableQuantity(input.base) < input.quantity) throw new Error('Insufficient base stock for preparation.');
  return { base: { ...input.base, onHandQuantity: input.base.onHandQuantity - input.quantity }, preparedOnHandQuantity: input.preparedOnHandQuantity + input.quantity };
}
