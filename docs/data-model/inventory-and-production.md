# Inventory and Production

## Non-negotiable distinction

Inventory answers: **where is a physical SKU now, and can it be allocated?**

Production answers: **can a missing physical SKU be made, with which mold, and by when?**

They are separate modules, tables, workflows, and statuses.

## Initial locations

| Location | Role |
|---|---|
| Vladivostok production | Manufacturing site; creates finished physical stock through production completion. |
| Vladivostok sales warehouse | Sales and fulfillment warehouse. |
| Yuzhno-Sakhalinsk sales warehouse | Sales and fulfillment warehouse. |

Model all three as locations/warehouses from the beginning. The production site may later gain its own work-in-progress location, but it must not be represented as a stock quantity embedded in a product.

## Inventory model

The inventory ledger is authoritative. Inventory tracks a `stock_item`, not a product directly. A stock item is either an individual physical `product_variant` or a specific prepacked `bundle`. This keeps both loose-fender and prepacked-pair handling relational and auditable.

Each entry has at least:

- ID, occurrence timestamp, and actor/source;
- warehouse/location ID;
- physical `stock_item` ID;
- movement type and signed quantity;
- optional reservation, order, production-order, or adjustment reason reference;
- immutable audit information.

Typical movement types: receipt, transfer_out, transfer_in, shipment, return, production_receipt, bundle_assembly_input, bundle_assembly_output, write_off, and correction. Reservations and releases are represented by `inventory_reservation` records; they change reserved availability but do not physically move stock.

`inventory_balance` is a derived projection per `(warehouse_id, stock_item_id)` containing at least `on_hand`, `reserved`, and `available`. It is updated transactionally with physical movements and reservations in the MVP. It can later be rebuilt or moved to an asynchronous projection without changing callers.

```text
available = on_hand - reserved
```

No negative available balance is permitted. Reservations must be concurrency-safe database transactions.

## Warehouse-specific pricing and availability

Products and physical variants are global. A `warehouse_price` references a warehouse and either a physical variant or commercial bundle. Prices may legitimately differ between Vladivostok and Yuzhno-Sakhalinsk.

Warehouse-specific availability is derived per variant:

- `ready_to_ship`: available stock exists at that warehouse;
- `reserved`: all relevant current stock is reserved;
- `manufactured_on_demand`: no allocatable stock there, but an eligible production capability exists;
- `unavailable`: neither allocatable stock nor a valid manufacturing path exists.

The normal on-demand manufacturing promise is **5–7 days**. Treat this as a configurable policy/lead-time rule, not hard-coded marketing text. The actual promise later depends on production queue and logistics.

## Fenders and commercial bundles

One physical fender pair has two variants: left and right. A discounted set is a `commercial_bundle` with two modes of fulfillment:

- **Loose components:** inventory contains the left and right stock items. The bundle expands into both requirements at sale time.
- **Prepacked bundle:** an assembly operation consumes one left and one right stock item and creates one prepacked-bundle stock item. The sale reserves that packed item.

The commercial bundle remains one offer in both cases. Warehouse inventory determines which fulfillment path is possible.

The initial per-warehouse priority is: use existing prepacked stock first; otherwise assemble from loose left/right stock; otherwise show the exact shortage and a production suggestion. This policy is designed to be configurable by warehouse later.

On a set order:

1. Pricing resolves the bundle price.
2. Orders expands it into `bundle_item` requirements.
3. Inventory either reserves one left and one right stock item, or one prepacked-bundle stock item, at the selected fulfillment warehouse.
4. Shipment posts movements for the stock items actually fulfilled.
5. If required stock is unavailable, production policy is evaluated for the missing individual variant(s) and the shortage is shown. No production order is created automatically; a staff member must approve it. A prepacked bundle is assembled only after those components exist.

Do not create a mold or fiberglass production recipe for a fictitious “pair” SKU. A prepacked pair is legitimate inventory only when it is a real, independently handled package, with an auditable assembly from left and right components.

## Production model

A `production_order` is created for a physical variant, not a catalogue page or commercial bundle. It references:

- requested physical variant and quantity;
- selected production location;
- production capability and mold;
- order/reservation/demand source where applicable;
- planned and actual dates;
- workflow status and quality result.

Production completion produces a `production_receipt` ledger entry into the selected finished-goods location. From then on, the goods are inventory and can be reserved/shipped normally.

Molds maintain their own lifecycle and maintenance history. A variant can be made only when a compatible mold is active and not blocked by repair or maintenance policy.
