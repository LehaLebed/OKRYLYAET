# OKRYLYAET

## Catalog Builder

The protected Control Panel now contains the Catalog Builder at
`/control/catalog`: Vehicles, Products, Configurations, Prices, Media and
Publications. See [catalog management](docs/architecture/catalog-management.md)
and the permanent [Decision Book](docs/decision-book.md) before changing
catalog behaviour.

OKRYLYAET is a manufacturer of durable fiberglass automotive body parts, based in Vladivostok. This repository will become the company platform: a public, SEO-first catalogue and a protected manufacturer workspace for catalog, stock, production, warehouse, customer, and content operations.

This is **not** an online-shop template. The product model must represent what the company makes, where it is available, and how it is manufactured.

## Foundation decision

The initial system is one TypeScript application in a pnpm monorepo:

- Next.js App Router for the public site, protected admin area, server-side logic, and versioned API routes;
- PostgreSQL as the single transactional source of truth;
- Drizzle ORM and SQL migrations when implementation begins;
- Zod for input, environment, and API validation;
- S3-compatible object storage for media;
- Auth.js for initial authentication, with a clean boundary for a future OIDC provider.

The executable foundation now includes a minimal public page, protected development control route, local Docker Compose configuration, vehicle-taxonomy and canonical-catalog migrations, and sales-channel publishing foundations. Product editing, checkout, production workflows, carrier integration, and live marketplace publication remain intentionally unimplemented.

## Business decisions

All approved business and product rules are maintained in the permanent
[Decision Book](docs/decision-book.md). Read it before implementing any
functionality that can affect products, configuration, manufacturing, stock,
vehicle fitment, customer behaviour, or public URLs.

## Local development on macOS

Use Node.js 22 LTS. The repository pins the package manager with `packageManager` and `.nvmrc`; enable Corepack before installing dependencies.

```bash
corepack enable
corepack prepare pnpm@11.9.0 --activate
cp .env.example .env.local
pnpm install
pnpm db:start
pnpm db:migrate
pnpm db:seed
pnpm dev
```

`pnpm db:start` uses Docker Desktop. If Docker is unavailable, install PostgreSQL 16 locally, create a database and role matching `DATABASE_URL` in `.env.local`, then run `pnpm db:migrate` and `pnpm db:seed`; the Compose command is the only step to skip.

Open `http://localhost:3000`, `http://localhost:3000/design-system`, and `http://localhost:3000/toyota/land-cruiser/100`. For local development only, open `/control`; it redirects to `/signin`, where the configured `DEV_AUTH_EMAIL` can enter through the clearly marked development flow. This provider is unavailable in production.

Run checks with `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm test:e2e`. See the full [macOS local setup guide](docs/development/local-setup-macos.md), including troubleshooting.

## Vehicle taxonomy

The first business-domain migration establishes the only public hierarchy: manufacturer → model → body/chassis. The runtime page query reads that taxonomy from PostgreSQL; no normal-runtime in-memory fallback exists. See [vehicle taxonomy](docs/development/vehicle-taxonomy.md).

## Sales-channel publishing

External sales channels are projections of the canonical OKRYLYAET catalog. The foundation supports audited CSV/XML exports, hosted-feed configuration, and mock direct-API adapters without storing credentials or implementing live publication. See [sales-channel architecture](docs/architecture/sales-channel-publishing.md).

## Canonical catalog foundation

The first catalog migration establishes global products/variants, commercial bundles, physical stock items, warehouse prices, immutable inventory movements, media metadata, and packaged shipping profiles. The controlled LC100 development seed is documented in [catalog-seed.md](docs/development/catalog-seed.md).

## Product configuration correction

For fenders, physical variants are only left and right. Reinforcement, holes, inserts, and similar preparation are reusable configuration options using the same base variant and mold; they do not create SKUs or ordinary inventory permutations. Read [product principles](docs/product-principles.md), [decision book](docs/decision-book.md), and [product configuration](docs/data-model/product-configuration.md) before changing these areas.

## Public LC100 catalog review

The current public review path is vehicle → commercial item → embedded configuration. Open `/toyota/land-cruiser/100` for the three database-backed cards, then choose the left or right fender to see the live configuration calculation. Public commercial routes use a stable `sellable_item.public_slug`, never a SKU. The pair is a commercial bundle page; side-specific pair configuration will follow its server-authoritative calculation policy.

## Product Workspace

Authenticated staff open `/control/products` to select a canonical product and then manage its content, media-role inventory, configuration scenario, price facts, production preparation and publishing state from `/control/products/{productId}`. See [Product Workspace UX](docs/ux/product-workspace.md).

## Vehicles control module

`/control/vehicles` is the operational view of the existing canonical vehicle taxonomy. It preserves `manufacturer → vehicle_model → vehicle_body` and enriches the body record with optional series, platform/chassis aliases, restyle phases, bidirectional compatibility, OEM references, media roles and SEO metadata. It does not create extra public URL levels.

## Customer workspace and internal orders

`/control/customers` is the commercial entry point for customer contacts, inquiries, future order/reservation links and operational history. It keeps inquiries separate from orders and uses existing production and inventory domains rather than duplicating them. Read [Customer Workspace architecture](docs/architecture/customer-workspace.md) and the [customer/order data model](docs/data-model/customers-and-orders.md) before extending this workflow.

## Read first

1. [Architecture overview](docs/architecture/overview.md)
2. [Domain-module boundaries](docs/architecture/domain-modules.md)
3. [Core data entities](docs/data-model/core-entities.md)
4. [Business data model and ERD](docs/data-model/business-data-model.md)
5. [Relational schema specification](docs/data-model/relational-schema.md)
6. [Statuses and enumerations](docs/data-model/statuses-and-enums.md)
7. [Transaction rules](docs/data-model/transaction-rules.md)
8. [Shipping and carrier integration](docs/architecture/shipping-and-carrier-integration.md)
9. [User workflows](docs/ux/user-workflows.md)
10. [Information architecture](docs/ux/information-architecture.md)
11. [Screen specifications](docs/ux/screen-specifications.md)
12. [Workflow schema extensions](docs/data-model/workflow-extensions.md)
13. [Inventory and production rules](docs/data-model/inventory-and-production.md)
14. [Roadmap](docs/roadmap.md)
15. [Agent instructions](AGENTS.md)
16. [Product principles](docs/product-principles.md)
17. [Decision book](docs/decision-book.md)

## Initial folder structure

```text
.
├── apps/
│   └── web/                         # One Next.js application (created in implementation phase)
│       └── src/
│           ├── app/                 # Public, admin, and /api/v1 route entry points
│           ├── modules/             # Business modules; no cross-module internals
│           ├── server/              # Shared database/auth/storage adapters only
│           ├── components/          # Shared presentational components only
│           └── lib/                 # Framework-neutral helpers
├── packages/
│   ├── config/                      # Shared TypeScript/lint/test configuration
│   └── domain-kernel/               # IDs, Result, dates; never business-specific logic
├── docs/
│   ├── adr/
│   ├── architecture/
│   └── data-model/
├── AGENTS.md
├── README.md
├── package.json                      # Added when the repository is initialized
└── pnpm-workspace.yaml               # Added when the repository is initialized
```

`apps/web` is intentionally one deployable application. Route groups will keep public and admin page concerns separate; business modules keep the underlying logic separate.

## Operating principle

Every business object has one owner and one canonical identifier. Products are not copied per warehouse, stock is not copied into products, and production capability is not treated as inventory.
