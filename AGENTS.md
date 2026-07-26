# Instructions for Codex Agents

These rules are permanent for this repository.

1. The permanent business source of truth is `docs/decision-book.md`. Read it before implementing or changing business functionality. Extend it only after an explicit approved decision; never silently rewrite or contradict a prior decision.
2. Read `README.md` and relevant files under `docs/` before making changes. Before changing catalog, pricing, inventory, product configuration, production, or sales-channel logic, also read `docs/product-principles.md`, `docs/decision-book.md`, the applicable ADRs, and data-model documents.
3. Do not invent business rules. If requirements are unclear, conflicting, or materially affect data, pricing, stock, production, customer behavior, or SEO URLs, ask the user before implementing.
4. Preserve domain boundaries. A module must not access another module's internal implementation, database tables, repositories, or private types. Use the target module's public contract.
5. Keep inventory and production separate. Products are global; warehouse price, stock, reservations, and manufacturing capability are separate facts.
6. A fender pair is a commercial bundle of left and right physical SKUs. Do not create duplicated inventory for the bundle.
7. Never introduce major infrastructure—such as a new service, Redis, a queue, a worker, search cluster, Kubernetes, event streaming, or infrastructure-as-code—without explicit user approval and an ADR.
8. Do not change stable public URLs or data identifiers without documenting a migration/redirect plan.
9. Validate external input at application boundaries with Zod when implementation begins. Preserve database foreign keys and transactional integrity.
10. Avoid UI, schema, or authentication implementation that exceeds the approved task scope.
11. At the end of every task, summarize all modified files, state validation performed, and identify any open questions or assumptions.
12. Before implementing or modifying UI, read the approved documents under `docs/design/` and reuse shared components and semantic tokens from `apps/web/src/components/ui` and `apps/web/src/app/styles.css`. Do not create local duplicates of shared primitives.
13. Before changing configuration scenarios or production-operation mapping, read `docs/data-model/configuration-builder.md` and `docs/data-model/production-operations.md`. Never put product-family labels, groups, side applicability or operation mapping in React branches; configure them as product data.
