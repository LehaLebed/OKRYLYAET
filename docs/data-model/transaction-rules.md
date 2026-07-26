# Transaction and Concurrency Rules

## Transaction boundary

Every command that changes stock, reservation, assembly, production status, price applicability, or order fulfillment runs in one PostgreSQL transaction at `READ COMMITTED` isolation with explicit row locks. Where a calculation reads multiple potential stock rows, lock them in deterministic order: `(warehouse_id, stock_item_id)`. The transaction must carry an idempotency key for commands that may be retried.

Do not use a client-side quantity as authority. The authoritative availability is the locked `warehouse_inventory` row:

```text
available_quantity = on_hand_quantity - reserved_quantity
```

## 1. Inventory transaction rules

1. Only the inventory module can insert `inventory_movement` or update `warehouse_inventory`.
2. Create/lock the relevant `warehouse_inventory` row using `SELECT ... FOR UPDATE`; lock source and destination rows in sorted order for a transfer.
3. Validate the movement type, source references, and positive/negative direction before writing.
4. Apply the signed delta to `on_hand_quantity`; physical output is allowed only when resulting `on_hand_quantity >= reserved_quantity`.
5. Insert the immutable movement with the command idempotency key in the same transaction.
6. Commit only if table checks hold. A correction is a reversal movement plus a corrected movement, never an update of an old row.

Transfers are two linked movements sharing a `transfer_reference`: `transfer_out` at source and `transfer_in` at destination. Initial MVP transfers are committed atomically in one database transaction.

## 2. Bundle fulfillment and assembly rules

The default `warehouse.bundle_fulfillment_policy.priority` is:

```json
["prepacked_bundle", "loose_components"]
```

The planner reads this per selected warehouse; later policy values may be introduced through an approved dictionary/ADR.

For a bundle order item, execute the following under one planning transaction:

1. Lock the warehouse balance for the prepacked Bundle StockItem, then balances for every BundleItem's individual StockItem, in deterministic stock-item order.
2. Allocate/reserve available prepacked stock first, up to the requested bundle quantity.
3. For the remaining quantity, calculate each component requirement from `bundle_item.quantity × remaining bundle quantity`.
4. If every component has sufficient available stock, create component allocations and reservations. The bundle is marked `awaiting_assembly`; no fake bundle inventory is created.
5. If a component is short, record the exact `shortage_quantity` on the planned allocation(s), leave those quantities unreserved, and return a production suggestion based on active ProductionCapabilities.
6. A shortage calculation never inserts a ProductionOrder. Only a staff command creates a draft/approved production order.

To complete an order-specific assembly:

1. Lock each active component reservation, its balance, and the prepacked output StockItem balance.
2. Verify reservation quantities and BundleAssemblyItem composition; verify the input StockItems are the individual variants in the Bundle.
3. Decrease each input balance's `on_hand_quantity` and `reserved_quantity`; add `bundle_assembly_input` movements.
4. Increase output prepacked balance `on_hand_quantity`; create the output allocation/reservation and increase output `reserved_quantity` in the same transaction; add `bundle_assembly_output` movement.
5. Mark input reservations consumed and input allocations fulfilled by assembly; retain them as history.
6. Mark BundleAssembly completed with an idempotency key. The output reservation is later consumed by shipment.

For stock assembly not tied to an order, inputs must have enough **available** stock and no input reservation is consumed. It creates prepacked stock that future orders may reserve.

## 3. Reservation transaction rules

1. A reservation is created only for a concrete `order_item_allocation`, warehouse, and StockItem.
2. Lock `warehouse_inventory` before checking availability; require `available_quantity >= reservation.quantity`.
3. Insert one active reservation (partial uniqueness prevents duplicate active reservation per allocation), then increment `reserved_quantity` in the same transaction.
4. Releasing, expiring, or consuming a reservation locks the same balance, decrements `reserved_quantity` exactly once, and moves status from `active` to its terminal state.
5. Expiration is a server-side scheduled maintenance command when scheduling infrastructure exists; until then, staff performs the same explicit release transaction. Expiry must never silently delete a reservation.
6. Shipment consumes an active reservation and writes a negative shipment movement atomically.

## 4. Warehouse price rules

1. A price belongs to `(warehouse, sellable_item)`, never to Product or ProductVariant alone.
2. A quote/order resolves the effective price at a requested timestamp where status is active and `[valid_from, valid_to)` contains the time.
3. PostgreSQL exclusion constraints forbid overlapping scheduled/active price intervals for the same warehouse, SellableItem, and currency. A future promotion model must have its own precedence ADR; it may not bypass this rule.
4. Price changes never update a historical OrderItem. The resolved price ID and all monetary/display values are captured as order snapshots.
5. A zero price is permitted only with an explicit approved reason in the command audit; normal price rows must be positive by operational policy.

## 5. Production-order creation and completion rules

1. The availability planner can calculate shortage and list active capabilities, lead-time data, and materials. It cannot create a ProductionOrder.
2. A staff member explicitly creates a `draft` production order; a staff approval records `approved_at` and `approved_by_subject` before it can enter `queued`.
3. The selected capability must be active, match the requested ProductVariant and Mold, and be effective on the order date. The Mold must be active.
4. The production warehouse must be the active Vladivostok production warehouse. Sales warehouses never manufacture.
5. Material requirements are copied as a read-only recipe reference/snapshot for planning only. No raw-material stock, purchasing, or consumption posting occurs in this release.
6. Completing a production order locks the individual variant's production-warehouse StockItem balance, inserts one `production_receipt` movement, increases `on_hand_quantity`, and transitions the order to `completed` atomically after quality approval.
7. Production creates individual variants only. A prepacked fender set is created later by BundleAssembly.

## 6. Order snapshot rules

At confirmation, write immutable snapshots on `customer_order` and `order_item`:

- contact and shipping details;
- currency, subtotal, discount, and total;
- selected warehouse price ID and unit/line prices;
- display name and SKU/bundle code;
- bundle component list, quantities, and component SKU names for a bundle.

Catalog edits, product renames, price changes, customer edits, and later bundle revisions never rewrite snapshots. An order cancellation changes order/allocation statuses and records its reason; it does not erase the order.

## 7. Demand aggregation rules

1. Every inbound submission inserts a new `demand_request`, including raw vehicle wording and source payload. It is never merged or deleted.
2. Matching may create one or more `demand_request_normalization` rows with `status='suggested'`, method, confidence, and explanation.
3. A staff reviewer accepts, rejects, or supersedes a suggestion. Only one accepted current normalization may exist per raw request.
4. `demand_aggregate` identifies a canonical generation/configuration and requested product type; statistics count accepted current mappings, not raw text equality and not suggestions.
5. If no canonical vehicle exists, keep the request unmatched. It becomes aggregatable only after a vehicle is added and a reviewer accepts a normalization.
6. Dashboard counts are a query/materialized view that can be rebuilt from raw requests plus accepted mappings; no destructive aggregate counter is authoritative.

## 8. SEO canonical URL and redirect rules

1. A published vehicle/product/article subject has at most one SeoPage and one canonical internal path.
2. Canonical and redirect paths are normalized absolute paths: start with `/`, no host, scheme, query, fragment, duplicate slash, or trailing slash except root.
3. A canonical path is never reused after archive; create a redirect to the successor page or retain an explicit noindex page.
4. An active redirect source cannot equal a canonical path, target itself, form a loop, or point to another redirect. A deferred trigger enforces cross-table uniqueness and target validity.
5. Prefer permanent redirects for URL changes. Temporary redirects require a documented reason and review date.

## 9. Delivery-quote rules

1. The request first resolves the actual/recommended fulfillment warehouse and applicable fulfillment form from inventory policy. Shipping never assumes the company-wide default warehouse.
2. Resolve a warehouse-specific active/effective ShippingProfile first; if none exists, use an active/effective global profile for the same SellableItem and fulfillment form. If neither exists, return `unavailable` without a carrier call.
3. Resolve an active WarehouseCarrierOrigin for the chosen warehouse and carrier. Its city/terminal IDs are the only source of carrier origin identifiers.
4. Convert each ShippingPackage to normalized metric package data. Copy the actual resolved values into DeliveryQuotePackage before calling the adapter so later profile changes cannot alter diagnostics.
5. A server-side DeliveryCalculator invokes only a carrier adapter. The browser receives a normalized quote/result and never credentials, carrier request payload, secret, or unredacted response.
6. Save a DeliveryQuote only after validating the normalized response. Store redacted diagnostic data and a request fingerprint for idempotent short-window retries; do not cache a quote past its expiry as a current price.
7. A quote is an estimate, not a booking. Selecting a quote for an order snapshots it; shipment booking/actual carrier tariff remains a later workflow.

## 10. Delivery-quote concurrency and privacy

- Use a request fingerprint composed from carrier, origin mapping, destination, selected service, ShippingProfile revision, and normalized package values. Concurrent identical in-flight requests may reuse a non-expired `quoted` result after locking by fingerprint; failed/unavailable responses are not treated as a quote.
- Quote persistence must reject a profile whose effective period has ended between resolver read and insert; lock/read profile or revalidate effective dates at write time.
- Unlinked quote cleanup is a controlled server-side retention job/manual operation. It deletes or redacts diagnostics only after `retention_until`; quote rows linked to orders preserve their normalized snapshot.
- No customer name, telephone, full address, API token, authorization header, or unredacted carrier response may enter DeliveryQuote, application logs, browser telemetry, or analytics events.

## 11. Concurrency safeguards

| Risk | Required control |
|---|---|
| Overselling | Lock balance row; `reserved_quantity <= on_hand_quantity`; reservation increment and active reservation insert occur atomically. |
| Duplicate reservations | Partial unique active reservation per allocation plus idempotency key at command boundary. |
| Duplicate inventory movements | Unique `(warehouse_id, idempotency_key)` and immutable ledger. Retried commands return the existing result. |
| Invalid bundle assembly | Lock all component/output balances and reservations; validate BundleItem composition and output prepacked StockItem with deferred constraints. |
| Negative available stock | Generated `available_quantity`; checks on on-hand/reserved quantities; no physical outflow can reduce on-hand below reserved. |
| Double consumption of packed stock | Output prepack reservation is created in the same assembly transaction that consumes components; shipment requires that active reservation. |
| Duplicate production output | Production-completion idempotency key and unique production-receipt source rule; order status lock prevents a second completion. |
| Price race at order confirmation | Resolve effective price and write snapshot within the confirmation transaction; snapshots do not depend on later price changes. |
| Conflicting demand normalization | Partial unique accepted/current mapping per raw request; reviewer action locks the request's mappings. |
| Wrong delivery origin/profile | Resolve by actual fulfillment warehouse; active origin/profile constraints plus revalidation at quote write. |
| Duplicate carrier quote calls | Fingerprint and non-expired quote lookup under lock; adapter retry uses the same server-side idempotency context where supported. |

## Isolation escalation

`READ COMMITTED` plus row locks is the default. Use `SERIALIZABLE` only for a demonstrated multi-row anomaly that cannot be eliminated by deterministic locking and explicit constraints; retry serialization failures with the same idempotency key. This preserves a simple operational model for the MVP.

## Sales-channel publishing transactions

1. A listing projection resolves canonical catalog, pricing, inventory, media, vehicle, and shipping data through public module contracts, then applies only the listing’s explicit mapping/override/rule. It never writes to those source modules.
2. A price rule selects exactly one source (`canonical_price` or an approved warehouse price), then applies at most one adjustment and one rounding rule. No channel rule can reference another channel rule.
3. Availability locks/reads the inventory projection at one consistent point, applies safety stock and selected permitted warehouse set, and emits only the configured channel policy. It never exposes production quantity.
4. Before a non-dry-run export/sync, persist the normalized outgoing snapshot and an account-scoped idempotency key. A retry with that key returns/reuses the existing job/item intent rather than making a duplicate listing.
5. A sync item records its action, external-ID snapshot, outgoing snapshot, and redacted result. A failure creates a `channel_error`; raw headers, tokens, and secrets are rejected before persistence/logging.
6. Bulk export/publish requires an explicit staff confirmation. Deactivate is explicit; automatic deletion is prohibited unless a later channel policy and ADR approve it.

## Sprint 4 workflow transactions

1. **Inquiry → quotation:** lock inquiry; copy selected customer/vehicle/item context to draft quote; raw inquiry stays unchanged.
2. **Quotation → order:** lock accepted quote; verify validity; insert Order, items, customization snapshots, one conversion link; mark quote converted atomically.
3. **Shortage → suggestion:** calculate missing allocation only; create no task/order automatically.
4. **Approval → queued task:** authorized staff locks approved ProductionOrder; creates task/stages once; queues it.
5. **Stage transition:** lock task/current stage; validate configured successor; append event; update projection.
6. **Failed QC → rework:** authorized inspector appends inspection, creates one ReworkTask, returns named stage.
7. **Rework → reinspection:** complete rework, append stage event, create next QC inspection number.
8. **Passed QC → packaging:** inspector permission required; append approval; only then open packaging stage.
9. **Completion → warehouse:** lock task/disposition and stock; verify passed QC; post exactly one production receipt.
10. **Completion → direct allocation:** same validation; bind task output once to one allocation/reservation, then shipment may consume it.
11. **Packaging → shipment package:** lock shipment/package sequence; snapshot actual measurements; verify allocation not already packaged.
12. **Shipment completion:** lock reservations/balances; consume reservations, post shipment movements, complete allocations/shipment atomically.
13. **Material correction:** lock MaterialStock; insert adjustment with old/new/reason; update balance together; never direct-update balance.
14. **Reminder lifecycle:** transition open→ordered→purchased/cancelled with actor/time/reason; no deletion.
15. **Local delivery completion:** assigned actor locks shipment/local delivery; records completion time, then completes shipment only once.
