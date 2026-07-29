# Statuses and Enumerations

## Storage policy

Initial implementations store controlled values as `text` with named `CHECK` constraints rather than PostgreSQL `CREATE TYPE` enums. This keeps small-team schema changes reversible and makes dictionary values visible in migrations. Values are lower `snake_case`; application labels are not stored as status values. A value may only be added through an approved schema change and ADR when it changes business meaning.

## Core dictionaries

| Constraint/dictionary | Allowed values | Meaning |
|---|---|---|
| `entity_status` | `draft`, `active`, `archived` | Reusable lifecycle for master records where no more specific status exists. |
| `product_type` | `front_fender`, `body_kit`, `front_lip`, `side_skirt`, `spoiler`, `bumper`, `other` | Product family; `other` requires a note until a new type is approved. |
| `fender_side` | `left`, `right`, `not_applicable` | Physical orientation of a ProductVariant. |
| `fitment_status` | `verified`, `provisional`, `retired` | Only `verified` fitment is shown as compatible publicly. |
| `sellable_item_type` | `variant`, `bundle` | Which one-of target a SellableItem represents. |
| `stock_item_type` | `individual_variant`, `prepacked_bundle` | Physical inventory form. |
| `product_option_input_type` | `boolean`, `single_choice`, `multiple_choice` | Controlled customer-input semantics for a reusable preparation option. |
| `product_option_charge_scope` | `per_configuration`, `per_component`, `per_bundle` | Whether a chosen operation is charged once or per physical component. |
| `product_option_rule_effect` | `visibility`, `requirement`, `prohibition` | Controlled configuration rule result. |
| `product_option_rule_operator` | `equals`, `not_equals`, `in`, `not_in`, `selected`, `not_selected` | Comparison operation for a controlled rule subject. |
| `product_configuration_validation_status` | `valid`, `invalid` | Server-side validation result stored in an immutable snapshot. |
| `warehouse_type` | `production`, `sales` | A production warehouse may receive production output; a sales warehouse fulfills customers. |
| `inventory_movement_type` | `opening_balance`, `receipt`, `transfer_out`, `transfer_in`, `shipment`, `return`, `production_receipt`, `bundle_assembly_input`, `bundle_assembly_output`, `write_off`, `correction`, `reversal` | Immutable physical stock change. Reservation/release are not movements. |
| `reservation_status` | `active`, `released`, `consumed`, `expired`, `cancelled` | A reservation is active only while it reduces available stock. |
| `assembly_status` | `draft`, `completed`, `cancelled` | Only completed assembly posts movements. |
| `price_status` | `scheduled`, `active`, `expired`, `cancelled` | A price may be prepared before its validity starts. |
| `mold_status` | `draft`, `production`, `maintenance`, `repair`, `retired`, `archived` | Tooling registry lifecycle. These values do not create production, maintenance or repair work. |
| `mold_event_type` | `created`, `activated`, `replaced`, `archived`, `scheduled_maintenance`, `repair`, `polishing`, `cleaning`, `diagnostics`, `shot_increment` | Immutable Tooling lifecycle, service or counter event; it does not create production work. |
| `material_type` | `vinyl_ester_resin`, `fiberglass`, `gelcoat`, `pigment`, `hardener`, `release_agent`, `adhesive`, `packaging`, `other` | Master/recipe classification; not raw-material stock. |
| `capability_status` | `active`, `paused`, `retired` | Only active capability can be selected for production. |
| `production_order_status` | `draft`, `approved`, `queued`, `in_progress`, `quality_check`, `completed`, `cancelled` | Stock shortage never creates any status automatically. Staff approval is required before `approved`. |
| `production_job_status` | `draft`, `ready`, `in_progress`, `paused`, `completed`, `cancelled` | Implemented execution-only job lifecycle. It does not plan demand, reserve stock, create an order or increment Tooling shots. |
| `customer_type` | `person`, `organization` | Customer record form. |
| `lead_status` | `new`, `contacted`, `qualified`, `converted`, `lost`, `archived` | Sales lead lifecycle. |
| `demand_request_status` | `new`, `reviewing`, `normalized`, `declined`, `archived` | Status of the original submission; it is never deleted after normalization. |
| `demand_normalization_status` | `suggested`, `accepted`, `rejected`, `superseded` | A suggestion has no statistical effect until accepted. |
| `order_status` | `draft`, `pending_confirmation`, `confirmed`, `reserved`, `production_pending`, `ready_for_fulfillment`, `partially_fulfilled`, `fulfilled`, `cancelled` | Commercial workflow; fulfillment allocations determine operational state. |
| `allocation_status` | `planned`, `reserved`, `awaiting_production`, `fulfilled`, `released`, `cancelled` | Operational state for one physical fulfillment requirement. |
| `media_processing_status` | `uploaded`, `processing`, `ready`, `rejected`, `archived` | Media is publicly usable only when ready. |
| `article_status` | `draft`, `review`, `published`, `archived` | Editorial lifecycle. |
| `seo_publication_status` | `draft`, `published`, `noindex`, `archived` | Canonical page visibility. |
| `redirect_type` | `permanent`, `temporary` | HTTP 301/308-like versus 302/307-like intent; permanent is the default for migrated SEO URLs. |
| `shipping_profile_status` | `draft`, `active`, `inactive`, `archived` | Only an active, effective profile may be quoted. |
| `shipping_fulfillment_form` | `individual_variant`, `assembled_bundle`, `prepacked_bundle` | The physical form being quoted; it determines package configuration. |
| `shipping_weight_unit` | `g`, `kg` | Unit on a profile cargo place; quotes normalize to kilograms. |
| `shipping_dimension_unit` | `mm`, `cm`, `m` | Unit on a profile cargo place; quotes normalize to centimetres/metres cubed. |
| `packaging_type` | `standard`, `protective_wrap`, `rigid_crate`, `pallet`, `custom` | Per-cargo-place packaging form. |
| `carrier_status` | `active`, `inactive`, `archived` | Carrier master lifecycle. |
| `carrier_service_status` | `active`, `inactive`, `archived` | Carrier service lifecycle. |
| `origin_status` | `active`, `inactive`, `archived` | Whether a warehouse-to-carrier origin mapping can be quoted. |
| `delivery_quote_status` | `pending`, `quoted`, `unavailable`, `failed`, `expired`, `selected` | Quote request/result lifecycle; a quote is never a shipping booking. |
| `delivery_destination_type` | `city`, `terminal` | Destination selected for a carrier quote. |
| `quotation_status` | `draft`, `sent`, `accepted`, `rejected`, `expired`, `converted` | Converted quotes are immutable. |
| `customization_status` | `pending`, `approved`, `rejected` | Approved customization is visible to production/QC. |
| `production_task_status` | `draft`, `queued`, `in_progress`, `blocked`, `awaiting_qc`, `rework`, `packaging`, `completed`, `cancelled` | Task operational state beneath ProductionOrder. |
| `qc_result` | `approved`, `rework_required`, `rejected` | Final visual QC outcome. |
| `material_reminder_status` | `open`, `ordered`, `purchased`, `cancelled` | Approximate-material purchase reminder. |
| `fulfillment_method` | `pickup`, `local_delivery`, `transport_company` | Order/shipment fulfillment choice. |
| `shipment_status` | `draft`, `prepared`, `dispatched`, `completed`, `cancelled` | Actual fulfillment lifecycle. |
| `sales_channel_account_status` | `disconnected`, `connected`, `disabled`, `error` | Account connectivity, not publication state. |
| `channel_listing_status` | `draft`, `ready`, `validation_failed`, `queued`, `published`, `paused`, `error`, `archived` | Publication projection lifecycle for one account/item. |
| `channel_availability_policy` | `exact_quantity`, `in_stock_boolean`, `made_to_order`, `hide_when_out_of_stock` | Controlled channel projection of inventory, never a replacement inventory balance. |
| `channel_export_format` | `csv`, `xml`, `xlsx`, `yml`, `json` | Export representation; only CSV/XML are generated in the foundation. |
| `channel_delivery_method` | `download`, `hosted_feed`, `direct_api` | Delivery mechanism configured per export profile. |
| `channel_export_job_status` | `queued`, `running`, `succeeded`, `failed`, `cancelled` | Audited file/feed generation lifecycle. |
| `channel_sync_operation` | `publish`, `update`, `deactivate`, `status_refresh` | Explicit external action; delete is intentionally absent. |
| `channel_sync_job_status` | `queued`, `running`, `succeeded`, `partial_failure`, `failed`, `cancelled` | Whole synchronization lifecycle. |
| `channel_sync_item_status` | `queued`, `running`, `succeeded`, `failed`, `skipped` | One listing action within a sync job. |

## Vehicle configuration dictionaries

These values are optional in `vehicle_configuration`; only populate an attribute when it affects verified fitment.

| Field | Values / type |
|---|---|
| `facelift_phase` | `pre_facelift`, `facelift`, `unknown` |
| `body_style` | `sedan`, `hatchback`, `wagon`, `coupe`, `suv`, `crossover`, `pickup`, `van`, `other` |
| `steering_side` | `left_hand_drive`, `right_hand_drive` |
| `drivetrain` | `fwd`, `rwd`, `awd`, `4wd` |
| `door_count` | small integer from 2 through 6 |
| `market_code` | ISO-like or controlled regional code; no free-form label |

`engine_code`, `trim_name`, and `wheelbase_mm` remain typed text/text/smallint because manufacturer naming is not globally enumerable.

## Transition authority

- Archiving requires a staff actor and a reason; no status may hide historical orders, movements, demand submissions, or completed production.
- `production_order_status` transition to `approved` requires a staff approval actor distinct from the automated shortage calculation.
- Only an inventory transaction can change a reservation from `active` to `consumed`.
- `demand_normalization_status=accepted` requires a staff review unless a future ADR explicitly approves automatic acceptance.
