# Configuration builder

`product_configuration_scenario` owns an ordered set of `product_configuration_group` records. Groups are product data: title, description, presentation and scope are never inferred from a React option code. Existing reusable `product_option` records remain the option library; `product_option_assignment` supplies product-specific wording, effects, scope and extension class.

Customer, manager and production wording are separate assignment/choice facts. Internal codes remain stable and never appear in customer output.

`PRODUCT_PREPARATION` changes the manufactured item and may map to production operations. `SUPPLY_ADDON` is reserved for a supplied physical item and is not seeded or shown publicly.

## Studio placement and effects

`product_configuration_group_option` is the explicit ordered link between a scenario group and a product option assignment. The legacy group reference remains and is backfilled for safe transition.

`product_option_price_effect_revision` records fixed, percentage-ready or zero effects per assignment choice. Revisions are append-only; read models use the active revision while accepted configuration snapshots retain their historical calculation.
