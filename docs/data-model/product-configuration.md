# Product configuration

`product_variant` is only the physical base identity. `product_option` and `product_option_choice` define reusable preparation choices; `product_option_assignment` attaches them to a product and can override effects by choice. Rules are controlled relational conditions, not arbitrary executable JSON.

Reusable library options have `draft`, `published` and `archived` statuses. A public read model exposes only active assignments included in a published scenario.

```mermaid
erDiagram
  PRODUCT ||--o{ PRODUCT_VARIANT : has
  PRODUCT ||--o{ PRODUCT_OPTION_ASSIGNMENT : configures
  PRODUCT_OPTION ||--o{ PRODUCT_OPTION_CHOICE : contains
  PRODUCT_OPTION ||--o{ PRODUCT_OPTION_ASSIGNMENT : assigned
  PRODUCT_OPTION_ASSIGNMENT ||--o{ PRODUCT_OPTION_RULE : constrained_by
  PRODUCT ||--o{ PRODUCT_OPTION_PRESET : offers
  PRODUCT_OPTION_PRESET ||--o{ PRODUCT_OPTION_PRESET_ITEM : preselects
  PRODUCT_CONFIGURATION ||--o{ PRODUCT_CONFIGURATION_SELECTION : snapshots
  PRODUCT_OPTION_CHOICE ||--o{ PRODUCT_CONFIGURATION_SELECTION : selected
```

`product_configuration` and selections are immutable snapshots after locking. A prepared physical unit, when the future workflow creates one, points to this exact snapshot through `stock_item.prepared_configuration_id`; it is a different stock fact, not an extra quantity of the base item.

The initial LC100 choices are thickness, mounting holes, antenna hole, side-repeater opening, molding type, and mirror embedded mounts. Values are development structure only; commercial option amounts remain unconfigured.

Sprint 16 adds product-defined scenarios and ordered customer groups. LC100 configures `Исполнение`, `Что подготовить?`, and the molding-hole question as data. A pair shares execution while component preparations retain explicit left/right scope; mixed execution is invalid.
