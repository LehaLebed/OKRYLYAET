# Tooling product integration

This sprint connects physical molds to canonical physical product variants. It
does not authorize production, create orders, reserve inventory or add R&D
workflow.

## Compatibility model

`product_variant_mold` is the canonical many-to-many compatibility bridge:

- one mold may be linked to multiple physical ProductVariants;
- one ProductVariant may have multiple mold versions;
- archived bridge rows preserve removed historical associations;
- `mold.product_id` remains nullable only as a compatibility field for records
  created before this integration and is not the active-assignment source.

The project treats left and right fenders as separate physical ProductVariants.
Therefore “active mold for a product” is enforced per ProductVariant, while the
Product Workspace aggregates both sides on one family card.

## Mold versions

Each `mold` row represents one physical version and keeps its own:

- positive `version`;
- resource and service thresholds;
- shot counter;
- immutable lifecycle history;
- lifecycle status and archive state.

Version is displayed as `v1`, `v2`, and so on. Creating a newer version never
rewrites the resource or history of an older one.

## Active assignment and replacement

A partial unique index permits at most one active, non-archived
`product_variant_mold` row per ProductVariant. Switching the active mold runs in
one transaction:

1. lock the physical ProductVariant and its Tooling links;
2. verify the replacement is linked and is neither `archived` nor `repair`;
3. deactivate the current link, if present;
4. activate the selected replacement;
5. append `replaced` to the old mold history and `activated` to the new mold
   history.

The same command handles first activation when there is no current mold.
Idempotency keys prevent repeated submissions from duplicating lifecycle facts.
An active association cannot be removed in the mold master form; staff must
replace it first.

Archiving a mold deactivates its current ProductVariant links and appends an
`archived` event. It does not automatically select a replacement.

## Lifecycle events

The Tooling timeline includes:

- `created`;
- `activated`;
- `replaced`;
- `archived`;
- maintenance types, including planned maintenance and repair;
- shot-counter increments.

Activation and replacement events reference the physical ProductVariant.
Replacement also references the successor mold. All events remain append-only.

## Workspaces and dashboard

The Product Workspace has a dedicated **Матрицы** section. It groups compatible
molds by physical variant, marks the active version, and exposes the validated
activation/replacement command.

The Tooling card lists every linked ProductVariant and whether this mold is
active for it. The registry shows mold version and active/inactive state.
Dashboard counts include active molds, unused molds, archived molds and active
ProductVariants without an active mold.

## Development data

The seed still creates exactly three LC100 mold records. The eligible v1 left
and right molds are active for their existing physical variants. The v2 left
mold stays linked but inactive because it is in `repair`.

## Explicit exclusions

Compatibility and active assignment are Tooling declarations only. They do not
create or change:

- ProductionCapability or production orders;
- customer orders;
- inventory, reservations or warehouse facts;
- R&D projects;
- automatic mold creation.
