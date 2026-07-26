# Information Architecture

## Navigation principle

Navigation reflects work queues, not database modules. Labels use staff language: “Finished inventory,” not `warehouse_inventory`; “Future models,” not `demand_aggregate`.

## MVP navigation

| Area | Primary question | Roles | Notes |
|---|---|---|---|
| Today | What needs attention today? | All, role-filtered | Default landing screen. |
| Inquiries | Who needs an answer now? | Owner, Manager | Includes FarPost/manual intake. |
| Orders | What was promised and what is next? | Owner, Manager, Warehouse scoped | Quotes may initially live as inquiry stage until quote entity is approved. |
| Production Queue | What must be approved and made next? | Owner, Manager view | Owner approval controls visible here. |
| My Production Tasks | What do I do next in workshop? | Production employee, Owner | Phone-first task detail. |
| Finished Inventory | What can be shipped, reserved, or needs attention? | Owner, Manager view, Warehouse | Warehouse-scoped by default. |
| Shipments | What must be packed or dispatched? | Warehouse, Manager view, Owner | Includes delivery estimate and cargo-place verification. |
| Raw Materials | What is low or needs purchase reminder? | Owner, Production, Warehouse packaging scope | Approximate only in MVP. |
| Products | What do we sell and how is it executed? | Owner, Manager view, Content editor scoped | Product architecture actions owner-only. |
| Vehicles | What do parts fit? | Owner, Manager view, Content editor view | No fitment invention. |
| Packaging Profiles | How does this ship from each warehouse? | Owner, Warehouse | Not a generic product dimension screen. |

## Later navigation

| Area | Why later |
|---|---|
| Demand / Future Models | Needs inquiry/demand intake volume and reviewed normalization. |
| Original Parts | Needs approved original-part/project extension model. |
| Molds | Needs mold-project, time/cost, media, and repair extensions. |
| Media / Content | Content editor home once catalogue publishing starts. |
| Knowledge Base | Add when repeatable workshop/warehouse knowledge is documented. |
| Settings | Roles, warehouses, carrier origins, controlled dictionaries; owner-only. |

## Owner-only areas

- Mold-project approval and launch.
- Product architecture/fitment activation, capability activation, sensitive catalog release.
- Global pricing exception, inventory write-off/correction approval, warehouse policy/settings.
- Demand-development decisions, original-part acquisition approval, purchase reminder closure when cost approval is required.

## Employee-specific entry points

- Production employee: **My Production Tasks** with stage action as the first control.
- Warehouse employee: **Shipments** and **Finished Inventory** scoped to assigned warehouse.
- Content editor: later **Media / Content**, with product/vehicle data read-only.

## Shared patterns

- Global search starts with customer, order number, SKU/bundle code, vehicle, and mold/original-part code; it does not expose unrelated personal data.
- Record pages use a summary header, current status, next action, timeline, then collapsible secondary details.
- Breadcrumbs convey business context: Customer → Order → Fulfillment, or Vehicle → Product → Variant.
- Mobile actions are bottom-fixed only for the current safe next action; destructive/approval actions require an explicit confirmation sheet.
