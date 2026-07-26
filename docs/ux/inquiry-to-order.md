# Inquiry to Order

## Primary question

**What can we truthfully offer this customer, and what must happen next?**

## Guided journey

| Step | Staff action | System responsibility | Guardrail |
|---|---|---|---|
| 1. Capture | Create Inquiry from FarPost/manual message | Preserve source, received time, raw message, customer contact | Never force a lead/order before the conversation is meaningful. |
| 2. Identify | Find/create customer or lead | Suggest matches by contact; retain source message | Do not silently merge people. |
| 3. Fit vehicle | Choose vehicle hierarchy and only relevant configuration | Show verified fitments and unsupported-vehicle demand action | Never promise fitment from an unverified match. |
| 4. Select item | Choose variant/bundle and quantity | Show availability by Vladivostok/Yuzhno-Sakhalinsk and bundle fulfillment form | Product exists once; warehouse does not create a duplicate. |
| 5. Configure | Choose standard/reinforced and permitted modifications | Reveal holes/mounts/notes only when selected | Custom instructions belong to this line, not global product text. |
| 6. Fulfillment | Choose pickup/local/carrier and warehouse | Validate selected warehouse can fulfill or show shortage | Do not assume warehouse from city alone. |
| 7. Delivery | Select city/terminal and calculate estimate | Resolve ShippingProfile, origin, and server-side Energia quote | Quote is an estimate, never a binding shipment booking. |
| 8. Commit | Save lead, quote, or order | Snapshot chosen data only when confirmed | Price exception/reservation requires confirmation. |

## Decision paths

```mermaid
flowchart TD
  A[New inquiry] --> B{Known customer?}
  B -->|yes| C[Open customer/lead]
  B -->|no| D[Create lead]
  C --> E[Vehicle + product selection]
  D --> E
  E --> F{Verified fitment?}
  F -->|no| G[Record demand request / clarify]
  F -->|yes| H[Execution + custom notes]
  H --> I{Stock available?}
  I -->|yes| J[Delivery / quote]
  I -->|no| K[Show shortage + production suggestion]
  K --> J
  J --> L{Customer commits?}
  L -->|quote| M[Save quote]
  L -->|order| N[Confirm order and reserve]
  L -->|not yet| O[Keep inquiry/lead with follow-up]
```

## Standard, reinforced, and custom work

The screen begins with an execution selector. It must show a concise difference in lead time/price only from approved variant/price data. Selecting reinforced may change the physical fulfillment requirement; therefore it must resolve to an approved execution/variant, not free text.

Holes, embedded mounting elements, and other modifications use repeatable line instructions: type, location/reference, quantity, notes, optional reference photo, customer approval state. They are visible to production and QC but do not appear to unrelated roles. They need explicit review before production starts.

## Conversion rules

- **Inquiry:** raw communication and next follow-up; no commercial commitment.
- **Lead:** qualified commercial opportunity; may aggregate several messages.
- **Quote:** proposed configuration, price, warehouse, and delivery estimate with expiry; no stock reservation.
- **Order:** confirmed commercial record; snapshots and allocations are immutable after confirmation.

The approved schema has Customer, Lead, Order, and OrderItem but not separate Inquiry, Quote, or line-customization entities. These are documented data-model gaps; do not simulate them with unstructured notes when implementation begins.

## Confirmation requirements

- Customer merge, fitment override, price exception, and manual warehouse override need explicit confirmation/reason.
- Creating an order confirms snapshots; reserving stock is a distinct auditable action.
- Selecting “suggest production” does not create a ProductionOrder. Staff must separately create and approve it.

## Mobile target

Answer a common stocked inquiry from an existing customer in 4–6 focused actions. Keep message, availability, execution, and quote result visible in a single vertical flow; defer history and optional details behind expandable sections.
