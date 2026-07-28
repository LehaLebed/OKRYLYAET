# Customer Workspace UX

## Primary question

**Who is this customer, what do they need, and what is the next truthful operational step?**

## Routes

- `/control/customers` — searchable customer directory.
- `/control/customers/new` — focused customer creation; phone is required.
- `/control/customers/[customerId]` — workspace with Overview, Contacts, Vehicles, Orders, Reservations, Production, Shipping, Notes and Timeline.
- `/control/orders` — internal-order foundation list.

## Guardrails

- Saving an availability question creates an inquiry, not an order.
- The workspace points to inventory first; it does not promise production.
- Regional delivery fields become required only for a transport-company order.
- Production is a separate next step requiring payment condition or explicit owner decision; the customer UI cannot trigger it implicitly.
- Timeline cards are history, not editable notes.
