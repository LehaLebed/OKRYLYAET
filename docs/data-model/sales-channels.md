# Sales-channel data model

## Ownership

The sales-channels module owns channel account configuration, channel-specific mappings/overrides, export/sync jobs, and diagnostics. Canonical product, price, inventory, warehouse, vehicle, media, and shipping facts stay with their own modules.

| Table | Purpose | Key safeguards |
|---|---|---|
| `sales_channel` | Channel master and adapter identity. | Unique code and adapter key. |
| `sales_channel_account` | One configured business account for a channel. | Channel-scoped external account identity and status. |
| `channel_credential_reference` | Pointer to a secret, never a secret value. | No token/password columns. |
| `channel_category` | Imported/controlled channel category vocabulary. | Unique channel/external category ID. |
| `channel_category_mapping` | Internal category code → channel category. | Composite FK confirms category belongs to the channel. |
| `channel_listing` | One channel projection for one canonical sellable item. | Unique account/sellable item; external ID is a mapping only. |
| `channel_listing_override` | Channel title, description, condition, availability, lead-time override. | One row per listing. |
| `channel_listing_warehouse` | Explicit allowed inventory source(s). | One row per listing/warehouse. |
| `channel_listing_media` | Selected media/order for the external projection. | One row per listing/media asset. |
| `channel_price_rule` | One-way source, adjustment, rounding rule. | One active rule shape per listing; checks prevent ambiguous combinations. |
| `channel_export_profile` | Format and delivery configuration. | Supports download, hosted feed, and future direct API. |
| `channel_export_job` | Auditable generated export. | Snapshot plus idempotency key. |
| `channel_sync_job` | One operator-requested API synchronization. | Dry-run and account-scoped idempotency. |
| `channel_sync_item` | One listing action in a sync job. | Exact outgoing snapshot and item idempotency. |
| `channel_error` | Safe, redacted diagnostic record. | Never stores credential material. |

## Core relationships

```mermaid
erDiagram
  SALES_CHANNEL ||--o{ SALES_CHANNEL_ACCOUNT : has
  SALES_CHANNEL ||--o{ CHANNEL_CATEGORY : defines
  SALES_CHANNEL ||--o{ CHANNEL_CATEGORY_MAPPING : maps
  SALES_CHANNEL_ACCOUNT ||--o{ CHANNEL_LISTING : publishes
  CHANNEL_CATEGORY_MAPPING ||--o{ CHANNEL_LISTING : categorizes
  CHANNEL_LISTING ||--|| CHANNEL_LISTING_OVERRIDE : overrides
  CHANNEL_LISTING ||--o{ CHANNEL_LISTING_WAREHOUSE : sources
  CHANNEL_LISTING ||--o{ CHANNEL_LISTING_MEDIA : selects
  CHANNEL_LISTING ||--|| CHANNEL_PRICE_RULE : prices
  SALES_CHANNEL_ACCOUNT ||--o{ CHANNEL_EXPORT_PROFILE : configures
  CHANNEL_EXPORT_PROFILE ||--o{ CHANNEL_EXPORT_JOB : generates
  SALES_CHANNEL_ACCOUNT ||--o{ CHANNEL_SYNC_JOB : runs
  CHANNEL_SYNC_JOB ||--o{ CHANNEL_SYNC_ITEM : contains
  CHANNEL_LISTING ||--o{ CHANNEL_SYNC_ITEM : targets
```

`channel_listing.sellable_item_id`, `channel_listing_warehouse.warehouse_id`, and `channel_listing_media.media_asset_id` are deliberately UUID references until the owning tables are implemented. This is a temporary physical-schema limitation, not a second catalogue or inventory model.

## Job lifecycle

Export jobs: `queued → running → succeeded|failed|cancelled`.

Sync jobs: `queued → running → succeeded|partial_failure|failed|cancelled`; item statuses are `queued → running → succeeded|failed|skipped`.

Only a confirmed operator action creates a non-dry-run job. A retry uses the same intended idempotency key and records a new attempt/result rather than duplicating a listing.
