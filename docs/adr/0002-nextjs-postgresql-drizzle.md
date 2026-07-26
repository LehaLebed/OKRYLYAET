# ADR 0002: Use One Next.js Application with PostgreSQL and Drizzle

- Status: Accepted
- Date: 2026-07-24

## Context

The MVP needs a public SEO website, protected manufacturer administration, server-side application logic, and versioned API routes. Splitting this into multiple applications and a separate API service is not justified at the current operating scale.

## Decision

Use one Next.js App Router application in a pnpm monorepo. It serves public pages, protected admin routes, server-side module use cases, and `/api/v1` routes where API consumers need stable contracts. Use PostgreSQL as source of truth, Drizzle ORM with SQL migrations for persistence, and Zod at all external boundaries.

Use Auth.js for initial authentication; maintain a clean identity boundary so an OIDC provider can later replace it. Store files in S3-compatible storage, with only metadata and object keys in PostgreSQL.

## Consequences

### Advantages

- A single deployable system is appropriate for a small team.
- Server-rendered public pages support vehicle-page SEO.
- PostgreSQL supports integrity, transactions, and reporting needed for inventory/production.
- Drizzle keeps SQL and schema control visible instead of hiding relational decisions.

### Disadvantages

- Next.js server routes are not a complete replacement for a large independently scaled API platform.
- Auth.js requires a deliberate strategy for email delivery, recovery, and future MFA.
- Long-running work must remain short/synchronous until a queue/worker is justified.

## Rejected for now

Separate NestJS API, multiple Next.js applications, Keycloak, Redis, queues, workers, OpenSearch, Kubernetes, Terraform, and microservices.

## Revisit when

Traffic, long-running tasks, independently evolving client applications, search requirements, or operational maturity demonstrate a concrete need.
