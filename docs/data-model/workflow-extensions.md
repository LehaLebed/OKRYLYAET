# Workflow Schema Extensions

These approved extensions complement, not replace, core `production_order`, `customer_order`, `order_item`, `warehouse_inventory`, and `inventory_movement`.

```mermaid
erDiagram
  INQUIRY ||--o{ INQUIRY_ITEM : contains
  INQUIRY ||--o{ QUOTATION : sources
  QUOTATION ||--|{ QUOTATION_ITEM : contains
  QUOTATION_ITEM ||--o{ QUOTATION_ITEM_CUSTOMIZATION : requests
  QUOTATION ||--o| CUSTOMER_ORDER : converts_to
  ORDER_ITEM ||--o{ ORDER_ITEM_CUSTOMIZATION : snapshots
  PRODUCTION_ORDER ||--o{ PRODUCTION_TASK : plans
  PRODUCTION_TASK ||--o{ PRODUCTION_STAGE_EVENT : records
  PRODUCTION_TASK ||--o{ QUALITY_INSPECTION : reinspects
  QUALITY_INSPECTION ||--o{ QUALITY_INSPECTION_MEDIA : documents
  QUALITY_INSPECTION ||--o{ REWORK_TASK : requires
  MATERIAL ||--o{ MATERIAL_STOCK : observes
  MATERIAL_STOCK ||--o{ MATERIAL_ADJUSTMENT : audits
  MATERIAL ||--o{ MATERIAL_PURCHASE_REMINDER : prompts
  CUSTOMER_ORDER ||--o{ SHIPMENT : fulfills
  SHIPMENT ||--|{ SHIPMENT_PACKAGE : packs
  SHIPMENT ||--o| LOCAL_DELIVERY : delivers
```

## Extension inventory

| Aggregate | Responsibility and boundary |
|---|---|
| Inquiry / InquiryItem | Preserve raw FarPost/manual request and interest before commercial commitment. |
| Quotation / items / customizations | “Расчёт” is an immutable commercial proposal; it converts without re-entry. |
| OrderItemCustomization | Immutable copied snapshot; never changes global ProductVariant. |
| ProductionTask / stage event | Operational stage history and assignment beneath a human-approved ProductionOrder. |
| QualityInspection / ReworkTask | Append-only visual QC and explicit return-to-work. |
| MaterialStock / adjustment / reminder | Approximate operational material awareness only, not procurement/accounting. |
| Shipment / package / local delivery | Actual fulfillment facts, separate from predicted delivery quote/profile. |
| User role/permission assignment | Additive, auditable authorization grants independent from identity-provider implementation. |

Reinforced fenders require no new entity: they are separate `product_variant`, `sellable_item`, `stock_item`, price, capability, and shipping-profile records. Custom holes/mounts remain item customizations.

## Authorization tables

`user_role_assignment`: `id uuid PK`, `user_subject text NN`, `role_code text NN`, `granted_by_subject text NN`, `granted_at timestamptz NN`, `revoked_at/by/reason N`; partial unique active `(user_subject, role_code)`. Roles: owner, senior_master, production_employee, manager, warehouse_employee, content_editor.

`user_permission_assignment`: same audit shape, `permission_code text NN`; partial unique active `(user_subject, permission_code)`. Initial explicit permission: `qc_inspector`. Only Owner may grant/revoke `qc_inspector`; no permission grants `mold_project_launch`.

## Proposed migration sequence

1. Add dictionaries/extensions and authorization assignments; seed roles/stage definitions, no behavior change.
2. Add inquiry/quotation/customization tables and snapshots; backfill nothing.
3. Add production task/stage/QC/rework tables and immutable event constraints.
4. Add approximate materials/reminders/usage tables.
5. Add shipment/package/local-delivery tables; then connect completion transactions to existing reservations/movements.
6. Add deferred triggers/exclusion/partial indexes; deploy read paths before write actions.
7. Seed standard/reinforced variants, their StockItems/SellableItems/capabilities/profiles through controlled data entry.

Every migration is additive first, reversible where possible, and includes a tested rollback/forward repair note. No destructive migration is in scope.

## Constraint-focused test cases

- variant execution SKUs: left/right standard/reinforced remain unique; customization cannot create SKU.
- quote: one accepted quote converts once; converted snapshot rejects edits; item customization copies exactly once.
- task: unauthorized stage completion fails; invalid stage successor fails; terminal disposition is exclusive.
- QC: rejected/rework part cannot package/receive; rework creates new inspection; only Owner/QC inspector approves.
- inventory: same task cannot create two production receipts or bind to two allocations.
- materials: direct MaterialStock update fails; adjustment records old/new/actor/reason; negative approximate level fails.
- shipment: package cannot reuse allocation; completion without active reservation fails; local delivery completion is idempotent.
- authorization: revoked permission immediately blocks QC; no non-owner can launch mold project even with arbitrary permission.
