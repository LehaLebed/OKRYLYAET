# Order Workspace

## Decision

`customer_order` is the operational commercial context linking a customer to canonical inventory reservations and Production Groups. It never owns inventory balances or physical production jobs.

## Flow

`Customer → Order → availability check → reservation OR Production Group → readiness → future shipment`.

## Consequences

- The order workspace asks for the next safe action rather than exposing raw database editing.
- Existing inventory availability is evaluated before production is suggested.
- A direct reservation only uses an exact generic-stock match. A configuration requiring preparation is displayed as adaptable and needs controlled review.
- Starting production is guarded by the existing payment-condition/manual-owner authorization record; this sprint does not implement payments.
- Timeline records are append-only commercial evidence.

## Future notes

Physical configured-stock matching and shipment booking belong to their own approved modules and will replace the aggregate-stock limitation without creating a second order model.
