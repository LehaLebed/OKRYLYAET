# Customer Workspace

## Decision

The Customer Workspace is the commercial entry point for OKRYLYAET. It brings the customer, raw inquiries, canonical internal orders, inventory-reservation references, linked production groups and immutable history into one operational view. It is not a generic CRM.

## Reason

Staff first need to understand who asked, what was discussed, whether a compatible finished item can be reserved, and only then whether production is needed. These facts remain linked without treating a conversation as an order or an order as a production job.

## Boundaries

`customer` owns contact preferences and timeline. `customer_inquiry` owns the pre-commitment conversation. `customer_order` owns a commercial request and its order items. Inventory retains ownership of `inventory_reservation`; `customer_order_item_reservation` is only an explicit relationship. Production retains `production_group` and independent `production_job` ownership.

## Flow

```mermaid
flowchart LR
  C[Customer] --> I[Inquiry]
  I --> A{Compatible inventory?}
  A -->|yes| R[Inventory reservation]
  A -->|no| O[Internal order]
  O --> G[Production group]
  G --> J[Independent production jobs]
```

Production is never created merely because an inquiry exists. Its future creation remains conditional on a payment rule or explicit owner decision.
