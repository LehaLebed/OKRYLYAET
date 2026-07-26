# Foundation and MVP Roadmap

## Sprint 27 — Customer Workspace & Orders Foundation

Introduces the canonical customer, inquiry and internal-order foundation with immutable customer timeline events and explicit links to existing inventory reservations and production groups. Payment collection, quotation conversion, shipment booking, automatic allocation and customer self-service remain intentionally deferred.

## Sprint 26 — Configuration Studio

Configuration Studio completes Control-side authoring for reusable configuration groups, options, commercial-effect revisions, applicability rules, production-operation mappings and a live public-renderer preview. It is additive and leaves public product identities unchanged.

## Phase 0 — Architecture foundation (current)

Deliver and approve the architecture documents, domain glossary, data ownership model, and core business rules. No runtime implementation belongs in this phase.

Exit criteria: approved modular-monolith approach, identity choice, vehicle-page granularity, warehouse pricing/reservation rules, and fender-bundle rule.

## Phase 1 — Repository and technical baseline

Initialize the pnpm monorepo and one Next.js application. Add code-quality tooling, environment validation, testing baseline, PostgreSQL connection foundation, Drizzle configuration, and deployment documentation.

Do not build catalogue UI or migrations until the core ERD and operational workflows are approved. The workflow documentation is now approved; the next design gate is approval of its explicit extension entities before schema work.

**Sprint 5 status:** executable monorepo foundation created: Next.js app, Auth.js development foundation, Drizzle technical schema source, Docker Compose, validation, lint/test configuration, and CI foundation. No business-domain migration is included.

## Phase 2 — Core master data

Implement modules and migrations for vehicles, product families, physical variants, fitments, warehouses, media metadata, and SEO page identity. Create only admin workflows necessary to enter verified master data.

**Sprint 10 status:** vehicle taxonomy now has executable additive migrations, an idempotent development seed, a PostgreSQL-backed normal-runtime read model, scoped validation and integration-test coverage, and macOS setup/troubleshooting guidance. Product fitment remains deferred.

**Sprint 11 status:** sales-channel publishing foundation adds canonical projections, channel/account/mapping/job schema, CSV/XML exporters, mock FarPost/Avito/Japancar adapters, and a protected channel-status placeholder. Live channel credentials and APIs remain deliberately deferred.

**Sprint 12 status:** additive canonical catalog foundation introduces products, variants, bundles, sellable/stock items, warehouse pricing, immutable inventory ledger/projection, media metadata, packaged shipping profiles, development seed data, vehicle product previews, and channel-export read models. Checkout, product editing, live feeds, and production workflows remain deferred.

**Sprint 13 status:** corrected the catalog model so reinforcement and preparation are configurable options, not physical variants. Added option/rule/preset/snapshot foundations, prepared-stock linkage, development configurator preview, and controlled migration of the Sprint 12 development records.

Exit criteria: a product variant exists once, fitment is explicit, and a vehicle/page can be identified canonically.

## Phase 3 — Inventory, pricing, molds, and production

Implement ledger-based inventory, warehouse-specific prices, reservations, mold lifecycle, production capabilities, and production orders. Define transactional tests for transfers, reservations, fender sets, manufacture-on-demand, and human-approved production. Add production task/QC/packaging workflow entities only after their schema extension is approved.

Exit criteria: two physical fenders in a bundle allocate two actual SKUs; stock and production are never conflated.

## Phase 4 — Public SEO catalogue

Build public vehicle and product pages, stable URL rules, metadata, structured data, sitemap, media delivery, and availability messaging. The site communicates durability, OEM-first mold preparation, vinyl ester resin, and problem solving—not price competition.

Exit criteria: public pages are indexable, canonical, content-complete, and backed by approved catalogue data.

## Phase 5 — Orders and customer operations

Implement inquiries, leads, quotations, orders, line customizations, warehouse fulfillment selection, demand signals, and role-based staff access controls. Add approved task/QC, material-observation, shipment, and local-delivery extensions in this operational phase. Customer accounts remain separate.

## Phase 6 — Growth features, by evidence

Add analytics, richer CRM, notification automation, mobile API consumers, a queue/worker, search index, and infrastructure automation only in response to measured needs and approved design decisions.
# Sprint 16 — configuration builder and operations foundation

Implemented additive scenario/group, reusable-operation and mapping foundations. Next: controlled CRUD commands, scenario publication validation, immutable accepted snapshots, and production-job execution screens.

# Sprint 18 — Product Workspace

The control panel now has a product-level workspace consolidating content, media roles, configuration summary, warehouse prices, production preparation and publishing placeholders. Object-storage upload, drag-and-drop media ordering, price audit history and channel publication commands remain future controlled workflows.

# Sprint 21 — Production Jobs

The MES foundation uses `Production Group → independent Production Jobs`: a
commercial pair is one group with separate left/right physical jobs. The first
increment provides configurable stage definitions, immutable job/operation
snapshots, event and QC history, PostgreSQL read models, a workshop dashboard,
and a job workspace. Inventory receipt, shipping, payments, worker permissions,
barcode scanning, and time tracking remain deferred.
# Roadmap

## Current public-catalog milestone

The LC100 vehicle page now links to database-backed commercial product pages. Single left/right physical variants use the embedded generic configurator. The next customer-catalog increment is component-scoped pair configuration with a server-authoritative shared-execution calculation; it must precede public ordering.
# Sprint 25 — Catalog Builder

Catalog authoring has moved from development seed files into the Control Panel.
The owner can create the canonical vehicle spine, create a draft product with a
physical variant and fitment, register product media, revise warehouse price,
assemble a first configuration scenario and publish only after server-side
validation. The next catalog increment should add complete option/assignment
editing and production S3 upload adapter support, not a second catalog model.
