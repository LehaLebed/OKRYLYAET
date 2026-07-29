# Tooling foundation

The authenticated Tooling workspace lives at:

- `/control/tooling` — searchable registry;
- `/control/tooling/new` — create a registry record;
- `/control/tooling/{toolId}` — inspect, edit, archive or restore a record.

The foundation implements master data and the physical mold lifecycle. The
follow-up [maintenance lifecycle](tooling-maintenance.md) adds immutable shot
and service history without production orders, maintenance work orders, R&D,
analytics or mold-development projects.

## Ownership and persistence

The `tooling` application module owns the registry contract. It extends the
existing PostgreSQL `mold` table instead of creating a second representation of
the same physical asset. The Drizzle export `tool` is the canonical name for new
code; `mold` remains a compatibility alias for existing catalog relations.

Migration `0009_tooling_foundation` adds:

- identity: internal number, name, version and manufacturer;
- lifecycle: status, timestamps and archival timestamp;
- a legacy primary-product bridge plus existing physical-variant links;
- location and acquisition facts;
- current/max shot counters and service thresholds;
- internal notes.

Money is stored as integer minor units. Dates are date-only values. Records are
never deleted: archive changes status to `archived`, while restore returns the
record to `draft` so operational readiness is not assumed.

Migration `0011_tooling_product_integration` makes the existing
`product_variant_mold` bridge canonical for many-to-many compatibility. The
legacy `mold.product_id` becomes nullable and is not used to decide active
compatibility. See [Tooling product integration](tooling-product-integration.md).

## Statuses

The persisted values are:

| Value | Interface label | Meaning in this phase |
| --- | --- | --- |
| `draft` | Черновик | Registry record is being prepared. |
| `production` | В работе | The mold is marked as available for normal use. |
| `maintenance` | Обслуживание | Lifecycle state only; no service job is created. |
| `repair` | Ремонт | Lifecycle state only; no repair job is created. |
| `retired` | Выведена | The physical mold is no longer in normal use. |
| `archived` | Архив | The record is retained but excluded from active lists. |

## Resource indicator

The registry displays `currentShots / maxShots` and remaining resource percent.
The meter is green while at least 20% remains, yellow below 20%, and red when
the resource is exhausted or exceeded. These values are stored counters, not a
shot ledger. `serviceInterval` and `nextServiceAtShots` are scheduling hints
and are interpreted by the Tooling maintenance lifecycle.

## Forms and errors

Create and edit screens use the shared `Form`, `FormSection`, `FormGrid`,
`FormField`, native form controls and `StickyFormActions`. Dirty tracking,
reset, submit lifecycle, navigation protection, validation summary, accessible
error links and server-error mapping therefore use the shared form
architecture. Business validation stays in the Tooling input boundary, while
database constraint errors are translated by server actions.

Search filters also use `Form`, with discard protection disabled because a
filter submit is navigation rather than unsaved business data.

## Development data

The development seed contains exactly three LC100 mold records. They exercise a
healthy, warning and critical resource state. Do not add bulk demo records to
this seed.

## Extension boundary

The Tooling maintenance and product-integration sprints implement service/shot
history, physical-variant compatibility and active replacement only. Production
work, inventory, automatic write-off and R&D remain separate aggregates and
must use the Tooling public contract rather than encode events in `notes`.
