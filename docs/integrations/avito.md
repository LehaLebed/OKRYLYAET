# Avito integration boundary

Avito is modeled as the `avito` adapter, but no account capability is assumed. The current foundation can validate and generate CSV/XML projections only; its mock API methods return `supported: false`.

Before any live integration, confirm account-specific access, supported vertical/category, authentication flow, pricing/stock semantics, media rules, rate limits, deletion policy, and current API specification. Create an ADR if those facts require a new business rule.
