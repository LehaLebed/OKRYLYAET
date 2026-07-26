# Sales-channel publishing

## Decision

OKRYLYAET is the canonical catalogue. A sales channel receives a normalized, point-in-time projection; it never owns product, stock, price, description, media, or availability data.

```mermaid
flowchart LR
  Catalog["Catalog public contract"] --> Projection["Normalized export record"]
  Pricing["Pricing public contract"] --> Projection
  Inventory["Inventory public contract"] --> Projection
  Media["Media public contract"] --> Projection
  Projection --> Rules["Channel overrides and policies"]
  Rules --> Adapter["SalesChannelAdapter"]
  Adapter --> File["CSV / XML export"]
  Adapter --> Feed["Hosted feed"]
  Adapter --> API["Direct API, later"]
```

The publishing module calls public queries from catalog, pricing, inventory, vehicles, shipping, and media. It must not query or mutate their tables. It stores only channel configuration, mapping, override, job, diagnostic, and outgoing-snapshot facts.

## Delivery methods

| Method | Foundation behavior | Later behavior |
|---|---|---|
| Download | Creates an auditable CSV/XML export job. | Staff downloads the generated artifact. |
| Hosted feed | Export profile has a non-secret public feed identifier. | A route serves the latest approved artifact. |
| Direct API | Sync jobs and item-level idempotency are represented. | A server-only adapter invokes the approved carrier/channel API. |

No browser code receives credentials. `channel_credential_reference` contains a provider and reference only; the secret itself belongs in an approved secret store or deployment environment.

## Price and availability resolution

Price source is one-way: canonical price or selected warehouse price. A rule may set a fixed price, fixed RUB markup, or percentage markup, then one rounding rule. A channel rule never references another channel rule, preventing loops.

Availability is a projection policy: exact quantity, boolean stock status, made-to-order, or hide when unavailable. Safety stock and selected/combined permitted warehouses are applied by inventory’s public availability query. Production quantities never appear unless a later policy explicitly permits a made-to-order statement.

## Safety and audit

- Every export/sync job has an account-scoped idempotency key.
- Every sync item stores the exact outgoing normalized snapshot and its redacted result snapshot.
- Dry runs validate without publishing.
- Errors are append-only diagnostics with redacted data.
- Retry reuses the intended idempotency key; it must not create another external listing.
- Deactivation is an explicit sync action; no automatic external deletion exists.

## Canonical catalog connection

Migration `0003_canonical_catalog_foundation` introduces `sellable_item`, `warehouse`, and `media_asset`, then replaces the Sprint 11 opaque publishing references with restrictive foreign keys. `resolveSalesChannelExportRecord` resolves a real variant or commercial bundle, effective warehouse price, available stock, and canonical product data into the normalized export record before a mock adapter creates CSV/XML. The protected development preview derives FarPost CSV, generic XML, Avito mock XML, and Japancar mock XML from the Vladivostok sales warehouse; it neither writes an export job nor publishes a listing. Hosted-feed delivery remains later work.

Configuration projections are deliberately bounded: a channel may publish the base product, an approved preset, or text describing available preparation. It must not create a listing for every possible option combination.
