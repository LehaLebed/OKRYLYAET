# Relational Schema Specification

## Scope

This is the implementation-ready PostgreSQL design for the approved business model. It is **not** a migration and deliberately contains no Drizzle or application code. Names are `snake_case`; the customer-order table is named `customer_order` because `order` is reserved SQL vocabulary.

## Shared conventions

`NN` means `NOT NULL`; `N` means nullable. All identifiers are `uuid`; the concrete UUIDv7/default mechanism is selected when migrations are approved. All mutable business tables use `created_at timestamptz NN`, `updated_at timestamptz NN`, `created_by_subject text N`, and `updated_by_subject text N`. `*_subject` is an Auth.js/OIDC subject, intentionally not a foreign key to keep identity-provider replacement possible.

| Audit profile | Requirement |
|---|---|
| **M** — mutable master | Standard audit columns; archive with `archived_at timestamptz N`, `archived_by_subject text N`, `archive_reason text N`; never hard-delete while referenced. |
| **E** — immutable event | `occurred_at timestamptz NN`, `recorded_at timestamptz NN`, `recorded_by_subject text NN`, `idempotency_key uuid NN`; no update/delete. Correct through a new reversal event. |
| **S** — commercial snapshot | Standard creation audit plus confirmation/cancellation actor/time; no mutation of captured commercial fields after confirmation. Never hard-delete. |
| **J** — join/assignment | `created_at timestamptz NN`, `created_by_subject text N`; hard-delete only before publication/use and only if unreferenced; otherwise archive or supersede. |

Unless specified, `updated_at` is maintained by the application transaction; audit values must come from the authenticated server-side actor, not a browser payload. Status constraints use the dictionaries in [statuses-and-enums.md](statuses-and-enums.md).

## Sales-channel publishing extension

The executable sales-channel projection schema is documented in [sales-channels.md](sales-channels.md) and implemented by additive migration `0002_sales_channel_publishing`. It owns channel configuration, overrides, job/audit records, and redacted diagnostics only. Until the approved catalog, warehouse, and media tables are physically migrated, their IDs are opaque UUID references in this module; no shadow product, stock, price, or media tables are introduced.

## Sprint 13 product-configuration correction

Physical ProductVariants are left/right base identities only. Reinforcement, holes, inserts, and molding preparation are normalized options and immutable configuration snapshots; see [product-configuration.md](product-configuration.md). Migration `0004_configurable_product_architecture` archives/transforms only known Sprint 12 development records. Unknown active reinforced records intentionally stop the migration for explicit manual mapping.

## Vehicle and fitment tables

### Sprint 9 taxonomy correction

The executable public taxonomy is `manufacturer → vehicle_model → vehicle_body`; `vehicle_body` is the canonical page subject and has the unique route identity `(manufacturer.slug, vehicle_model.slug, vehicle_body.slug)`. Fitment attributes are optional values exposed only for relevant products. They do not create public taxonomy levels, routes, or canonical pages.

The original draft terms `vehicle_generation` and `vehicle_configuration` below are retained only as historical conceptual notes and must not be implemented as a public hierarchy. The approved executable design replaces their public-page role with `vehicle_body`; any future product-fitment, demand, or compatibility relation must target `vehicle_body` and use `vehicle_body_attribute` only when a filter genuinely affects fitment. This is an approved taxonomy correction, not a new business rule.

### `manufacturer`

- **Purpose:** canonical vehicle maker.
- **Columns:** `id uuid NN`; `name text NN`; `slug text NN`; `country_code char(2) N`; `status text NN`.
- **PK/FKs:** PK `id`; no FKs.
- **Constraints/indexes:** unique `slug`; check `status IN ('draft','active','archived')`; index `(status, name)`.
- **Deletion/audit:** M; archive only after dependent models are retired.

### `vehicle_model`

- **Purpose:** a named range under a manufacturer.
- **Columns:** `id uuid NN`; `manufacturer_id uuid NN`; `name text NN`; `slug text NN`; `status text NN`.
- **PK/FKs:** PK `id`; FK `manufacturer_id → manufacturer(id)` restrict delete.
- **Constraints/indexes:** unique `(manufacturer_id, slug)`; status check; indexes `manufacturer_id`, `(status, name)`.
- **Deletion/audit:** M; archive rather than delete when bodies exist.

### `vehicle_generation`

- **Purpose:** fitment/SEO-level vehicle generation or chassis identity.
- **Columns:** `id uuid NN`; `vehicle_model_id uuid NN`; `name text NN`; `generation_code text N`; `chassis_code text N`; `production_year_from smallint NN`; `production_year_to smallint N`; `status text NN`.
- **PK/FKs:** PK `id`; FK `vehicle_model_id → vehicle_model` restrict.
- **Constraints/indexes:** unique `(vehicle_model_id, name)`; unique partial indexes on non-null `(vehicle_model_id, generation_code)` and `(vehicle_model_id, chassis_code)`; check `production_year_from BETWEEN 1886 AND 2200` and `production_year_to IS NULL OR production_year_to >= production_year_from`; status check; index `(vehicle_model_id, production_year_from, production_year_to)`.
- **Deletion/audit:** M; archive preserves fitment, SEO, orders, and demand history.

### `vehicle_configuration`

- **Purpose:** only a fitment-critical variation below a generation.
- **Columns:** `id uuid NN`; `vehicle_generation_id uuid NN`; `facelift_phase text N`; `body_style text N`; `steering_side text N`; `engine_code text N`; `drivetrain text N`; `trim_name text N`; `door_count smallint N`; `wheelbase_mm smallint N`; `market_code text N`; `status text NN`.
- **PK/FKs:** PK `id`; FK `vehicle_generation_id → vehicle_generation` restrict.
- **Constraints/indexes:** configuration-value checks from the dictionary; check `num_nonnulls(facelift_phase, body_style, steering_side, engine_code, drivetrain, trim_name, door_count, wheelbase_mm, market_code) > 0`; check doors `BETWEEN 2 AND 6`, wheelbase `> 0`; unique index on a normalized configuration fingerprint per generation; indexes `vehicle_generation_id`, `(status, body_style, facelift_phase)`.
- **Deletion/audit:** M; archive, never delete after use in fitment/demand.

### `product_fitment`

- **Purpose:** verified relation from a physical variant to a generation or more precise configuration.
- **Columns:** `id uuid NN`; `product_variant_id uuid NN`; `vehicle_generation_id uuid NN`; `vehicle_configuration_id uuid N`; `fitment_status text NN`; `notes text N`; `verified_at timestamptz N`; `verified_by_subject text N`.
- **PK/FKs:** PK `id`; FKs to `product_variant`, `vehicle_generation`, and optional `vehicle_configuration`, all restrict.
- **Constraints/indexes:** unique `(product_variant_id, vehicle_generation_id, vehicle_configuration_id) NULLS NOT DISTINCT`; status check; index `(vehicle_generation_id, fitment_status)` and `(vehicle_configuration_id, fitment_status)`; deferred trigger requires a supplied configuration to belong to the supplied generation.
- **Deletion/audit:** M; retire/archive an incorrect fitment; retain verification history.

## Product, bundle, offer, and stock-item tables

### `product`

- **Purpose:** one global product family/design, never warehouse-specific.
- **Columns:** `id uuid NN`; `internal_code text NN`; `name text NN`; `product_type text NN`; `description text N`; `status text NN`.
- **PK/FKs:** PK `id`; no FKs.
- **Constraints/indexes:** unique `internal_code`; unique active normalized name/type index if business approves it; product-type and status checks; indexes `(status, product_type)`, full-text/search index deferred until search requirements are proven.
- **Deletion/audit:** M; archive only. A product with historical variants/orders is never deleted.

### `product_variant`

- **Purpose:** a physically distinct manufactured SKU, including distinct left/right fenders.
- **Columns:** `id uuid NN`; `product_id uuid NN`; `sku text NN`; `side text NN`; `finish text N`; `revision text NN`; `weight_kg numeric(10,3) N`; `length_mm integer N`; `width_mm integer N`; `height_mm integer N`; `is_active boolean NN`.
- **PK/FKs:** PK `id`; FK `product_id → product` restrict.
- **Constraints/indexes:** unique `sku`; fender-side policy enforced by deferred trigger: `front_fender` needs left/right, non-sided products use `not_applicable`; dimensional/weight checks `> 0`; indexes `product_id`, `(is_active, side)`, `(product_id, revision)`.
- **Deletion/audit:** M; set inactive/archive, never delete after stock/production/order reference.

### `bundle`

- **Purpose:** commercial set definition, such as a discounted fender pair.
- **Columns:** `id uuid NN`; `bundle_code text NN`; `name text NN`; `status text NN`; `description text N`.
- **PK/FKs:** PK `id`; no FKs.
- **Constraints/indexes:** unique `bundle_code`; status check; index `(status, name)`; a deferred trigger prevents activation without at least one BundleItem.
- **Deletion/audit:** M; archive, never delete after sale or assembly reference.

### `bundle_item`

- **Purpose:** the required physical components of a Bundle.
- **Columns:** `bundle_id uuid NN`; `product_variant_id uuid NN`; `quantity numeric(14,3) NN`; `sort_order smallint NN`.
- **PK/FKs:** composite PK `(bundle_id, product_variant_id)`; FKs to `bundle` and `product_variant` restrict.
- **Constraints/indexes:** check `quantity > 0`, `sort_order >= 0`; unique `(bundle_id, sort_order)`; index `product_variant_id`.
- **Deletion/audit:** J; can be revised only while bundle is draft. After activation, create a versioned successor bundle instead of rewriting a sold composition.

### `sellable_item`

- **Purpose:** one commercial target for prices and order lines.
- **Columns:** `id uuid NN`; `item_type text NN`; `product_variant_id uuid N`; `bundle_id uuid N`; `is_active boolean NN`.
- **PK/FKs:** PK `id`; optional FKs to `product_variant` and `bundle`, restrict.
- **Constraints/indexes:** exclusive-or check `(product_variant_id IS NOT NULL) <> (bundle_id IS NOT NULL)`; check type matches populated target; unique partial `product_variant_id WHERE product_variant_id IS NOT NULL`; unique partial `bundle_id WHERE bundle_id IS NOT NULL`; indexes `(is_active, item_type)`.
- **Deletion/audit:** M; deactivate/archive, never delete once priced or ordered.

### `stock_item`

- **Purpose:** a physical inventory form, either an individual variant or real prepacked bundle.
- **Columns:** `id uuid NN`; `stock_item_type text NN`; `sku text NN`; `product_variant_id uuid N`; `bundle_id uuid N`; `unit_of_measure text NN`; `is_active boolean NN`.
- **PK/FKs:** PK `id`; optional FKs to `product_variant` and `bundle`, restrict.
- **Constraints/indexes:** same exclusive-or target check; type/target match check; `unit_of_measure='ea'` for initial parts/packages; unique `sku`; unique partial `product_variant_id`; unique partial `bundle_id`; index `(is_active, stock_item_type)`.
- **Deletion/audit:** M; deactivate only after all balances are zero and no active reservation exists; historical stock items remain.

## Warehouse and inventory tables

### `warehouse`

- **Purpose:** one physical production or sales location.
- **Columns:** `id uuid NN`; `code text NN`; `name text NN`; `warehouse_type text NN`; `city text NN`; `address_text text N`; `status text NN`; `bundle_fulfillment_policy jsonb NN`.
- **PK/FKs:** PK `id`; no FKs.
- **Constraints/indexes:** unique `code`; warehouse/status checks; check `warehouse_type <> 'production' OR city = 'Vladivostok'`; unique partial active production warehouse index `WHERE warehouse_type='production' AND status='active'`; check policy contains an ordered `priority` array, default `{"priority":["prepacked_bundle","loose_components"]}`; indexes `(status, warehouse_type)`, `city`.
- **Deletion/audit:** M; archive only. Initial records are Vladivostok production, Vladivostok sales, and Yuzhno-Sakhalinsk sales.

### `warehouse_inventory`

- **Purpose:** locked current balance projection for one warehouse and physical StockItem.
- **Columns:** `id uuid NN`; `warehouse_id uuid NN`; `stock_item_id uuid NN`; `on_hand_quantity numeric(14,3) NN`; `reserved_quantity numeric(14,3) NN`; `available_quantity numeric(14,3) GENERATED ALWAYS AS (on_hand_quantity - reserved_quantity) STORED`; `updated_at timestamptz NN`.
- **PK/FKs:** PK `id`; FKs to `warehouse` and `stock_item`, restrict.
- **Constraints/indexes:** unique `(warehouse_id, stock_item_id)`; checks `on_hand_quantity >= 0`, `reserved_quantity >= 0`, `reserved_quantity <= on_hand_quantity`; index `(warehouse_id, available_quantity)` and `stock_item_id`.
- **Deletion/audit:** M-like operational row; no archive while movements exist. Zero rows remain for audit/rebuild; no hard delete after first movement.

### `inventory_movement`

- **Purpose:** immutable physical inventory ledger.
- **Columns:** `id uuid NN`; `warehouse_id uuid NN`; `stock_item_id uuid NN`; `movement_type text NN`; `quantity_delta numeric(14,3) NN`; `occurred_at timestamptz NN`; `recorded_at timestamptz NN`; `recorded_by_subject text NN`; `idempotency_key uuid NN`; `reason text N`; `order_item_allocation_id uuid N`; `production_order_id uuid N`; `bundle_assembly_id uuid N`; `transfer_reference uuid N`; `reversal_of_movement_id uuid N`.
- **PK/FKs:** PK `id`; FKs to warehouse, stock item, optional allocation, production order, bundle assembly, and self-reversal; all restrict.
- **Constraints/indexes:** unique `(warehouse_id, idempotency_key)`; check delta `<> 0`; type/delta-direction check (receipts positive, shipment/write-off/assembly-input negative; correction/reversal may be either); source-shape check by movement type; indexes `(warehouse_id, stock_item_id, occurred_at DESC)`, `(order_item_allocation_id)`, `(production_order_id)`, `(bundle_assembly_id)`.
- **Deletion/audit:** E; never update/delete. Corrections are new `reversal` + corrected movement rows.

### `inventory_reservation`

- **Purpose:** an active or historical claim on stock for a specific fulfillment allocation.
- **Columns:** `id uuid NN`; `warehouse_id uuid NN`; `stock_item_id uuid NN`; `order_item_allocation_id uuid NN`; `quantity numeric(14,3) NN`; `status text NN`; `expires_at timestamptz NN`; `released_at timestamptz N`; `release_reason text N`.
- **PK/FKs:** PK `id`; FKs to warehouse, stock item, and allocation restrict.
- **Constraints/indexes:** check quantity `> 0`; status check; partial unique active reservation `(order_item_allocation_id) WHERE status='active'`; index `(warehouse_id, stock_item_id, status, expires_at)`; deferred trigger confirms allocation references the same warehouse/stock item.
- **Deletion/audit:** S-like operational history; never delete. State transitions are audited and only inventory transactions may consume/release it.

### `warehouse_price`

- **Purpose:** an effective-dated warehouse-specific price for a SellableItem.
- **Columns:** `id uuid NN`; `warehouse_id uuid NN`; `sellable_item_id uuid NN`; `amount numeric(14,2) NN`; `currency char(3) NN`; `valid_from timestamptz NN`; `valid_to timestamptz N`; `status text NN`; `approved_by_subject text N`.
- **PK/FKs:** PK `id`; FKs to warehouse and sellable item restrict.
- **Constraints/indexes:** check `amount >= 0`; check `valid_to IS NULL OR valid_to > valid_from`; price-status check; exclusion constraint using `btree_gist`: same warehouse, same sellable item, same currency, overlapping `tstzrange(valid_from, coalesce(valid_to,'infinity'),'[)')` is forbidden for active/scheduled prices; indexes `(warehouse_id, sellable_item_id, valid_from DESC)`, `(status, valid_from)`.
- **Deletion/audit:** M; cancel/expire instead of delete when referenced or approved.

### `bundle_assembly`

- **Purpose:** auditable conversion of loose components into prepacked bundle stock.
- **Columns:** `id uuid NN`; `warehouse_id uuid NN`; `bundle_id uuid NN`; `output_stock_item_id uuid NN`; `quantity numeric(14,3) NN`; `status text NN`; `assembled_at timestamptz N`; `idempotency_key uuid NN`; `completed_by_subject text N`.
- **PK/FKs:** PK `id`; FKs to warehouse, bundle, output stock item restrict.
- **Constraints/indexes:** unique `(warehouse_id, idempotency_key)`; quantity `> 0`; status check; index `(warehouse_id, status, created_at DESC)`; deferred trigger requires output StockItem to be the prepacked stock item for this Bundle.
- **Deletion/audit:** S-like; draft may cancel, completed is immutable and is never deleted.

### `bundle_assembly_item`

- **Purpose:** component requirement actually consumed by an assembly.
- **Columns:** `bundle_assembly_id uuid NN`; `input_stock_item_id uuid NN`; `quantity numeric(14,3) NN`.
- **PK/FKs:** composite PK `(bundle_assembly_id, input_stock_item_id)`; FKs to assembly and stock item restrict.
- **Constraints/indexes:** check quantity `> 0`; index `input_stock_item_id`; deferred trigger requires each input to be an individual StockItem matching a BundleItem, at `bundle_item.quantity × assembly.quantity`.
- **Deletion/audit:** J; editable only while assembly draft, immutable after completion.

## Shipping and carrier-quote tables

### `shipping_profile`

- **Purpose:** versioned shipping configuration resolver for one SellableItem and physical fulfillment form. It owns package definitions rather than placing dimensions on Product.
- **Columns:** `id uuid NN`; `sellable_item_id uuid NN`; `warehouse_id uuid N`; `fulfillment_form text NN`; `status text NN`; `revision integer NN`; `effective_from timestamptz NN`; `effective_to timestamptz N`; `package_count smallint NN`; `notes_for_warehouse text N`.
- **PK/FKs:** PK `id`; FK `sellable_item_id → sellable_item` restrict; optional FK `warehouse_id → warehouse` restrict.
- **Constraints/indexes:** form/status checks; `revision > 0`, `package_count BETWEEN 1 AND 50`, effective date-range check; exclusion constraint prevents overlapping active profiles for the same SellableItem, warehouse scope (`coalesce(warehouse_id, sentinel_uuid)`), and fulfillment form; unique `(sellable_item_id, coalesce(warehouse_id, sentinel_uuid), fulfillment_form, revision)`; indexes `(sellable_item_id, warehouse_id, fulfillment_form, status, effective_from DESC)` and `warehouse_id`; deferred trigger verifies variant offers use `individual_variant`, bundle offers use `assembled_bundle` or `prepacked_bundle`, and package count equals package rows.
- **Deletion/audit:** M; expire/archive rather than update an active profile or delete a profile referenced by a quote/order. A warehouse-specific active profile wins over an equally effective global profile.

### `shipping_package`

- **Purpose:** one separately handled cargo place belonging to a ShippingProfile.
- **Columns:** `id uuid NN`; `shipping_profile_id uuid NN`; `place_number smallint NN`; `gross_weight numeric(14,3) NN`; `weight_unit text NN`; `length numeric(14,3) NN`; `width numeric(14,3) NN`; `height numeric(14,3) NN`; `dimension_unit text NN`; `volume_m3 numeric(18,6) GENERATED ALWAYS AS ((length * width * height * CASE dimension_unit WHEN 'mm' THEN 0.000000001 WHEN 'cm' THEN 0.000001 WHEN 'm' THEN 1 END)::numeric(18,6)) STORED`; `packaging_type text NN`; `requires_rigid_crate boolean NN`; `requires_protective_packaging boolean NN`; `is_oversized boolean NN`; `is_stackable boolean NN`; `notes_for_warehouse text N`.
- **PK/FKs:** PK `id`; FK `shipping_profile_id → shipping_profile` restrict.
- **Constraints/indexes:** unique `(shipping_profile_id, place_number)`; place number `>= 1`; all numeric measurements `> 0`; weight/dimension-unit checks; conversion functions normalize weight to kg and calculate `volume_m3`; packaging-type check; index `shipping_profile_id`; deferred trigger requires the number of places to equal `shipping_profile.package_count` before activation.
- **Deletion/audit:** J; revise through a new ShippingProfile revision after activation. Each package is independently representable for multi-place body kits.

### `carrier`

- **Purpose:** carrier master and adapter identity; initial row is Energia with code `energia`.
- **Columns:** `id uuid NN`; `code text NN`; `name text NN`; `adapter_key text NN`; `status text NN`; `notes text N`.
- **PK/FKs:** PK `id`; no FKs.
- **Constraints/indexes:** unique `code`, unique `adapter_key`; carrier-status check; index `(status, code)`.
- **Deletion/audit:** M; inactive/archive rather than delete after quote history exists. API credentials are never columns in this table.

### `carrier_service`

- **Purpose:** a carrier-provided transport/service option, if the adapter returns or requires one.
- **Columns:** `id uuid NN`; `carrier_id uuid NN`; `external_service_code text NN`; `name text NN`; `status text NN`; `metadata jsonb N`.
- **PK/FKs:** PK `id`; FK `carrier_id → carrier` restrict.
- **Constraints/indexes:** unique `(carrier_id, external_service_code)`; service-status check; index `(carrier_id, status)`.
- **Deletion/audit:** M; archive services retained in historical DeliveryQuotes.

### `warehouse_carrier_origin`

- **Purpose:** maps the actual fulfillment warehouse to a carrier city and optional terminal identifier.
- **Columns:** `id uuid NN`; `warehouse_id uuid NN`; `carrier_id uuid NN`; `carrier_city_id text NN`; `carrier_city_name_snapshot text NN`; `carrier_terminal_id text N`; `carrier_terminal_name_snapshot text N`; `is_default boolean NN`; `status text NN`.
- **PK/FKs:** PK `id`; FKs to warehouse and carrier restrict.
- **Constraints/indexes:** origin-status check; unique `(warehouse_id, carrier_id, carrier_city_id, carrier_terminal_id) NULLS NOT DISTINCT`; partial unique one active default origin per `(warehouse_id, carrier_id)`; indexes `(warehouse_id, carrier_id, status)`, `(carrier_id, carrier_city_id)`.
- **Deletion/audit:** M; inactivate mappings instead of deleting quote-referenced origins. Initial mappings are required for Vladivostok production, Vladivostok sales, and Yuzhno-Sakhalinsk sales warehouses.

### `delivery_quote`

- **Purpose:** short-lived, normalized record of a server-side carrier calculation for diagnostics, selection, and later order creation.
- **Columns:** `id uuid NN`; `request_fingerprint char(64) NN`; `carrier_id uuid NN`; `carrier_service_id uuid N`; `warehouse_carrier_origin_id uuid NN`; `fulfillment_warehouse_id uuid NN`; `sellable_item_id uuid NN`; `shipping_profile_id uuid NN`; `destination_type text NN`; `destination_city_id text NN`; `destination_terminal_id text N`; `destination_snapshot jsonb NN`; `status text NN`; `estimated_amount numeric(14,2) N`; `currency char(3) N`; `estimated_transit_min_days smallint N`; `estimated_transit_max_days smallint N`; `quoted_at timestamptz N`; `expires_at timestamptz NN`; `carrier_quote_reference text N`; `normalized_request jsonb NN`; `normalized_response jsonb N`; `diagnostic_response_redacted jsonb N`; `failure_code text N`; `customer_order_id uuid N`; `retention_until timestamptz NN`.
- **PK/FKs:** PK `id`; FKs to carrier, optional carrier service, origin, fulfillment warehouse, sellable item, shipping profile, optional customer order; restrict.
- **Constraints/indexes:** fingerprint pattern check; quote/destination status checks; quoted status requires amount/currency/quoted_at; amount `>= 0`; transit ranges non-negative and max `>=` min; expiry after creation; destination terminal required only for terminal destination; index `(request_fingerprint, created_at DESC)`, `(fulfillment_warehouse_id, created_at DESC)`, `(customer_order_id)`, `(status, expires_at)`.
- **Deletion/audit:** E-like request/result record. Retain for 30 days after `retention_until` for diagnostics, then purge or anonymize payload fields unless linked to an order, in which case retain the normalized result snapshot with the order. Never store carrier credentials, customer names, phone numbers, or full delivery address in this table.

### `delivery_quote_package`

- **Purpose:** immutable package snapshot actually sent to the carrier for one DeliveryQuote.
- **Columns:** `id uuid NN`; `delivery_quote_id uuid NN`; `source_shipping_package_id uuid N`; `place_number smallint NN`; `gross_weight_kg numeric(14,3) NN`; `length_cm numeric(14,3) NN`; `width_cm numeric(14,3) NN`; `height_cm numeric(14,3) NN`; `volume_m3 numeric(18,6) NN`; `packaging_type text NN`; `requires_rigid_crate boolean NN`; `requires_protective_packaging boolean NN`; `is_oversized boolean NN`; `is_stackable boolean NN`.
- **PK/FKs:** PK `id`; FK `delivery_quote_id → delivery_quote` restrict; optional FK `source_shipping_package_id → shipping_package` restrict.
- **Constraints/indexes:** unique `(delivery_quote_id, place_number)`; all measurements `> 0`; volume `> 0`; packaging-type check; index `delivery_quote_id`.
- **Deletion/audit:** E-like child snapshot; retained/purged with its quote. The normalized metric fields make the carrier request reproducible even after a profile revision.

## Production and material tables

### `material`

- **Purpose:** approved master/recipe material, not stock or purchasing data.
- **Columns:** `id uuid NN`; `material_code text NN`; `name text NN`; `material_type text NN`; `unit_of_measure text NN`; `technical_specification text N`; `is_active boolean NN`.
- **PK/FKs:** PK `id`; no FKs.
- **Constraints/indexes:** unique `material_code`; material-type check; index `(is_active, material_type)`.
- **Deletion/audit:** M; deactivate/archive only. Raw-material inventory, purchase, and consumption tables are intentionally absent.

### `mold`

- **Purpose:** physical mold master, exposed by the Tooling module.
- **Columns:** `id uuid NN`; `internal_number text NN`; `name text NN`; `status text NN`; legacy `product_id uuid N`; `version integer NN`; `storage_location text N`; `manufacturer text N`; `manufactured_at date N`; `purchased_at date N`; `purchase_price_minor integer N`; `max_shots integer NN`; `current_shots integer NN`; `service_interval integer N`; `next_service_at_shots integer N`; `notes text N`; lifecycle timestamps.
- **PK/FKs:** PK `id`; nullable compatibility FK `product_id → product` restrict. `product_variant_mold` is the canonical many-to-many compatibility source.
- **Constraints/indexes:** unique `internal_number`; controlled Tooling status; positive version/max resource; nonnegative price/current/next-service values; archive/status consistency; indexes `(status, updated_at DESC)` and `product_id`.
- **Deletion/audit:** M; archive/restore only. Restore returns to `draft`; no physical record is deleted.

### `mold_lifecycle_event`

- **Purpose:** immutable Tooling creation, compatibility, maintenance and shot-counter history.
- **Columns:** `id uuid NN`; `mold_id uuid NN`; optional `product_variant_id uuid N`; optional `related_mold_id uuid N`; `event_type text NN`; `occurred_on date NN`; `performed_by text N`; `comment text N`; `shot_count_at_event integer NN`; `shot_delta integer N`; `recorded_by_subject text NN`; `idempotency_key uuid NN`; `created_at timestamptz NN`.
- **PK/FKs:** PK `id`; FKs `mold_id → mold`, `related_mold_id → mold`, `product_variant_id → product_variant`, all restrict.
- **Constraints/indexes:** unique `(mold_id, idempotency_key)`; controlled event types and per-type shape; nonnegative count; positive delta only for `shot_increment`; performer required for maintenance; product variant required for activation/replacement and related mold required for replacement; timeline and product-variant indexes.
- **Deletion/audit:** E; append-only, never update/delete.

### `product_variant_mold`

- **Purpose:** many-to-many compatibility between a physical ProductVariant and mold version, including the current active Tooling assignment.
- **Columns:** `product_variant_id uuid NN`; `mold_id uuid NN`; `active boolean NN`; `activated_at timestamptz N`; `inactivated_at timestamptz N`; `created_at timestamptz NN`; `updated_at timestamptz NN`; `archived_at timestamptz N`.
- **PK/FKs:** unique pair `(product_variant_id, mold_id)`; both FKs restrict.
- **Constraints/indexes:** partial unique active row per ProductVariant; active rows require activation time and no inactive/archive time.
- **Deletion/audit:** M; replacement deactivates, relationship removal archives, lifecycle details are append-only events.

### `production_capability`

- **Purpose:** approved ability to manufacture one ProductVariant with one Mold.
- **Columns:** `id uuid NN`; `product_variant_id uuid NN`; `mold_id uuid NN`; `status text NN`; `standard_lead_time_days smallint NN`; `yield_quantity numeric(14,3) NN`; `effective_from date NN`; `effective_to date N`; `quality_notes text N`.
- **PK/FKs:** PK `id`; FKs to product variant and mold restrict.
- **Constraints/indexes:** lead time `BETWEEN 1 AND 90`; yield `> 0`; date-range check; capability-status check; exclusion constraint prevents overlapping active date ranges for the same variant/mold; indexes `(product_variant_id, status)`, `(mold_id, status)`.
- **Deletion/audit:** M; pause/retire, never delete once selected by an order.

### `production_material_requirement`

- **Purpose:** effective-dated recipe line for a capability.
- **Columns:** `id uuid NN`; `production_capability_id uuid NN`; `material_id uuid NN`; `quantity_per_unit numeric(14,6) NN`; `unit_of_measure text NN`; `effective_from date NN`; `effective_to date N`.
- **PK/FKs:** PK `id`; FKs to capability and material restrict.
- **Constraints/indexes:** quantity `> 0`; date range check; exclusion constraint prevents overlapping requirements for same capability/material; index `(production_capability_id, effective_from DESC)`.
- **Deletion/audit:** M; expire/version recipes, do not overwrite an active historical recipe.

### `production_order`

- **Purpose:** staff-created, approved request to produce individual physical variants in Vladivostok.
- **Columns:** `id uuid NN`; `order_number text NN`; `product_variant_id uuid NN`; `production_capability_id uuid NN`; `mold_id uuid NN`; `production_warehouse_id uuid NN`; `quantity numeric(14,3) NN`; `status text NN`; `planned_ready_date date NN`; `started_at timestamptz N`; `completed_at timestamptz N`; `approved_at timestamptz N`; `approved_by_subject text N`; `source_order_item_allocation_id uuid N`; `quality_result text N`; `cancellation_reason text N`.
- **PK/FKs:** PK `id`; FKs to variant, capability, mold, warehouse, optional allocation; restrict.
- **Constraints/indexes:** unique `order_number`; quantity `> 0`; production-status check; capability/mold/variant consistency and production-warehouse type/city enforced by deferred trigger; status-time consistency (`approved` onward requires approval data); indexes `(status, planned_ready_date)`, `(product_variant_id, status)`, `(mold_id, status)`, `(source_order_item_allocation_id)`.
- **Deletion/audit:** S; no automatic creation from shortage. Draft can cancel; approved/completed records are retained permanently.

### `production_job` *(implemented execution foundation)*

- **Purpose:** execution-only record for manufacturing a quantity of one physical ProductVariant with its currently active serviceable mold. It is intentionally separate from the future planning/approval `production_order` contract above.
- **Columns:** `id uuid NN`; `internal_number text NN`; `status text NN`; `product_variant_id uuid NN`; `mold_id uuid NN`; `quantity integer NN`; `completed_quantity integer NN`; `rejected_quantity integer NN`; `started_at timestamptz N`; `completed_at timestamptz N`; `notes text N`; `created_at timestamptz NN`; `updated_at timestamptz NN`.
- **PK/FKs:** PK `id`; FKs to ProductVariant and mold restrict.
- **Constraints/indexes:** unique internal number; controlled execution status; positive quantity; nonnegative result quantities whose sum cannot exceed quantity; completion timestamp iff completed; indexes `(status, created_at DESC)` and `(product_variant_id, created_at DESC)`. An insert/update trigger requires the selected mold to be the active compatibility link, not archived or in repair, and not due for service.
- **Side effects:** status changes set execution timestamps only. This foundation does not update mold shots, stock, orders, planning or materials.
- **Deletion/audit:** S; jobs are retained and cancelled instead of being deleted.

## Customer, demand, and order tables

### `customer`

- **Purpose:** person or organization business profile, separate from sign-in identity.
- **Columns:** `id uuid NN`; `customer_type text NN`; `full_name text N`; `company_name text N`; `phone text N`; `email citext N`; `consent_at timestamptz N`; `status text NN`.
- **PK/FKs:** PK `id`; no FKs.
- **Constraints/indexes:** customer type/status checks; check person has `full_name`, organization has `company_name`; indexes on normalized phone/email (non-unique to allow shared contacts), `(status, customer_type)`.
- **Deletion/audit:** M; archive/anonymize under approved privacy policy, never delete linked order/demand history.

### `lead`

- **Purpose:** unqualified commercial enquiry/source record.
- **Columns:** `id uuid NN`; `customer_id uuid N`; `source text NN`; `name text N`; `phone text N`; `email citext N`; `status text NN`; `owner_subject text N`; `qualification_note text N`.
- **PK/FKs:** PK `id`; optional FK `customer_id → customer` restrict.
- **Constraints/indexes:** lead-status check; check at least one of customer, phone, email, or name is present; indexes `(status, source)`, `customer_id`, normalized phone/email.
- **Deletion/audit:** M; archive rather than delete after demand/order reference.

### `demand_request`

- **Purpose:** immutable original customer/lead submission for a requested vehicle/product.
- **Columns:** `id uuid NN`; `customer_id uuid N`; `lead_id uuid N`; `vehicle_generation_id uuid N`; `vehicle_configuration_id uuid N`; `requested_vehicle_text text NN`; `requested_product_type text NN`; `requested_quantity numeric(14,3) N`; `notes text N`; `source text NN`; `raw_submission jsonb NN`; `submitted_at timestamptz NN`; `status text NN`.
- **PK/FKs:** PK `id`; optional FKs to customer, lead, generation, configuration; restrict.
- **Constraints/indexes:** quantity `IS NULL OR > 0`; demand status check; check at least one contact route exists through `customer_id` or `lead_id`; configuration/generation consistency trigger; indexes `(status, submitted_at DESC)`, `vehicle_generation_id`, `(requested_product_type, submitted_at DESC)`, GIN `raw_submission` only if evidence shows need.
- **Deletion/audit:** E-like raw record; never delete or destructively merge. Review status/mappings are additive and audited.

### `demand_aggregate`

- **Purpose:** canonical demand bucket for statistics after a request is normalized.
- **Columns:** `id uuid NN`; `subject_fingerprint char(64) NN`; `vehicle_generation_id uuid NN`; `vehicle_configuration_id uuid N`; `requested_product_type text NN`; `product_id uuid N`; `created_at timestamptz NN`; `created_by_subject text N`; `archived_at timestamptz N`.
- **PK/FKs:** PK `id`; FKs to generation, optional configuration, optional product; restrict.
- **Constraints/indexes:** unique `subject_fingerprint`; check fingerprint matches lowercase SHA-256 pattern; configuration/generation consistency trigger; product-type check; indexes `(vehicle_generation_id, requested_product_type)`, `product_id`.
- **Deletion/audit:** M; aggregates are definitions. Counts are derived from accepted mappings, not stored as mutable source-of-truth counters.

### `demand_request_normalization`

- **Purpose:** non-destructive automatic/manual matching of one raw request to a canonical aggregate.
- **Columns:** `id uuid NN`; `demand_request_id uuid NN`; `demand_aggregate_id uuid NN`; `status text NN`; `match_method text NN`; `confidence numeric(5,4) N`; `explanation text N`; `reviewed_at timestamptz N`; `reviewed_by_subject text N`; `is_current boolean NN`.
- **PK/FKs:** PK `id`; FKs to demand request and demand aggregate restrict.
- **Constraints/indexes:** normalization-status check; method check `automatic|manual`; confidence between 0 and 1; only `accepted` may be current; partial unique `(demand_request_id) WHERE status='accepted' AND is_current`; indexes `(demand_aggregate_id, status)`, `(demand_request_id, is_current)`.
- **Deletion/audit:** J; suggestions/rejections are retained. A correction supersedes an old row; it never overwrites or removes raw submission.

### `customer_order`

- **Purpose:** commercial order aggregate and customer-facing history.
- **Columns:** `id uuid NN`; `order_number text NN`; `customer_id uuid N`; `lead_id uuid N`; `status text NN`; `currency char(3) NN`; `contact_snapshot jsonb NN`; `shipping_snapshot jsonb N`; `subtotal_amount numeric(14,2) NN`; `discount_amount numeric(14,2) NN`; `total_amount numeric(14,2) NN`; `confirmed_at timestamptz N`; `cancelled_at timestamptz N`; `cancellation_reason text N`.
- **PK/FKs:** PK `id`; optional FKs to customer and lead restrict.
- **Constraints/indexes:** unique `order_number`; amounts `>= 0` and `total_amount = subtotal_amount - discount_amount`; order-status check; check contact snapshot is object; indexes `(status, created_at DESC)`, `customer_id`, `lead_id`, `confirmed_at DESC`.
- **Deletion/audit:** S; no deletion. Contact/shipping snapshot survives customer changes or anonymization.

### `order_item`

- **Purpose:** immutable commercial line.
- **Columns:** `id uuid NN`; `customer_order_id uuid NN`; `sellable_item_id uuid NN`; `warehouse_price_id uuid N`; `quantity numeric(14,3) NN`; `unit_price_snapshot numeric(14,2) NN`; `discount_amount_snapshot numeric(14,2) NN`; `line_total_snapshot numeric(14,2) NN`; `currency char(3) NN`; `display_name_snapshot text NN`; `sku_or_bundle_code_snapshot text NN`; `bundle_composition_snapshot jsonb N`.
- **PK/FKs:** PK `id`; FKs to customer order, sellable item, optional price; restrict.
- **Constraints/indexes:** quantity `> 0`; monetary values `>= 0`; line-total formula check; composition snapshot must be an array when item is a bundle (deferred trigger); indexes `customer_order_id`, `sellable_item_id`, `warehouse_price_id`.
- **Deletion/audit:** S; items cannot be changed after order confirmation; cancellation is represented at order/allocation level.

### `order_item_allocation`

- **Purpose:** one physical stock requirement planned for an order item.
- **Columns:** `id uuid NN`; `order_item_id uuid NN`; `warehouse_id uuid NN`; `stock_item_id uuid NN`; `source_production_order_id uuid N`; `quantity numeric(14,3) NN`; `status text NN`; `fulfillment_sequence smallint NN`; `shortage_quantity numeric(14,3) NN`.
- **PK/FKs:** PK `id`; FKs to order item, warehouse, stock item, optional production order; restrict.
- **Constraints/indexes:** quantity `> 0`; shortage `BETWEEN 0 AND quantity`; allocation-status check; unique `(order_item_id, fulfillment_sequence)`; indexes `(warehouse_id, stock_item_id, status)`, `source_production_order_id`, `order_item_id`; deferred triggers validate stock-item form against the sellable item/bundle composition and source-production output.
- **Deletion/audit:** S-like; status history retained. A shortage is a planning fact, not an automatic ProductionOrder.

## Media, content, taxonomy, and SEO tables

### `media_asset`

- **Purpose:** immutable metadata for an S3-compatible object.
- **Columns:** `id uuid NN`; `storage_key text NN`; `original_filename text NN`; `mime_type text NN`; `byte_size bigint NN`; `sha256 char(64) NN`; `width_px integer N`; `height_px integer N`; `processing_status text NN`; `created_at timestamptz NN`; `uploaded_by_subject text N`; `archived_at timestamptz N`.
- **PK/FKs:** PK `id`; no FKs.
- **Constraints/indexes:** unique `storage_key`, unique `sha256`; byte size `> 0`; dimensions positive when supplied; media-status check; index `(processing_status, created_at DESC)`.
- **Deletion/audit:** M; archive database record and delete object only after no bridge references and retention approval.

### `product_media`, `product_variant_media`, `article_media`

- **Purpose:** explicit, non-polymorphic media attachment tables.
- **Columns:** each has its subject ID `uuid NN`, `media_asset_id uuid NN`, `sort_order smallint NN`, `alt_text text NN`; Product/Variant bridges also have `is_primary boolean NN`; Article bridge has `caption text N`.
- **PK/FKs:** composite PK `(subject_id, media_asset_id)`; FKs subject → corresponding table and media → `media_asset`, restrict.
- **Constraints/indexes:** sort order `>= 0`; unique `(subject_id, sort_order)`; partial unique one primary per product/variant; index `media_asset_id`.
- **Deletion/audit:** J; remove attachment only if unpublished/unreferenced; never delete MediaAsset as a side effect.

### `article`

- **Purpose:** blog or knowledge-base article.
- **Columns:** `id uuid NN`; `title text NN`; `slug text NN`; `excerpt text N`; `body_markdown text NN`; `status text NN`; `published_at timestamptz N`; `author_subject text N`.
- **PK/FKs:** PK `id`; no FKs.
- **Constraints/indexes:** unique `slug`; article-status check; index `(status, published_at DESC)`.
- **Deletion/audit:** M; archive published content, preserving SEO redirect/page history.

### `category`

- **Purpose:** controlled hierarchical product or article taxonomy.
- **Columns:** `id uuid NN`; `parent_category_id uuid N`; `scope text NN`; `name text NN`; `slug text NN`; `display_order smallint NN`; `status text NN`.
- **PK/FKs:** PK `id`; self-FK parent restrict.
- **Constraints/indexes:** scope `product|article`; status check; unique `(scope, parent_category_id, slug) NULLS NOT DISTINCT`; display order `>= 0`; index `(scope, parent_category_id, display_order)`; trigger prevents circular ancestry and mixed-scope parenting.
- **Deletion/audit:** M; archive categories with assigned content; do not cascade deletion.

### `product_category`, `article_category`, `product_tag`, `article_tag`

- **Purpose:** explicit classification/label bridges.
- **Columns:** each consists of its two `uuid NN` foreign-key columns plus J audit fields; `product_category`/`article_category` also contain `is_primary boolean NN`.
- **PK/FKs:** composite PK of both IDs; FKs restrict to their subjects and category/tag.
- **Constraints/indexes:** partial unique one primary category per product/article; indexes on the reverse category/tag ID; trigger ensures category scope matches bridge.
- **Deletion/audit:** J; remove only if it does not change published historical content without an editorial audit record.

### `tag`

- **Purpose:** reusable non-hierarchical label.
- **Columns:** `id uuid NN`; `name text NN`; `slug text NN`; `status text NN`.
- **PK/FKs:** PK `id`; no FKs.
- **Constraints/indexes:** unique `slug`; status check; index `(status, name)`.
- **Deletion/audit:** M; archive, do not delete after use.

### `seo_page`

- **Purpose:** canonical internal public URL and metadata identity.
- **Columns:** `id uuid NN`; `canonical_path text NN`; `title text NN`; `meta_description text N`; `robots_directive text NN`; `structured_data jsonb N`; `publication_status text NN`; `published_at timestamptz N`; `archived_at timestamptz N`.
- **PK/FKs:** PK `id`; no FKs.
- **Constraints/indexes:** unique `canonical_path`; check path starts `/`, contains no scheme/host/query/fragment, and is normalized without a trailing slash except `/`; publication-status check; GIN structured data only if needed; index `(publication_status, published_at DESC)`.
- **Deletion/audit:** M; canonical paths are never reused. Archive requires a redirect or explicit noindex decision.

### `vehicle_seo_page`, `product_seo_page`, `article_seo_page`

- **Purpose:** concrete one-to-one page ownership bridges.
- **Columns:** each has `seo_page_id uuid NN`, its subject ID `uuid NN`, and J audit fields.
- **PK/FKs:** `seo_page_id` is PK and FK to seo_page; subject ID has a unique constraint and FK to its subject, restrict.
- **Constraints/indexes:** unique subject ID; indexes are supplied by PK/unique keys.
- **Deletion/audit:** J; detach only while page is draft. Published subjects retain page history.

### `seo_redirect`

- **Purpose:** stable redirect from an old internal path to a canonical SeoPage.
- **Columns:** `id uuid NN`; `source_path text NN`; `target_seo_page_id uuid NN`; `redirect_type text NN`; `is_active boolean NN`; `created_at timestamptz NN`; `created_by_subject text N`; `disabled_at timestamptz N`; `disable_reason text N`.
- **PK/FKs:** PK `id`; FK `target_seo_page_id → seo_page` restrict.
- **Constraints/indexes:** unique active `source_path`; same normalized-path check as SeoPage; redirect type check; deferred trigger rejects source path equal to target canonical path, redirect loops, chains beyond one hop, or a path already used by SeoPage.
- **Deletion/audit:** J/S-like; disable rather than delete after activation. Redirects preserve long-term SEO URL history.

## Required database extensions and procedural constraints

- `citext` supports case-insensitive email storage; `btree_gist` supports price/capability/recipe range exclusions.
- Deferred constraint triggers enforce relationships not expressible by plain FKs: configuration parentage, fender-side policy, capability consistency, Vladivostok production warehouse, assembly composition, allocation composition, and cross-table URL exclusivity.
- These triggers must be small, deterministic, transaction-safe, and tested alongside schema migrations; they are integrity enforcement, not business-workflow code.

## Sprint 4 workflow extension tables

The authoritative table contracts are [workflow extensions](workflow-extensions.md), [quotations](quotations-and-customizations.md), [production and QC](production-tasks-and-qc.md), [materials](materials-and-purchasing.md), and [shipments](shipments-and-local-delivery.md). They add `inquiry`, quotation/customization, production-task/QC/rework, approximate-material, shipment/local-delivery, and authorization-assignment tables. All use the shared audit profiles; no core Product, inventory, or ProductionOrder table is duplicated or weakened.
