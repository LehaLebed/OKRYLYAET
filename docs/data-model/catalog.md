# Canonical catalog

`product` is the global manufactured family. `product_variant` is a physical SKU only: for fenders, left and right. Reinforcement and preparation are product configuration choices, not variants. `bundle` is a commercial offer composed through `bundle_item`. `sellable_item` is the one commercial pricing/publishing target, while `stock_item` is the physical inventory form.

```mermaid
erDiagram
  PRODUCT_CATEGORY ||--o{ PRODUCT : groups
  PRODUCT ||--o{ PRODUCT_VARIANT : has
  PRODUCT_VARIANT ||--o{ PRODUCT_FITMENT : fits
  VEHICLE_BODY ||--o{ PRODUCT_FITMENT : matches
  BUNDLE ||--o{ BUNDLE_ITEM : contains
  PRODUCT_VARIANT ||--o{ BUNDLE_ITEM : component
  PRODUCT_VARIANT ||--|| SELLABLE_ITEM : sells
  BUNDLE ||--|| SELLABLE_ITEM : sells
  PRODUCT_VARIANT ||--|| STOCK_ITEM : physical_form
  BUNDLE ||--|| STOCK_ITEM : prepacked_form
```

Product identity is never copied by warehouse or sales channel. Preparation choices are reusable first-class options and become immutable configuration snapshots for commercial/production use; they never create ordinary SKU permutations.

Bundle fulfillment is prepacked stock first, then loose components, then shortage/production suggestion. No production task is created automatically.

`sellable_item.public_slug` is the stable public identifier for one commercial catalog route. It is separate from SKU and product-family slug, is unique when present, and does not change inventory identity or channel mappings.
