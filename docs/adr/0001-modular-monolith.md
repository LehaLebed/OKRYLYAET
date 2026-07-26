# ADR 0001: Use a Modular Monolith for the MVP

- Status: Accepted
- Date: 2026-07-24

## Context

OKRYLYAET needs a platform that will eventually cover a public catalogue, warehouses, production, molds, orders, CRM, content, demand tracking, analytics, and mobile clients. The company is currently a small manufacturer without dedicated software engineering or DevOps staff.

## Decision

Build one deployable application with one PostgreSQL database and enforce modular business boundaries in code. Each module owns its data and exposes explicit application interfaces. Cross-module actions use public commands/queries, not direct table access or internal imports.

## Consequences

### Advantages

- One deployment and a straightforward operational model.
- Database transactions can protect inventory reservations and order workflows.
- Business modules still create viable future service boundaries.
- Faster iteration while business processes are still being discovered.

### Disadvantages

- All modules release together.
- Boundary violations must be actively prevented in code review and tests.
- One database remains a shared operational dependency.

## Rejected for now

Microservices, distributed event streaming, and independently deployed backend services. They would introduce network failures, deployment overhead, observability requirements, and distributed consistency problems before the organization has staff or evidence that needs them.

## Revisit when

A module has independently sustained load, distinct reliability needs, an external integration workload, or a dedicated team that benefits from independent deployment.
