# Architecture Overview

## Purpose

Build a low-operations platform that supports OKRYLYAET now and can grow without rewriting the business model. The first delivery is a public catalogue and a manufacturer administration workspace in one application. It is deliberately not a generic storefront.

## Approved foundation

| Concern | Initial decision | Why now |
|---|---|---|
| Repository | pnpm monorepo | Keeps future packages possible without multiple repositories. |
| Application | One Next.js App Router application | One deployment, one team workflow, public SEO and admin together. |
| Server logic | Next.js server code and route handlers | Avoids a separate API service while retaining server-side boundaries. |
| API | Versioned routes only where a client/integration needs them (`/api/v1`) | Allows a future mobile app without exposing every internal use case. |
| Database | PostgreSQL | Correct transactional and relational model for stock, orders, and production. |
| Data access | Drizzle ORM plus reviewed SQL migrations | Typed queries without hiding the relational model. |
| Validation | Zod | One explicit validation layer at boundaries. |
| Media | S3-compatible object storage | Files stay outside deployments and the database. |
| Authentication | Auth.js initially | Lowest operational footprint; can be replaced by an OIDC provider later. |
| Carrier calculation | Carrier-neutral server-side adapter; Energia first | Keeps API credentials and vendor payloads out of browser/catalogue code. |
| Sales-channel publishing | Channel-neutral adapter and normalized projection | Supports exports, hosted feeds, and later APIs without marketplace fields in the catalog. |

## Logical shape

```mermaid
flowchart LR
  Browser["Public visitor / staff member"] --> Web["One Next.js application"]
  Web --> Public["Public SEO routes"]
  Web --> Admin["Protected admin routes"]
  Web --> API["/api/v1 routes"]
  Public --> Modules["Business modules"]
  Admin --> Modules
  API --> Modules
  Modules --> PG["PostgreSQL"]
  Modules --> S3["S3-compatible object storage"]
```

Public pages, admin routes, and API routes are delivery mechanisms. They must call a module's public application interface; they must not contain core business rules or database queries for another module.

## One application, clear seams

The application is a **modular monolith**. It is one process and initially one database, but each business module owns:

- its domain rules and application use cases;
- its database tables and migrations;
- its internal repository/query implementation;
- its public commands, queries, and explicitly published events.

For example, the orders module asks inventory to reserve two physical SKUs through an inventory command. It may not query or edit inventory tables directly.

## Authentication choice: Auth.js

Use Auth.js in the initial Next.js application, with a Drizzle adapter and PostgreSQL-backed sessions/accounts where appropriate. Begin with staff login and only add customer login when its exact journey is approved. Keep the platform's `user_profile`/customer records separate from Auth.js identity records, linked by the authentication subject ID.

Why this choice: it adds no new identity server to operate, fits the single-application MVP, and supports a later move to a managed OIDC provider or Keycloak without changing business ownership records.

Tradeoffs:

- **Advantages:** minimal initial infrastructure, familiar Next.js integration, no identity SaaS lock-in.
- **Disadvantages:** email delivery, password policy, recovery, and advanced MFA require deliberate implementation/selection; it is not an enterprise identity platform.
- **Alternative:** Clerk, Auth0, or Supabase Auth reduce identity implementation work and offer stronger managed MFA, but add subscription cost and provider dependency. Choose one later if customer accounts or staff MFA become urgent before internal capability exists.

## Explicit non-goals

The Foundation does not introduce Kubernetes, Redis, BullMQ, background workers, OpenSearch, microservices, Terraform, event streaming, or a separate Next.js/NestJS split. Each adds operational work without a demonstrated bottleneck.

Carrier calculations remain synchronous server-side requests in the MVP. An adapter boundary allows an Energia implementation now and additional carriers later without adding a service or worker.

## Evolution triggers

Add infrastructure only when evidence requires it:

| Trigger | Possible later addition |
|---|---|
| Slow or expensive catalogue search/faceting | Dedicated search index such as OpenSearch. |
| Long-running image conversion, exports, or integrations | Queue plus worker service; Redis/BullMQ or managed queue. |
| Sustained API/public-site scaling needs | Separate public and admin deployments, then API extraction if module boundaries remain sound. |
| High availability or many independently managed services | Container orchestration and infrastructure-as-code. |
| Heavy reporting harms transactional workloads | Read replica or analytics store. |

The data model and module contracts, rather than deployment topology, are the long-term investment.

## Executable foundation

The technical shell is one Next.js application with public/control route boundaries, Auth.js development access, Zod environment validation, reviewed Drizzle migrations, and local PostgreSQL Compose configuration. Executable domain work currently covers vehicle taxonomy and sales-channel publishing projections only. The full product/catalog, warehouse, inventory, production, shipping, quotation, and order schemas remain deliberately deferred to their approved implementation sprints.
