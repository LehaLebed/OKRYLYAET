# ADR 0004: Fulfill Bundles from Packed Stock Before Loose Components

- Status: Accepted
- Date: 2026-07-24

## Context

Warehouses can carry individual left/right fenders and physically prepacked fender pairs. A bundle must not cause stock duplication or automatic production work.

## Decision

For a bundle order at a selected warehouse, the fulfillment planner applies this policy:

1. Reserve available prepacked bundle stock first.
2. If insufficient, plan assembly from available loose component stock according to `bundle_item` quantities.
3. If components are insufficient, show the exact shortage and an eligible production suggestion.
4. Never create a ProductionOrder automatically. A staff member must explicitly create/approve it.

The policy is represented as a warehouse-level configuration value in the schema (`bundle_fulfillment_policy` JSONB initially) so future warehouses can use another priority without data redesign.

## Consequences

- One commercial order item may have one packed-bundle allocation or multiple loose-component allocations.
- Assembly is a separate auditable transaction, not an implicit inventory side effect.
- Production remains human-approved and is not conflated with availability messaging.
