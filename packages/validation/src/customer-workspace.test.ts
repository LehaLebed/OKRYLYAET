import { describe, expect, it } from 'vitest';
import { customerInput, orderInput } from './customer-workspace.js';

describe('customer workspace validation', () => {
  it('accepts a pickup customer with a phone number', () => {
    expect(customerInput.parse({ phone: '+7 999 000-00-00', fulfillmentPreference: 'pickup' }).phone).toBe('+7 999 000-00-00');
  });

  it('requires recipient, city and transport company for regional shipping', () => {
    const result = orderInput.safeParse({ customerId: '00000000-0000-4000-8000-000000000001', fulfillmentMethod: 'transport_company', recipientPhone: '+79990000000' });
    expect(result.success).toBe(false);
  });
});
