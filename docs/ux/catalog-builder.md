# Catalog Builder UX

## Primary question

“What is still required before this product can be shown to customers?”

## Flow

The Catalog Builder home follows the authoring order: Vehicles, Products,
Configurations, Prices, Media, and Publications. Each step is reachable from
the Control Shell and offers an intentional next action.

## Vehicle creation

The vehicle wizard captures the permanent public spine—manufacturer, model,
body/series—first. Compatibility, aliases, OEM, SEO and media are enrichments
of the canonical body record and never add another public URL segment.

## Product creation

The product form creates a draft. It asks only for the canonical family,
physical base variant, fitment, base price and lead time required to begin
catalog authoring. It does not ask for configuration options that may not apply
to the product.

## Publication

The publication list shows actionable missing facts rather than a raw database
status. The primary action is disabled until server validation confirms the
item can be published.

## Responsive behaviour

Desktop uses a form plus a sticky authoring summary. On mobile the summary
moves below the form, steps scroll horizontally, controls remain full-width,
and no table is required for creation.
