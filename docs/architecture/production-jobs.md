# Production Jobs

## Decision

Sprint 21 introduces the first Manufacturing Execution System read and record
foundation. A `production_group` links related independent physical jobs; a
`production_job` is never a surrogate for an order item or bundle.

## Reason

The workshop must see the product it needs to make, its next operation, and its
blockers immediately. A commercial pair may progress unevenly through the
workshop.

## Consequences

- Stages are records in `production_stage_definition` and can be configured
  later without UI rewrites.
- Jobs persist immutable configuration and operation snapshots.
- Events and QC records are append-only history. Sprint 24 adds an explicit,
  one-job/one-item inventory receipt; shipping remains outside this sprint.
- The production dashboard reads job cards grouped by configured stage, rather
  than treating an order list as a workshop queue.

## Future notes

Assignment, attachments, shipping, time tracking, and staff permissions will
extend jobs through additive records and explicit commands.
