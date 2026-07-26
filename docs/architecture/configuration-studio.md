# Configuration Studio

## Decision

`/control/configurations` is the canonical operational surface for authoring a published product configurator. It composes existing product, option, configuration scenario, price-effect, media and production-operation domains rather than creating a parallel catalog model.

## Reason

An owner must be able to create a configurable product without editing seeds or React code. Customer labels, applicability, prices and workshop instructions remain data, not product-family conditionals in the public UI.

## Consequences

- `product_option` remains a reusable library item; `product_option_assignment` remains its product-specific context.
- `product_configuration_group_option` explicitly places an assignment in an ordered scenario group. The old group reference remains for transitional reads.
- `product_option_price_effect_revision` is append-only. The active revision feeds calculations; prior revisions preserve commercial history.
- Studio previews use the same generic `ProductConfigurator` renderer as the public website. Draft scenarios are previewable only in Control.
- Production mappings remain records in `product_option_choice_operation`, never React branches.
