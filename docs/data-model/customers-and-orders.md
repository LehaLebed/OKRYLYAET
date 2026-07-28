# Customers and Orders Foundation

## Customer

`customer` stores durable customer preferences: optional full name, required phone, email, city, pickup/shipping preference, preferred carrier, messenger preference and notes. Phone is the minimum pickup contact; no artificial regional-delivery fields are imposed on a pickup customer.

## Inquiry

`customer_inquiry` preserves raw context before commercial commitment. Source and status are constrained dictionaries. An inquiry can reference canonical vehicle body and sellable item data, but it is never an order.

## Order foundation

`customer_order` is an internal commercial record with one or more `customer_order_item` records. It owns delivery detail and a future production authorization record. `customer_order_item` can reference a `production_group` without owning its physical jobs. Its accepted configuration snapshot is reserved for a later commercial-confirmation action.

Regional transport-company orders require recipient name, phone, destination city and carrier both in Zod validation and database check constraints.

## Audit and reservation links

`customer_timeline_event` is append-only history. It records customer creation, inquiry, reservation, production, shipment, cancellation and explicit notes. `customer_order_item_reservation` links a commercial line to the existing canonical `inventory_reservation`; it does not create another stock system.
