# Production execution foundation

## Scope

`ProductionJob` is the execution record for a concrete physical
`ProductVariant` and its active Tooling assignment. The foundation owns status,
quantity, result counters and execution timestamps.

It does not own planning, orders, material requirements, warehouse movements,
queues, work centres, employees or Tooling shot-counter updates.

## Layer boundaries

- Domain: status-transition policy, progress calculation and Tooling eligibility
  policy live in `@okrylyaet/domain/production`.
- Application: Production commands and read models orchestrate the domain policy
  and persistence.
- Presentation: `/control/production` renders the registry, creation form and
  job workspace with the shared Form architecture and design-system primitives.
- Database: `production_job` references `product_variant` and `mold`. A database
  trigger enforces that newly selected Tooling is the active, non-archived,
  non-repair and serviceable assignment.

Production reads Tooling availability through its public application contract.
It does not query or mutate Tooling-owned tables from the presentation layer.

## Lifecycle

Allowed transitions are:

- Draft → Ready
- Ready → In Progress
- In Progress → Paused
- Paused → In Progress
- In Progress → Completed
- Draft, Ready, In Progress or Paused → Cancelled

All other transitions are rejected inside the transaction after locking the
current job. The first transition to In Progress sets `startedAt`. Completion
sets `completedAt`. Completed and Cancelled are terminal.

Completing a job does not increment Tooling shots and does not create inventory
or order effects in this sprint.
