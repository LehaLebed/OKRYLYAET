# Domain Modules and Boundaries

## Rule

A module may depend only on another module's public application interface. It may not import its internal repositories, ORM table definitions, database queries, or private types. No module writes another module's tables.

## Modules

| Module | Owns | Public responsibilities |
|---|---|---|
| identity | Auth.js integration, staff role assignments, profiles | Identify actor and authorize a permitted action. |
| vehicles | Manufacturer, vehicle model, generation, configuration | Resolve a canonical vehicle and its public identity. |
| catalog | Product presentation and vehicle fitments | Find products applicable to a vehicle; publish catalogue data. |
| products | Product families, physical sellable variants, media linkage | Define what a physical item is; never own warehouse stock. |
| variants | SKU attributes such as left/right, finish, revision | Resolve a specific sellable physical SKU. May be initially implemented inside `products`, but remains a named domain boundary. |
| pricing | Price lists, warehouse-specific prices, bundle offers | Return the applicable price without duplicating a product. |
| warehouses | Warehouse identity, location, fulfillment policy | Define where stock can be held or shipped. |
| inventory | Ledger, balances, reservations, adjustments | State what physical variant is available or reserved at each warehouse. |
| production | Production orders, queue, completion | Decide and track manufacture when stock is unavailable. |
| tooling (`molds`) | Mold registry, physical-variant compatibility, active version, resource counter and immutable lifecycle history | Establish the identity and declared state of a physical mold without owning production, inventory or R&D work. |
| orders | Customer order and immutable commercial snapshots | Request price and stock/production actions; preserve history. |
| customers | Customer and organization records, contact preferences | Manage customer business data independently from sign-in identity. |
| inquiries and quotes | Raw customer conversations, qualification, proposals, line instructions | Turn a message into a truthful commercial promise without overwriting raw communication. |
| demand tracking | Requests, out-of-stock interest, product ideas | Capture evidence for new products and production demand. |
| materials | Approximate levels, usage observations, warning thresholds, purchase reminders | Support daily awareness; does not become purchasing/accounting without approval. |
| product development | OEM original parts, preparation, owner-approved mold projects | Preserve development knowledge and enforce owner-only mold launch. |
| shipping | Shipping profiles, carrier origins, normalized delivery quotes | Resolve packages and delivery estimates through carrier-neutral adapters. |
| content | Articles and editorial content | Publish business-authored content. |
| SEO | Canonical routes, metadata, structured data, redirects | Maintain stable public discoverability. |
| sales channels | Channel accounts, projection rules, adapters, export/sync jobs, diagnostics | Publish audited projections without duplicating canonical catalog data. |

## Allowed dependency direction

```mermaid
flowchart TD
  Delivery["Pages, server actions, API routes"] --> App["Module application interfaces"]
  App --> Domain["Module domain rules"]
  App --> Infra["Module repositories / storage adapters"]
  Products --> Vehicles
  Catalog --> Products
  Catalog --> Vehicles
  Pricing --> Products
  Inventory --> Products
  Inventory --> Warehouses
  Production --> Products
  Production --> Molds
  Orders --> Pricing
  Orders --> Inventory
  Orders --> Production
  Orders --> Customers
  Orders --> InquiriesQuotes
  Shipping --> Inventory
  Shipping --> Warehouses
  Shipping --> Pricing
  Orders --> Shipping
  Production --> Materials
  ProductDevelopment --> Demand
  ProductDevelopment --> Molds
  ProductDevelopment --> Products
  SEO --> Catalog
  SEO --> Content
  SalesChannels["Sales channels"] --> Catalog
  SalesChannels --> Pricing
  SalesChannels --> Inventory
  SalesChannels --> Warehouses
  SalesChannels --> Shipping
  SalesChannels --> Content
```

Arrows mean a module uses the target's public contract. They do not permit reading target tables.

## Important collaboration examples

- **Order for a fender set:** orders resolves the commercial bundle through pricing, then invokes inventory to reserve one left SKU and one right SKU. If unavailable, it invokes production policy for each missing physical SKU. Orders does not decrement a quantity itself.
- **Catalogue availability:** catalog reads an availability projection published by inventory. It does not calculate availability from ledger rows on a public request.
- **Manufacturing eligibility:** production asks molds whether an active, serviceable mold supports the requested variant. It does not infer this from product text.
- **Vehicle page:** SEO owns the canonical route and metadata; it uses the public vehicle and catalog queries to render the page.

## Initial internal layout

```text
apps/web/src/modules/<module>/
  application/       # public commands, queries, use cases
  domain/            # entities, value objects, business invariants
  infrastructure/    # Drizzle repositories and external adapters
  presentation/      # route/page-specific adapters when necessary
  index.ts            # deliberately small public module surface
```

No generic `services/` directory is permitted. A shared `domain-kernel` may contain only truly generic primitives such as identifiers, money representation rules, result types, clock interfaces, and pagination. It must not become a hidden business module.
