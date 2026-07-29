# Business Data Model

## Scope and conventions

This document is the logical source of truth for the OKRYLYAET platform. It defines data ownership and relationships, not Drizzle tables or database migrations.

All primary keys are UUIDs. Business identifiers (`sku`, `slug`, order number, warehouse code) are separately unique and never replace IDs. Operational entities have `created_at`, `updated_at`, and, where needed, `archived_at`/`status`; those routine audit fields are omitted from diagrams for readability. Foreign keys are mandatory unless described as optional.

The model has three deliberate distinctions:

1. **A Product is defined once.** Warehouses, prices, fitments, and production capabilities reference it or its physical variant; they do not copy it.
2. **A sellable offer differs from a physical stock item.** A bundle can be sold without being physically stocked as a bundle.
3. **Inventory differs from production.** Stock answers what can ship now; production answers what can be made in Vladivostok when stock is unavailable.

## Complete ERD

```mermaid
erDiagram
  MANUFACTURER ||--o{ VEHICLE_MODEL : makes
  VEHICLE_MODEL ||--o{ VEHICLE_GENERATION : has
  VEHICLE_GENERATION ||--o{ VEHICLE_CONFIGURATION : has
  VEHICLE_GENERATION ||--o{ PRODUCT_FITMENT : matches
  VEHICLE_CONFIGURATION o|--o{ PRODUCT_FITMENT : narrows

  PRODUCT ||--o{ PRODUCT_VARIANT : has
  PRODUCT_VARIANT ||--o{ PRODUCT_FITMENT : fits
  PRODUCT_VARIANT ||--o| STOCK_ITEM : "has individual stock item"
  BUNDLE ||--o{ BUNDLE_ITEM : contains
  PRODUCT_VARIANT ||--o{ BUNDLE_ITEM : component
  BUNDLE ||--o| STOCK_ITEM : "may have prepacked stock item"
  PRODUCT_VARIANT ||--o| SELLABLE_ITEM : "sold individually"
  BUNDLE ||--o| SELLABLE_ITEM : "sold as bundle"

  WAREHOUSE ||--o{ WAREHOUSE_INVENTORY : holds
  STOCK_ITEM ||--o{ WAREHOUSE_INVENTORY : balances
  WAREHOUSE ||--o{ INVENTORY_MOVEMENT : records
  STOCK_ITEM ||--o{ INVENTORY_MOVEMENT : moves
  WAREHOUSE ||--o{ INVENTORY_RESERVATION : reserves
  STOCK_ITEM ||--o{ INVENTORY_RESERVATION : reserved_as
  WAREHOUSE ||--o{ WAREHOUSE_PRICE : sets
  SELLABLE_ITEM ||--o{ WAREHOUSE_PRICE : prices
  WAREHOUSE ||--o{ BUNDLE_ASSEMBLY : assembles
  BUNDLE ||--o{ BUNDLE_ASSEMBLY : packages
  STOCK_ITEM ||--o{ BUNDLE_ASSEMBLY : outputs
  BUNDLE_ASSEMBLY ||--|{ BUNDLE_ASSEMBLY_ITEM : consumes
  STOCK_ITEM ||--o{ BUNDLE_ASSEMBLY_ITEM : input

  PRODUCT_VARIANT ||--o{ PRODUCTION_CAPABILITY : can_make
  MOLD ||--o{ PRODUCTION_CAPABILITY : enables
  PRODUCTION_CAPABILITY ||--o{ PRODUCTION_MATERIAL_REQUIREMENT : requires
  MATERIAL ||--o{ PRODUCTION_MATERIAL_REQUIREMENT : specifies
  WAREHOUSE ||--o{ PRODUCTION_ORDER : "production location"
  PRODUCT_VARIANT ||--o{ PRODUCTION_ORDER : produces
  MOLD ||--o{ PRODUCTION_ORDER : uses
  PRODUCTION_CAPABILITY ||--o{ PRODUCTION_ORDER : selected_by
  MOLD ||--o{ MOLD_LIFECYCLE_EVENT : records

  CUSTOMER o|--o{ LEAD : qualifies_to
  CUSTOMER o|--o{ DEMAND_REQUEST : submits
  LEAD o|--o{ DEMAND_REQUEST : submits
  VEHICLE_GENERATION o|--o{ DEMAND_REQUEST : requests
  VEHICLE_CONFIGURATION o|--o{ DEMAND_REQUEST : requests
  DEMAND_REQUEST ||--o{ DEMAND_REQUEST_NORMALIZATION : matched_by
  DEMAND_AGGREGATE ||--o{ DEMAND_REQUEST_NORMALIZATION : aggregates
  VEHICLE_GENERATION ||--o{ DEMAND_AGGREGATE : groups
  VEHICLE_CONFIGURATION o|--o{ DEMAND_AGGREGATE : narrows
  CUSTOMER o|--o{ CUSTOMER_ORDER : places
  LEAD o|--o{ CUSTOMER_ORDER : converts_to
  CUSTOMER_ORDER ||--|{ ORDER_ITEM : contains
  SELLABLE_ITEM ||--o{ ORDER_ITEM : sold_as
  ORDER_ITEM ||--o{ ORDER_ITEM_ALLOCATION : fulfilled_by
  WAREHOUSE ||--o{ ORDER_ITEM_ALLOCATION : fulfills
  STOCK_ITEM ||--o{ ORDER_ITEM_ALLOCATION : consumes
  PRODUCTION_ORDER o|--o{ ORDER_ITEM_ALLOCATION : supplies
  ORDER_ITEM ||--o{ INVENTORY_RESERVATION : reserves_for

  MEDIA_ASSET ||--o{ PRODUCT_MEDIA : attached
  PRODUCT ||--o{ PRODUCT_MEDIA : presents
  MEDIA_ASSET ||--o{ PRODUCT_VARIANT_MEDIA : attached
  PRODUCT_VARIANT ||--o{ PRODUCT_VARIANT_MEDIA : presents
  MEDIA_ASSET ||--o{ ARTICLE_MEDIA : attached
  ARTICLE ||--o{ ARTICLE_MEDIA : presents

  CATEGORY o|--o{ CATEGORY : parent
  CATEGORY ||--o{ PRODUCT_CATEGORY : classifies
  PRODUCT ||--o{ PRODUCT_CATEGORY : classified_by
  CATEGORY ||--o{ ARTICLE_CATEGORY : classifies
  ARTICLE ||--o{ ARTICLE_CATEGORY : classified_by
  TAG ||--o{ PRODUCT_TAG : labels
  PRODUCT ||--o{ PRODUCT_TAG : labeled
  TAG ||--o{ ARTICLE_TAG : labels
  ARTICLE ||--o{ ARTICLE_TAG : labeled

  SEO_PAGE ||--o| VEHICLE_SEO_PAGE : represents
  VEHICLE_GENERATION ||--o| VEHICLE_SEO_PAGE : published_as
  SEO_PAGE ||--o| PRODUCT_SEO_PAGE : represents
  PRODUCT ||--o| PRODUCT_SEO_PAGE : published_as
  SEO_PAGE ||--o| ARTICLE_SEO_PAGE : represents
  ARTICLE ||--o| ARTICLE_SEO_PAGE : published_as

  MANUFACTURER {
    uuid id PK
    string name
    string slug UK
    string country_code
    string status
  }
  VEHICLE_MODEL {
    uuid id PK
    uuid manufacturer_id FK
    string name
    string slug
    string status
  }
  VEHICLE_GENERATION {
    uuid id PK
    uuid vehicle_model_id FK
    string name
    string code
    int production_year_from
    int production_year_to
    string status
  }
  VEHICLE_CONFIGURATION {
    uuid id PK
    uuid vehicle_generation_id FK
    string body_style
    string facelift
    string drive_side
    string engine_code
    string status
  }
  PRODUCT {
    uuid id PK
    string name
    string product_type
    string status
    string internal_code UK
  }
  PRODUCT_VARIANT {
    uuid id PK
    uuid product_id FK
    string sku UK
    string side
    string finish
    string revision
    boolean is_active
  }
  PRODUCT_FITMENT {
    uuid id PK
    uuid product_variant_id FK
    uuid vehicle_generation_id FK
    uuid vehicle_configuration_id FK
    string fitment_status
  }
  PRODUCT_MEDIA {
    uuid product_id FK
    uuid media_asset_id FK
    int sort_order
    string alt_text
  }
  PRODUCT_VARIANT_MEDIA {
    uuid product_variant_id FK
    uuid media_asset_id FK
    int sort_order
    string alt_text
  }
  BUNDLE {
    uuid id PK
    string name
    string bundle_code UK
    string status
  }
  BUNDLE_ITEM {
    uuid id PK
    uuid bundle_id FK
    uuid product_variant_id FK
    int quantity
  }
  SELLABLE_ITEM {
    uuid id PK
    uuid product_variant_id FK
    uuid bundle_id FK
    string item_type
    boolean is_active
  }
  STOCK_ITEM {
    uuid id PK
    uuid product_variant_id FK
    uuid bundle_id FK
    string stock_item_type
    string sku UK
    string unit_of_measure
  }
  WAREHOUSE {
    uuid id PK
    string code UK
    string name
    string warehouse_type
    string city
    string status
  }
  WAREHOUSE_INVENTORY {
    uuid id PK
    uuid warehouse_id FK
    uuid stock_item_id FK
    decimal on_hand_quantity
    decimal reserved_quantity
    decimal available_quantity
  }
  WAREHOUSE_PRICE {
    uuid id PK
    uuid warehouse_id FK
    uuid sellable_item_id FK
    decimal amount
    string currency
    datetime valid_from
    datetime valid_to
  }
  INVENTORY_RESERVATION {
    uuid id PK
    uuid warehouse_id FK
    uuid stock_item_id FK
    uuid order_item_id FK
    decimal quantity
    string status
    datetime expires_at
  }
  INVENTORY_MOVEMENT {
    uuid id PK
    uuid warehouse_id FK
    uuid stock_item_id FK
    string movement_type
    decimal quantity_delta
    datetime occurred_at
  }
  BUNDLE_ASSEMBLY {
    uuid id PK
    uuid warehouse_id FK
    uuid bundle_id FK
    uuid output_stock_item_id FK
    decimal quantity
    string status
    datetime assembled_at
  }
  BUNDLE_ASSEMBLY_ITEM {
    uuid id PK
    uuid bundle_assembly_id FK
    uuid input_stock_item_id FK
    decimal quantity
  }
  MOLD {
    uuid id PK
    string internal_number UK
    string name
    string status
    uuid product_id FK
    int max_shots
    int current_shots
  }
  MOLD_LIFECYCLE_EVENT {
    uuid id PK
    uuid mold_id FK
    string event_type
    datetime occurred_at
  }
  MATERIAL {
    uuid id PK
    string material_code UK
    string name
    string material_type
    string unit_of_measure
    boolean is_active
  }
  PRODUCTION_CAPABILITY {
    uuid id PK
    uuid product_variant_id FK
    uuid mold_id FK
    string status
    int standard_lead_time_days
  }
  PRODUCTION_MATERIAL_REQUIREMENT {
    uuid id PK
    uuid production_capability_id FK
    uuid material_id FK
    decimal quantity_per_unit
  }
  PRODUCTION_ORDER {
    uuid id PK
    uuid product_variant_id FK
    uuid production_capability_id FK
    uuid mold_id FK
    uuid production_warehouse_id FK
    decimal quantity
    string status
    date planned_ready_date
  }
  CUSTOMER {
    uuid id PK
    string customer_type
    string full_name
    string company_name
    string phone
    string email
    string status
  }
  LEAD {
    uuid id PK
    uuid customer_id FK
    string source
    string name
    string phone
    string status
  }
  DEMAND_REQUEST {
    uuid id PK
    uuid customer_id FK
    uuid lead_id FK
    uuid vehicle_generation_id FK
    uuid vehicle_configuration_id FK
    string requested_vehicle_text
    string requested_product_type
    string status
  }
  DEMAND_AGGREGATE {
    uuid id PK
    uuid vehicle_generation_id FK
    uuid vehicle_configuration_id FK
    string requested_product_type
    string subject_fingerprint UK
  }
  DEMAND_REQUEST_NORMALIZATION {
    uuid id PK
    uuid demand_request_id FK
    uuid demand_aggregate_id FK
    string status
    decimal confidence
  }
  CUSTOMER_ORDER {
    uuid id PK
    uuid customer_id FK
    uuid lead_id FK
    string order_number UK
    string status
    string currency
  }
  ORDER_ITEM {
    uuid id PK
    uuid order_id FK
    uuid sellable_item_id FK
    int quantity
    decimal unit_price_snapshot
    string item_name_snapshot
  }
  ORDER_ITEM_ALLOCATION {
    uuid id PK
    uuid order_item_id FK
    uuid warehouse_id FK
    uuid stock_item_id FK
    uuid production_order_id FK
    decimal quantity
    string status
  }
  MEDIA_ASSET {
    uuid id PK
    string storage_key UK
    string mime_type
    int byte_size
    string processing_status
  }
  ARTICLE_MEDIA {
    uuid article_id FK
    uuid media_asset_id FK
    int sort_order
    string alt_text
  }
  ARTICLE {
    uuid id PK
    string title
    string slug UK
    string status
    datetime published_at
  }
  CATEGORY {
    uuid id PK
    uuid parent_category_id FK
    string scope
    string name
    string slug
    string status
  }
  PRODUCT_CATEGORY {
    uuid product_id FK
    uuid category_id FK
  }
  ARTICLE_CATEGORY {
    uuid article_id FK
    uuid category_id FK
  }
  TAG {
    uuid id PK
    string name
    string slug UK
    string status
  }
  PRODUCT_TAG {
    uuid product_id FK
    uuid tag_id FK
  }
  ARTICLE_TAG {
    uuid article_id FK
    uuid tag_id FK
  }
  SEO_PAGE {
    uuid id PK
    string canonical_path UK
    string title
    string meta_description
    string publication_status
  }
  VEHICLE_SEO_PAGE {
    uuid seo_page_id FK
    uuid vehicle_generation_id FK
  }
  PRODUCT_SEO_PAGE {
    uuid seo_page_id FK
    uuid product_id FK
  }
  ARTICLE_SEO_PAGE {
    uuid seo_page_id FK
    uuid article_id FK
  }
```

The ERD uses nullable target foreign keys in `sellable_item`, `stock_item`, `demand_request`, `order_item_allocation`, and `lead` to support a controlled choice. Each is protected by a database check constraint when migrations are designed; it is never an unbounded polymorphic `entity_type/entity_id` relation.

## Entity specifications

### Vehicle domain

| Entity | Purpose and essential fields | Relationships, scalability, and rationale |
|---|---|---|
| **Manufacturer** | The maker of a vehicle. `id`, `name`, `slug`, `country_code`, `status`. | Has many VehicleModels. Keeping manufacturers separate eliminates repeated make names and supports all future brands. |
| **VehicleModel** | The named vehicle range. `id`, `manufacturer_id`, `name`, `slug`, `status`. Unique: `(manufacturer_id, slug)`. | Belongs to Manufacturer; has many VehicleGenerations. A model does not carry year/body assumptions because those change by generation. |
| **VehicleGeneration** | A production-era/platform generation. `id`, `vehicle_model_id`, `name`, `code`, `production_year_from/to`, `status`. | Has configurations and fitments. It is the default SEO-page subject, preserving stable vehicle pages without duplicating products for every year. |
| **VehicleConfiguration** | A compatibility-relevant variation. `id`, `vehicle_generation_id`, `body_style`, `facelift`, `drive_side`, `engine_code`, `status`. | Optional target of a ProductFitment and DemandRequest. It exists only when a generation-level fitment is not truthful, so future granularity costs no redesign. |

### Catalogue, physical goods, and bundles

| Entity | Purpose and essential fields | Relationships, scalability, and rationale |
|---|---|---|
| **Product** | One canonical product family/design. `id`, `name`, `product_type` (fender, body_kit, lip, skirt, spoiler, bumper), `internal_code`, `status`, durable description fields. | Has ProductVariants and categories. No warehouse, price, or quantity field is allowed. This is the central anti-duplication boundary. |
| **ProductVariant** | A physically distinguishable sellable manufactured item. `id`, `product_id`, `sku`, `side` (left/right/none), `finish`, `revision`, `is_active`, optional dimensions/weight. | Has fitments; may be individually sellable and stocked; has production capabilities. Left and right fenders are separate variants because they are separate physical units. |
| **ProductFitment** *(supporting)* | Declares verified compatibility. `id`, `product_variant_id`, `vehicle_generation_id`, optional `vehicle_configuration_id`, `fitment_status`, `notes`. | Many-to-many bridge between variants and vehicle hierarchy. A unique constraint prevents duplicate declarations. Using a bridge supports a product that fits several vehicles and avoids copying vehicle text. |
| **Bundle** | A commercial offer made of components. `id`, `name`, `bundle_code`, `status`, optional presentation fields. | Has BundleItems; can be a SellableItem; may have exactly one prepacked StockItem. It is not a ProductVariant and never represents a fiberglass mold output. |
| **BundleItem** *(supporting)* | Defines a bundle composition. `id`, `bundle_id`, `product_variant_id`, `quantity`, `sort_order`. | For a fender set it requires one left and one right variant. This allows future kits and multi-item offers while retaining one source of physical item truth. |
| **SellableItem** *(supporting)* | The commercial thing that can be priced and ordered. `id`, `item_type`, exactly one of `product_variant_id` or `bundle_id`, `is_active`. | Referenced by WarehousePrice and OrderItem. The one-of constraint makes pricing and order history extensible without weak polymorphic references. |
| **StockItem** *(supporting)* | The physical unit tracked by warehouse inventory. `id`, `stock_item_type`, `sku`, `unit_of_measure`, exactly one of `product_variant_id` or `bundle_id`. | Individual StockItems are one-to-one with a variant. A prepacked StockItem is one-to-one with a bundle. This is the key to supporting loose and prepacked fender-pair inventory in the same or different warehouses. |

### Warehousing and inventory domain

| Entity | Purpose and essential fields | Relationships, scalability, and rationale |
|---|---|---|
| **Warehouse** | A physical location. `id`, `code`, `name`, `warehouse_type` (`production` or `sales`), `city`, address/contact fields, `status`. | Initially contains Vladivostok production, Vladivostok sales, and Yuzhno-Sakhalinsk sales locations. Has inventory, prices, movements, and allocations. The `production` type is restricted to Vladivostok by controlled master data/policy. |
| **WarehouseInventory** | Fast current balance at one warehouse for one StockItem. `id`, `warehouse_id`, `stock_item_id`, `on_hand_quantity`, `reserved_quantity`, `available_quantity`, `updated_at`. Unique: `(warehouse_id, stock_item_id)`. | Derived from movements and reservations, not an independent hand-edited truth. StockItem targeting supports either loose parts or prepacked bundles. |
| **WarehousePrice** | Time-bound price at a warehouse. `id`, `warehouse_id`, `sellable_item_id`, `amount`, `currency`, `valid_from`, `valid_to`, `status`. | References SellableItem, so individual components and commercial bundles can have distinct local prices. It does not duplicate Product data and supports future regions/currencies/promotions. |
| **InventoryMovement** | Immutable record of a physical stock event. `id`, `warehouse_id`, `stock_item_id`, `movement_type`, signed `quantity_delta`, `occurred_at`, `reason`, source references, `actor_id`. | Drives WarehouseInventory. Add optional references to order item, production order, transfer group, assembly operation, and reservation in the implementation model. Immutable ledger records make corrections auditable and balances rebuildable. |
| **InventoryReservation** *(supporting; required in implementation)* | A time-bounded allocation before shipment. `id`, `warehouse_id`, `stock_item_id`, `order_item_id`, `quantity`, `status`, `expires_at`. | Prevents overselling. It feeds reserved quantity and makes concurrent allocation safe; it is deliberately separate from a movement. |
| **BundleAssembly** *(supporting; required for prepacked case)* | Auditable packaging operation. `id`, `warehouse_id`, `bundle_id`, `output_stock_item_id`, `quantity`, `status`, `assembled_at`. | Has assembly input rows pointing to the component StockItems. Completion writes negative component movements and a positive prepacked-bundle movement. This proves that a packed pair did not create extra stock. |

### Production and materials domain

| Entity | Purpose and essential fields | Relationships, scalability, and rationale |
|---|---|---|
| **Mold / Tool** | One physical mold version. The registry stores `internal_number`, name, status, positive version, location/acquisition facts, independent resource counters, notes and lifecycle timestamps. | `product_variant_mold` provides many-to-many physical compatibility and one active mold per ProductVariant. Creation, activation, replacement, archive, maintenance and counter facts are immutable Tooling events. This declaration is not ProductionCapability and creates no production work. |
| **Material** | Approved raw-material master data. `id`, `material_code`, `name`, `material_type`, `unit_of_measure`, technical specification/reference, `is_active`. | Used by ProductionMaterialRequirement. It captures vinyl ester resin and other materials without yet committing to raw-material inventory or procurement. |
| **ProductionCapability** | An approved method to make a physical variant using a mold. `id`, `product_variant_id`, `mold_id`, `status`, `standard_lead_time_days`, yield/quality notes. | Links the output SKU to a usable mold and material requirements. Multiple capabilities allow mold replacement, parallel capacity, revisions, and retired molds without rewriting product data. |
| **ProductionMaterialRequirement** *(supporting)* | Versioned bill-of-material input per capability. `id`, `production_capability_id`, `material_id`, `quantity_per_unit`, `unit_of_measure`, `effective dates`. | Supports materials and cost/consumption analysis later. It avoids placing material columns directly on ProductVariant. |
| **ProductionOrder** | Request to manufacture a quantity of one physical ProductVariant. `id`, `product_variant_id`, `production_capability_id`, `mold_id`, `production_warehouse_id`, `quantity`, `status`, `planned_ready_date`, actual dates, quality result, source reference. | Production location must be the approved Vladivostok production warehouse. Completion receives individual finished items into inventory. An order never produces a commercial Bundle; packed bundles are assembled afterward. |

### Customer, lead, demand, and orders domain

| Entity | Purpose and essential fields | Relationships, scalability, and rationale |
|---|---|---|
| **Customer** | A known person or organization. `id`, `customer_type`, individual/company names, contact fields, consent fields, `status`. | May place orders and submit demand requests; may exist without a user login. Separation from identity allows staff-created customers, guest enquiries, B2B customers, and future accounts. |
| **Lead** | An unqualified commercial enquiry. `id`, optional `customer_id`, `source`, captured name/contact, owner, `status`, qualification/disqualification reason. | May later link to Customer, DemandRequest, and Order. It preserves marketing/sales source data before a person is a confirmed customer. |
| **DemandRequest** | First-class evidence of requested vehicle/product demand. `id`, optional `customer_id`, optional `lead_id`, optional canonical generation/configuration IDs, `requested_vehicle_text`, `requested_product_type`, quantity/notes, source, `status`, priority, timestamps. | A request may name a vehicle not yet in the canonical catalogue; preserve raw request text and link it to a canonical vehicle when verified. Aggregation later guides mold and product-development decisions. At least one requester identity or contact capture is required by policy. |
| **Order** | Commercial sale aggregate. `id`, `order_number`, optional `customer_id`/`lead_id`, status, currency, ordered/confirmed timestamps, monetary total snapshots, shipping/contact snapshots. | Has OrderItems. Customer/lead links are optional to permit guest conversion but at least one contact snapshot is required. Order data is immutable after confirmation except controlled status/audit changes. |
| **OrderItem** | A priced line requested by the customer. `id`, `order_id`, `sellable_item_id`, quantity, unit/total price snapshots, name/SKU/composition snapshots, tax data. | The sellable item link preserves analytics; snapshots preserve history when catalog/price data changes. A virtual fender bundle remains one commercial line. |
| **OrderItemAllocation** *(supporting)* | The operational plan/record that fulfills an order item. `id`, `order_item_id`, `warehouse_id`, required `stock_item_id`, optional source `production_order_id`, quantity, status. | One virtual fender bundle line can have two allocations (left + right); a prepacked bundle line has one allocation (packed stock item). A production-backed allocation still names the individual StockItem it will receive. This supports split fulfillment without corrupting commercial order lines. |

### Media, content, taxonomy, and SEO domain

| Entity | Purpose and essential fields | Relationships, scalability, and rationale |
|---|---|---|
| **MediaAsset** | Metadata for an immutable S3-compatible object. `id`, `storage_key`, `mime_type`, `byte_size`, checksum, dimensions, `processing_status`, alt-text defaults, created timestamp. | Referenced through explicit product/variant/article bridges. Binaries do not enter PostgreSQL; immutable keys permit CDN caching and safe replacement history. |
| **Article** | Editorial content. `id`, `title`, `slug`, rich body, excerpt, `status`, `published_at`, author reference. | Has media/category/tag/SEO bridges. Separate article content supports blog and knowledge-base expansion without mixing it into product descriptions. |
| **Tag** | Reusable non-hierarchical label. `id`, `name`, `slug`, `status`. | Attached through ProductTag and ArticleTag. Explicit bridges avoid duplicate label text and support future tagged entities without a generic unverified relation. |
| **Category** | Controlled, hierarchical taxonomy. `id`, optional `parent_category_id`, `scope` (`product` or `article`), `name`, `slug`, `status`, display order. | Uses ProductCategory or ArticleCategory bridges. A self-reference supports product navigation now and knowledge-base/article sections later; scope prevents an accidental mixed taxonomy. |
| **SeoPage** | Stable public page identity and metadata. `id`, unique `canonical_path`, title, meta description, robots directive, structured-data payload, `publication_status`. | Connected through VehicleSeoPage, ProductSeoPage, and ArticleSeoPage one-to-one bridges. Concrete bridges preserve foreign keys and stable URLs, unlike a generic `entity_type/entity_id` table. |

## Relationship and integrity rules

### Canonical vehicle and fitment

- Manufacturer → VehicleModel → VehicleGeneration → optional VehicleConfiguration is a strict hierarchy.
- A ProductVariant can fit many generations/configurations; a vehicle can have many matching variants.
- A configuration-level fitment is a narrowing exception, not a duplicate generation-level product.

### Product, offer, and stock

- Product has many ProductVariants; ProductVariant belongs to exactly one Product.
- Bundle contains one or more BundleItems. A BundleItem always references a physical ProductVariant.
- `SellableItem` has exactly one target: ProductVariant **or** Bundle.
- `StockItem` has exactly one target: ProductVariant **or** Bundle. A bundle-targeted StockItem means a physically prepacked bundle.
- A database check constraint enforces the “exactly one target” rule; unique constraints prevent two individual StockItems for the same ProductVariant and two prepack StockItems for the same Bundle.

### Fenders: both required business cases

| Case | Warehouse inventory records | Sale allocation | Stock deduction |
|---|---|---|---|
| Loose left/right fenders | Individual StockItems for left variant and right variant | Two allocations under one OrderItem | One left and one right movement. |
| Already packed fender set | Prepacked Bundle StockItem | One allocation under one OrderItem | One packaged-bundle movement; the package was previously assembled from one left and one right. |

The commercial `Bundle` and its price are the same in both cases. A warehouse can hold either or both stock forms. Inventory availability must select an approved fulfillment path and may not claim both loose components and a packed pair from the same units.

The initial warehouse policy is configurable and prioritizes prepacked bundle stock, then loose-component assembly, then a visible production suggestion for shortages. A shortage must never create a ProductionOrder automatically; staff approval is required.

### Inventory, reservation, and production

- WarehouseInventory is the current projection; InventoryMovement is immutable physical-stock truth, while InventoryReservation is the authoritative reserved-stock record.
- No negative `available_quantity` is permitted.
- ProductionOrder always produces an individual ProductVariant at the Vladivostok production warehouse.
- Production completion creates finished-goods inventory. BundleAssembly, not production, turns individual fenders into a prepacked pair.
- When stock cannot satisfy an allocation, production planning evaluates an active ProductionCapability. The normal target lead time is 5–7 days and must be stored as policy/capability data, not hard-coded presentation content.

### Commercial history and demand intelligence

- WarehousePrice validity windows must not overlap for the same warehouse and SellableItem unless a documented promotion rule is added later.
- OrderItem snapshots retain the customer-facing name, unit price, tax, SKU/bundle composition, and currency at confirmation.
- DemandRequest preserves a raw vehicle request even if it has not been normalized to a canonical vehicle. This prevents demand from disappearing merely because a requested model is not yet in the catalogue.
- Every raw DemandRequest is retained. Only accepted current normalizations contribute to canonical aggregate statistics; automatic duplicate matches are suggestions until staff review.

### Shipping profiles and delivery estimates

Shipping data belongs to a versioned `ShippingProfile`, never only to Product. A profile references a `SellableItem`, which is constrained to exactly one ProductVariant or Bundle; it may override a global configuration for one Warehouse. `ShippingPackage` rows represent individual cargo places, each with gross packaged weight, dimensions, computed volume, packaging/protection, oversized, and stackability flags.

```mermaid
erDiagram
  SELLABLE_ITEM ||--o{ SHIPPING_PROFILE : configured_as
  WAREHOUSE o|--o{ SHIPPING_PROFILE : overrides
  SHIPPING_PROFILE ||--|{ SHIPPING_PACKAGE : contains
  CARRIER ||--o{ CARRIER_SERVICE : offers
  WAREHOUSE ||--o{ WAREHOUSE_CARRIER_ORIGIN : maps
  CARRIER ||--o{ WAREHOUSE_CARRIER_ORIGIN : maps
  CARRIER ||--o{ DELIVERY_QUOTE : returns
  CARRIER_SERVICE o|--o{ DELIVERY_QUOTE : selects
  WAREHOUSE_CARRIER_ORIGIN ||--o{ DELIVERY_QUOTE : originates
  SHIPPING_PROFILE ||--o{ DELIVERY_QUOTE : resolves
  DELIVERY_QUOTE ||--|{ DELIVERY_QUOTE_PACKAGE : snapshots
  SHIPPING_PACKAGE o|--o{ DELIVERY_QUOTE_PACKAGE : copied_from
```

For a fender bundle, the resolver selects a warehouse-specific **prepacked** profile when actual prepacked stock is chosen. If loose components are assembled, it resolves an **assembled_bundle** profile, which may have two cargo places. This makes Vladivostok and Yuzhno-Sakhalinsk packaging truthful without copying products.

`WarehouseCarrierOrigin` maps every active fulfillment warehouse to the carrier’s city and optional terminal identifiers. `DeliveryQuote` stores a short-lived normalized estimate and an immutable package snapshot. It does not store API credentials or customer PII; unlinked diagnostics expire after the retention period. The carrier adapter owns carrier-specific formats and is never imported by catalog or order internals.

## Deferred entities

These are intentionally not detailed in Sprint 1 but have clear extension points: maintenance work orders beyond the implemented Tooling history, raw-material warehouse inventory, suppliers, purchase orders, shipments, payments, returns, customer addresses, staff roles, notifications, SEO redirects, and analytics fact tables. Adding them must extend this model through foreign keys and module contracts rather than adding copied fields to existing entities.

## Workflow schema extensions (approved in Sprint 4)

Sprint 4 approves these as dedicated extension aggregates; detailed table contracts remain in `docs/data-model/workflow-extensions.md` and linked specifications.

- **Inquiry and quotation:** preserve raw FarPost/manual conversation and a time-bound commercial proposal before an Order exists.
- **Order item configuration snapshot:** record thickness/preparation choices, reviewed holes, embedded mounting elements, notes, and reference media without changing the global ProductVariant. Reinforcement is a choice, not an execution SKU.
- **Production task and quality inspection:** assign forming/trimming work; record simple visual QC, rework, inspector, timestamps, comments, and defect photos before finished-goods receipt.
- **Material observation/use/reminder:** track approximate levels, planned/actual bubble-wrap use, warnings, and purchase reminders without claiming raw-material accounting.
- **Shipment and shipment package:** retain actual packing, verified cargo places, and shipment completion separately from a predictive ShippingProfile/DeliveryQuote.
- **Original part and mold project:** track OEM search/acquisition, storage/preparation, owner launch approval, project participants/time/cost/polishing/media, then link the result to Mold and ProductionCapability.
- **Staff authorization assignment:** persist additive role grants and approval delegation if the selected identity solution does not provide sufficient auditable role history.

Alternatives considered: storing these facts in generic notes or JSON fields, or overloading existing Product/Mold/Order records. Both would make permissions, history, reporting, and workflow routing unreliable, so dedicated aggregates are recommended when their implementation phase is approved.
