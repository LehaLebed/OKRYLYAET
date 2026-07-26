import { and, eq, sql } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';

import { closeDatabase, database } from './client';
import { createCustomer, createCustomerInquiry, createCustomerOrder, getCustomerWorkspace } from './customer-workspace';
import { customer, customerInquiry, customerOrder, customerTimelineEvent, vehicleBody } from './schema';
import { seedCustomerWorkspace } from './seed/customer-workspace';

const databaseAvailable = Boolean(process.env.DATABASE_URL);
const phone = `+7999${String(Date.now()).slice(-7)}`;

describe.skipIf(!databaseAvailable)('customer workspace PostgreSQL integration', () => {
  afterAll(async () => {
    const db = database();
    const [person] = await db.select({ id: customer.id }).from(customer).where(eq(customer.phone, phone)).limit(1);
    if (person) {
      await db.delete(customerTimelineEvent).where(eq(customerTimelineEvent.customerId, person.id));
      await db.delete(customerOrder).where(eq(customerOrder.customerId, person.id));
      await db.delete(customerInquiry).where(eq(customerInquiry.customerId, person.id));
      await db.delete(customer).where(eq(customer.id, person.id));
    }
    await closeDatabase();
  });

  it('persists the customer, immutable events and an inquiry without treating it as an order', async () => {
    const person = await createCustomer({ phone, fullName: 'Integration customer', fulfillmentPreference: 'pickup' }, 'integration-test');
    const inquiry = await createCustomerInquiry({ customerId: person.id, source: 'phone', context: 'Проверить наличие.' }, 'integration-test');
    const workspace = await getCustomerWorkspace(person.id);
    expect(workspace?.inquiries.map((item) => item.id)).toContain(inquiry.id);
    expect(workspace?.orders).toHaveLength(0);
    expect(workspace?.events.map((item) => item.type)).toEqual(expect.arrayContaining(['customer_created', 'inquiry_created']));
  });

  it('enforces regional-delivery fields through the database and retains order linkage', async () => {
    const [person] = await database().select({ id: customer.id }).from(customer).where(eq(customer.phone, phone)).limit(1);
    await expect(database().insert(customerOrder).values({ orderNumber: `BAD-${Date.now()}`, customerId: person.id, fulfillmentMethod: 'transport_company', recipientPhone: phone })).rejects.toThrow();
    const order = await createCustomerOrder({ customerId: person.id, fulfillmentMethod: 'pickup', recipientPhone: phone }, 'integration-test');
    const workspace = await getCustomerWorkspace(person.id);
    expect(workspace?.orders.map((item) => item.id)).toContain(order.id);
  });

  it('keeps the controlled development customer seed idempotent', async () => {
    await seedCustomerWorkspace();
    await seedCustomerWorkspace();
    expect(await database().select({ id: customer.id }).from(customer).where(eq(customer.phone, '+7 999 100-20-30'))).toHaveLength(1);
    expect(await database().select({ id: customerInquiry.id }).from(customerInquiry).innerJoin(customer, eq(customerInquiry.customerId, customer.id)).where(and(eq(customer.phone, '+7 999 100-20-30'), eq(customerInquiry.context, 'Интересует переднее левое крыло LC100. Нужна проверка наличия.')))).toHaveLength(1);
  });
});
