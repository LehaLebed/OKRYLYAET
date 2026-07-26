# Quotations and Customizations

## Tables

| Table | Columns and constraints | Lifecycle/audit |
|---|---|---|
| `inquiry` | `id uuid PK`, optional `customer_id/lead_id`, source, raw_message `text NN`, received_at, status, owner_subject, vehicle refs, notes. FKs restrict; index `(status, received_at)`. | Raw message append-only; archive only. |
| `inquiry_item` | `id PK`, `inquiry_id NN`, optional `sellable_item_id`, quantity `>0`, requested_execution (`standard/reinforced`), notes. | Allows several interests; audit M. |
| `quotation` | `id PK`, number unique, inquiry/customer/lead optional refs, status, currency, validity `[valid_from, valid_until)`, warehouse, contact/shipping snapshots, delivery_quote optional, notes, totals. Check positive validity and total formula. | Draft mutable; sent/accepted snapshot fields immutable; converted never editable. |
| `quotation_item` | `id PK`, quotation FK, SellableItem FK, selected ProductVariant FK (required for execution), price snapshots, discount, lead-time days, display/composition snapshots. | `selected_variant` must be item or bundle component; immutable after sent. |
| `quotation_item_customization` | `id PK`, item FK, type, description, quantity N `>0`, extra_price `>=0`, extra_lead_days `>=0`, approval status, production notes. | Versioned/immutable after quotation sent. |
| `order_item_customization` | Same commercial fields plus `source_quotation_item_customization_id N`; FK OrderItem. | Inserted atomically on conversion; immutable snapshot. |

Customization types are `additional_holes`, `embedded_mounting_elements`, `other`; approval is `pending`, `approved`, `rejected`. Reference photos use concrete `quotation_item_customization_media` and `order_item_customization_media` bridges to MediaAsset.

## Conversion

Quotation → Order locks the quotation, requires `accepted`, creates the order/items/customization snapshots once, sets `converted_order_id`, and changes status to `converted`. Unique `converted_order_id` and partial unique accepted conversion prevent two orders. No quotation field is edited afterward.
