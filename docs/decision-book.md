# Decision Book

This is the permanent business and product rulebook for OKRYLYAET ERP. It is the
single source of truth for approved business decisions. Contributors, including
AI agents, must read it before implementing or changing business functionality.

Approved decisions are extended deliberately; they are never silently rewritten
or contradicted. A later decision that changes an earlier one must name the
superseded decision, explain why, and preserve its history.

## Configuration authoring

### Decision

Configuration groups, reusable options, visibility, commercial effects and production-operation mappings are authored as product data in Control.

### Reason

The owner must be able to build a new configurable product without source-code or seed-file changes.

### Consequences

The public configurator is a generic renderer. Reusable options are not duplicated solely because they are used by several products. Product-specific wording and effects remain attached through assignments and revisions.

## Product Philosophy

### Decision

The system is built around real manufacturing workflows. Business processes
shape the software; software must not force manufacturing to change.

### Reason

OKRYLYAET manufactures durable body parts in a real workshop. The platform must
save time, reduce mistakes, improve quality, and preserve practical knowledge.

### Consequences

- Operational screens answer a concrete daily-work question.
- Production, stock, quality control, and packaging remain separate concerns.
- New automation must support a confirmed workshop workflow before it is added.

### Future notes

Document a new workflow decision here before it becomes a cross-module rule.

## Catalog Authorship

### Decision

Everything visible on the public website originates in the Control Panel. The
public website is a read model of canonical published catalog data.

### Reason

The owner must be able to create, validate and publish catalog information
without SQL, seed files or source-code changes.

### Consequences

- Control creates and changes canonical vehicles, products, configuration,
  media associations, price revisions and publication states.
- Public pages do not carry demo-only product definitions or repair missing
  catalog facts.
- A product stays invisible until its publication guard passes.

### Future notes

The object-storage upload adapter may change, but `media_asset` and its
canonical associations must remain the source of truth.

## Public Vehicle Taxonomy

### Decision

The permanent public hierarchy is:

```text
Manufacturer → Vehicle Model → Body / Series
```

For example:

```text
Toyota → Land Cruiser → 100
```

The canonical URL is `/toyota/land-cruiser/100`.

### Reason

This is the customer-understandable catalog spine and the stable identity used
by public pages, fitment, SEO, and product discovery.

### Consequences

- `manufacturer`, `vehicle_model`, and `vehicle_body` remain stable canonical
  entities.
- Facelift, market, drivetrain, body style, chassis aliases, and similar facts
  are optional metadata or fitment filters, not public taxonomy levels.
- Internal metadata may enrich a body/series record but must not replace it or
  create nested canonical URLs by default.

### Future notes

Any public URL or identity change requires an explicit migration and redirect
plan.

## Product Model

### Decision

A product is one canonical, configurable manufactured item. Configuration
creates a selected configuration variant—a manufactured specification—not
another product or a routine new physical SKU. Physical left and right parts
remain distinct product variants and SKUs.

### Reason

This keeps the catalog understandable while preventing configuration choices
from multiplying products, variants, stock records, and molds.

### Consequences

- Reinforcement, holes, and inserts do not create ordinary new SKUs.
- Product identity is global; warehouses and sales channels must not duplicate
  products.
- Physical variants, commercial bundles, prices, stock, and production facts
  are modelled separately.

### Future notes

Create a new physical SKU only when a change creates a genuinely different
manufactured item with its own stock identity.

## Left, Right, and Pair

### Decision

Left, right, and pair are distinct public commercial selections for one product
family. A pair is a commercial bundle of one left and one right physical
variant; it is not duplicated inventory.

### Reason

Customers need to choose a single side or a complete set, while the workshop
and warehouse must retain the two physical components independently.

### Consequences

- Left and right are separate physical variants, SKUs, stock facts, fitment
  subjects, and mold relationships.
- The pair can use prepacked stock or loose left/right components according to
  the approved bundle-fulfilment policy.
- The pair creates one Production Group containing two independent Production
  Jobs: one for the left physical variant and one for the right physical
  variant.
- Pair execution is shared at the commercial/group level; each job freezes the
  component-specific configuration that applies to its physical product.

### Future notes

The public customer path is vehicle → product → configuration. Left, right, and
pair remain separate commercial cards or modes.

## Production Groups and Independent Jobs

### Decision

**This Sprint 21 decision supersedes the earlier pair-job model** in which a
pair was represented by one Production Job with two components. The production
model is now:

```text
Customer Order → Order Item → Production Group → Production Jobs
```

A pair creates one Production Group that contains two independent Production
Jobs: one left fender and one right fender. A job always represents one physical
manufactured product.

### Reason

The workshop makes physical products, not logical commercial pairs. Each side
can be at a different production stage, receive separate QC, complete on a
different date, or return to stock independently.

### Consequences

- Every Production Job owns its configuration snapshot, stage, operation
  history, QC, warehouse state, completion date, attachments, and future worker
  assignment.
- Production Group owns the relationship between jobs, customer/commercial
  context, pair identity, future packaging/shipment context, and calculated
  overall completion.
- A customer order may create several groups and jobs. A stock-replenishment
  job may exist without a customer order or group.
- Group status never hides an individual job's physical state.

### Future notes

Order and fulfillment entities will reference Production Group only when their
own approved schema exists. Until then, group commercial context is an immutable
snapshot, not an invented order foreign key.

## Configuration

### Decision

Configuration changes the manufactured product. Preparation options include
reinforcement, mounting holes, openings, mirror inserts, and other approved
work on the item. Supply accessories are a separate concept and do not change
the manufactured item.

### Reason

The workshop needs instructions for physical changes, whereas supplied items
such as future fitting kits do not alter the product itself.

### Consequences

- Configuration groups, customer wording, scope, applicability, pricing, and
  production effects are product data, never product-family branches in React.
- Preparation may affect price, weight, lead time, irreversible state, and
  production operations.
- Supply add-ons must not create preparation operations or alter the produced
  item.
- Reusable options may have product-specific wording and commercial or
  production overrides when genuinely appropriate.

### Future notes

Presets only preselect permitted choices. They create neither products nor
inventory and remain editable before acceptance.

## Manufacturing and Production Unit

### Decision

Manufacturing thinks in products, not customer orders. The fundamental
manufacturing entity is a Production Job, not a Customer Order.

### Reason

Workshop language is about what must be made, for example, “need a pair of
fenders,” whether or not that work serves one or several orders.

### Consequences

- One order may create multiple Production Groups and multiple production jobs.
- A Production Group connects related jobs created by one commercial pair or
  another approved manufacturing intent.
- A Production Job can serve stock replenishment or an allocated order.
- Ordinary production users do not need customer prices to perform work.

### Future notes

Production and inventory remain separate: completing a job does not become
stock until a receipt or direct allocation is recorded.

## Reinforcement

### Decision

Reinforcement is a preparation option, not a SKU. It happens during lay-up /
forming and may be changed only before that operation is complete.

### Reason

It uses the same left or right mold and changes the work performed during
manufacture rather than the physical identity of the part.

### Consequences

- Standard and reinforced remain choices in a configuration scenario.
- For a pair, execution is one shared choice and both components cannot differ.
- Reinforcement modifies or adds work during the forming operation.
- A reinforcement change is blocked after removal from the mold.

## Hole Preparation

### Decision

Hole preparation occurs after trimming. Once an opening is cut, that part of
the configuration is irreversible.

### Reason

Trimming boundaries and hole locations are imprinted by the mold, and cutting
physically changes the finished part.

### Consequences

- Cutting operations follow trimming in the production route.
- Narrow and wide molding-hole choices are mutually exclusive for the same
  component where the product data defines them that way.
- A later request to remove a cut opening cannot silently modify the accepted
  configuration; it requires a replacement or new-production decision.

## Embedded Inserts

### Decision

Embedded mirror inserts are preparation options installed after their required
hole preparation.

### Reason

The opening must exist before the insert can be fitted correctly.

### Consequences

- The production-operation mapping must express the cutting dependency before
  the insert-installation operation.
- Applicability, including a left-only rule where relevant, belongs to product
  configuration data rather than UI code.

## Manual Marking

### Decision

Manual marking is not a production stage.

### Reason

Reference geometry, trimming boundaries, and relevant hole locations already
come from the mold.

### Consequences

- The approved route contains no separate marking operation.
- Production documentation must not ask staff to invent geometry by hand.

## Configuration Lock and Accepted Snapshots

### Decision

Before irreversible operations, configuration may still change through an
explicit decision. After irreversible operations, it is immutable. Accepted
quotation, order, and production configurations are preserved as immutable
snapshots.

### Reason

The company must preserve exactly what was sold, approved, and made even when
future product options, wording, media, or prices change.

### Consequences

- No accepted configuration is silently mutated.
- Change requests record the prior snapshot, proposed change, effect, decision,
  decision-maker, and time.
- Completed cutting and embedded-insert installation block incompatible
  reversals.
- Historical commercial and production instructions never change because a
  scenario is edited later.

## Cancelled Orders and Configured Stock

### Decision

When production is cancelled before irreversible preparation, unfinished items
remain generic wherever possible and return to unprepared available stock. If
irreversible preparation has occurred, the item returns as exact configured
stock with its immutable configuration attached.

### Reason

A generic item can serve future customers; a cut or otherwise prepared item
must never be represented as an unprepared universal part.

### Consequences

- Reservations are released through inventory movements and reservations, not
  direct balance edits.
- Generic returned stock is `UNPREPARED`.
- Prepared returned stock is `PREPARED_CONFIGURED` and retains its exact
  configuration; `PARTIALLY_PREPARED` may be used when the approved workflow
  requires it.

## Product Workspace

### Decision

Product Workspace is the operational control centre for one product. It is not
a generic CRUD editor.

### Reason

Product decisions span content, media, configuration, price facts, production
preparation, and publishing state.

### Consequences

- Product Workspace should guide staff through relevant actions and status.
- It must use shared control-panel components and respect domain boundaries.
- It must not collapse warehouse, inventory, or production facts into the
  product record.

## Vehicles Module

### Decision

Vehicles are a canonical domain. Products reference canonical vehicles, and
vehicle compatibility belongs to the vehicle domain.

### Reason

Vehicle pages are important SEO assets and fitment must remain consistent across
catalog, configuration, publishing, and future knowledge content.

### Consequences

- Products reference canonical body/series fitment rather than copied vehicle
  labels.
- Compatibility, aliases, OEM references, media, and richer metadata enrich the
  canonical vehicle body without merging distinct vehicle identities.
- Toyota Land Cruiser 100, Toyota Land Cruiser 105, and Lexus LX470 remain
  distinct identities even when a product may fit more than one of them.

## Customer Workspace and Internal Orders

### Decision

The customer is the entry point of the commercial workflow. A customer has durable contact and fulfillment preferences; an inquiry is a pre-order conversation; an internal order is a separate commercial record. Production and inventory stay independent modules linked to the order only through explicit reservations and production groups.

### Reason

Availability questions must not quietly become orders or production jobs. Staff need one calm workspace that explains customer context, the next action, and linked operational facts without duplicating their source of truth.

### Consequences

- Pickup requires only a phone number.
- Regional transport-company fulfillment requires full recipient name, phone, city and transport company.
- Compatible finished inventory is considered for reservation before production is suggested.
- Production begins only when a payment condition is satisfied or an Owner makes an explicit manual decision.
- Customer history is append-only; it records the business event rather than allowing silent timeline edits.

## Media and Publishing

### Decision

Media is independent from product and option data. Sales channels are
projections of the canonical OKRYLYAET catalog, not competing sources of truth.

### Reason

Images, video, and documents serve multiple business contexts, while external
marketplaces have channel-specific formats and restrictions.

### Consequences

- Option help may use photographs or video without embedding media in option
  records.
- Marketplace projections do not enumerate every configuration: they publish a
  base item, approved preset, or approved availability wording.
- Channel overrides and mappings must not duplicate canonical products.

## UX

### Decision

The control panel should resemble professional SaaS software: calm, compact,
fast, minimal, and operational. The visual language is white with a blue accent
and restrained supporting grays.

### Reason

The system is used in a workshop and office environment; clarity and speed are
more valuable than decorative dashboards or ecommerce styling.

### Consequences

- Reuse the shared design system and semantic tokens.
- Screens use progressive disclosure, clear next actions, accessible keyboard
  behaviour, and responsive layouts for phone use in the workshop.
- Reference quality: Shopify, Stripe, Linear, and Figma.

## Future Rule

### Decision

Whenever a new architectural or business decision is approved, append it here.
Never silently change previously approved behaviour.

### Reason

A durable platform needs an auditable record of why cross-module rules exist.

### Consequences

- Future contributors must consult this document before implementing affected
  functionality.
- If a new approval supersedes a decision, add a dated replacement note rather
  than editing history invisibly.
