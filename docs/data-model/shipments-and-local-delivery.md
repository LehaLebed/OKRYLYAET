# Shipments and Local Delivery

| Table | Columns and constraints | Lifecycle/audit |
|---|---|---|
| `shipment` | `id PK`, number unique, customer_order FK, warehouse FK, fulfillment method (`pickup/local_delivery/transport_company`), status (`draft/prepared/dispatched/completed/cancelled`), carrier/delivery_quote N, recipient/contact snapshots, dispatched/completed timestamps. | Shipment consumes only active reservations; completed is immutable. |
| `shipment_package` | `id PK`, shipment FK, source shipping profile/package N, place number, actual gross kg/dimensions/volume, measurement status (`estimated/verified`), packaging flags, stock item/allocation N. Unique `(shipment,place_number)`; measurements positive; source allocation unique among active packages. | Actual package snapshot; verification actor/time required when verified. |
| `local_delivery` | `id PK`, shipment FK unique, address snapshot NN, recipient/phone snapshot NN, time window N, price `>=0`, performer type (`company/taxi/other_external`), performer contact N, status (`planned/assigned/in_transit/completed/failed/cancelled`), notes, completed_at. | Completion requires assigned warehouse staff/owner and records actor/time. |

Transport-company shipment keeps carrier booking out of scope. Local delivery has no route optimization. Shipment completion posts physical movements and fulfills allocations atomically.
