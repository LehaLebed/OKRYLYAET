# ADR 0005: Preserve Raw Demand Requests and Aggregate Through Reviewed Normalization

- Status: Accepted
- Date: 2026-07-24

## Context

Every request for a new vehicle/product is product-development evidence. Customers may use inconsistent names, and the requested vehicle may not yet exist in the canonical catalogue.

## Decision

Store every incoming submission as an immutable `demand_request`. Store matching and aggregation separately:

- `demand_request_normalization` records automatic or manual match suggestions and their review status.
- `demand_aggregate` is a canonical vehicle/configuration + requested-product-type bucket.
- Only accepted current normalization records contribute to aggregate statistics.

No automatic process may delete, merge, or overwrite raw customer wording.

## Consequences

- Duplicate suggestions are explainable and reversible.
- New vehicle demand exists even before a canonical VehicleGeneration is created.
- Statistics can be recalculated from the original submissions and accepted mappings.
