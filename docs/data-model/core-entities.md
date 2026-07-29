# Core Data Entities

## Modeling principles

- One fact has one canonical owner and identifier.
- IDs are opaque UUIDs; human-readable SKUs and slugs are unique business identifiers, not primary keys.
- Foreign keys express relationships. Do not store copied names, comma-separated IDs, or warehouse stock inside products.
- Product, warehouse, inventory, production, and order data have different lifecycles and must stay separate.
- Historical commercial records use immutable snapshots in addition to foreign-key references.

## Vehicle hierarchy

```text
vehicle_manufacturer
  └── vehicle_model
        └── vehicle_body_or_chassis
              └── vehicle_configuration (optional when body/facelift/drive side matters)
```

Manufacturer → Model → Body/chassis designation is the complete public taxonomy: Toyota → Land Cruiser → 100. Facelift, body width/style, steering side, market, trim, engine, drivetrain, door count, and wheelbase are optional fitment filters only when a product genuinely needs them. They must not create nested routes, canonical pages, or indexable filter combinations. The pre-migration technical `vehicle_generation` name must be corrected before the first full domain migration.

## Product and catalogue entities

| Entity | Purpose | Key relations |
|---|---|---|
| product | Durable product family, e.g. a front fender design | has many `product_variant` records |
| product_variant | Physical, sellable SKU; e.g. left or right fender | belongs to product; has inventory/fitments/media |
| product_fitment | Compatibility declaration | links variant to generation/configuration |
| product_media | Ordered media attachment and alt text | links product/variant to media asset |
| media_asset | Object storage metadata and processing state | has immutable storage keys |
| commercial_bundle | Sellable offer composed of physical items | has many `commercial_bundle_item` records |
| commercial_bundle_item | Quantity of a physical variant in a bundle | references `product_variant` |
| stock_item | An inventory-tracked physical unit | represents either one product variant or one prepacked bundle |

### Fenders: physical goods versus offer

A left fender and a right fender are separate `product_variant` records with their own SKUs. A discounted pair is a `commercial_bundle`, not a duplicated product. Its bundle items are:

```text
left-fender SKU  × 1
right-fender SKU × 1
```

The price module may give the bundle a discounted price. If a warehouse stores the pair as two loose fenders, inventory reserves and deducts the two real SKUs. If a warehouse stores a prepacked pair, its distinct `stock_item` is reserved and deducted; assembly into that stock item has already consumed the two real SKUs. See [the complete business model](business-data-model.md).

## Commercial and operational entities

| Entity | Purpose |
|---|---|
| warehouse | A stock/fulfillment location: initially Vladivostok and Yuzhno-Sakhalinsk sales warehouses. |
| warehouse_price | Price for one variant or commercial bundle at a warehouse, with validity dates and currency. |
| inventory_ledger_entry | Immutable physical stock movement for a variant at a warehouse. |
| inventory_balance | Current projected on-hand/reserved/available quantities for fast reads. |
| inventory_reservation | Time-bounded claim on available physical units. |
| mold / tool | A physical manufacturing mold and its registry/resource master data. |
| product_variant_mold | Many-to-many Tooling compatibility and the single active mold version for one physical ProductVariant; not production authorization. |
| mold_lifecycle_event | Immutable Tooling creation, activation, replacement, archive, maintenance and shot-counter history; not a production or R&D event. |
| production_job | Implemented execution-only job for a physical ProductVariant and its active serviceable mold; it has no planning, order, inventory or shot-counter side effects. |
| production_capability | Links a variant to a capable mold and production policy. |
| production_order | Request to manufacture a quantity of a physical variant. |
| customer | Customer business profile; may exist without a login. |
| customer_identity_link | Link from customer/person profile to authentication subject, when applicable. |
| order | Commercial order aggregate. |
| order_line | Immutable purchased item snapshot, referencing physical variant or bundle. |
| demand_signal | Customer request, unavailable-product interest, or product idea. |

## Page and SEO entities

Use a first-class `site_page` with stable canonical path and lifecycle state. `vehicle_page`, `product_page`, and `article_page` each have a one-to-one foreign key to both their subject and `site_page`. `seo_document` belongs to `site_page`.

This avoids generic polymorphic `entity_type/entity_id` references, which cannot be enforced by a database foreign key. It also makes redirects, canonical URLs, schema markup, and publication state consistent.

## State representation

Use explicit status fields constrained by enums/check constraints, accompanied by audit timestamps. Examples:

- product: draft, active, archived;
- warehouse availability: ready_to_ship, manufactured_on_demand, reserved, unavailable;
- production order: planned, queued, in_progress, quality_check, completed, cancelled;
- mold: draft, production, maintenance, repair, retired, archived.

Availability is a projection from inventory, reservations, production capability, and policy. It is not a hand-maintained product field.
