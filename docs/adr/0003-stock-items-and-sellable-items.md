# ADR 0003: Separate Sellable Items from Stock Items

- Status: Accepted
- Date: 2026-07-24

## Context

Products exist globally and must not be copied by warehouse. A fender pair can be sold as a discounted commercial bundle while a warehouse may hold either loose left/right components, a physically packed pair, or both.

## Decision

Introduce two constrained supporting entities:

- `sellable_item` identifies what can be priced and ordered: exactly one ProductVariant or Bundle.
- `stock_item` identifies what inventory can hold and move: exactly one individual ProductVariant or one physically prepacked Bundle.

Both entities use two nullable foreign keys protected by an exclusive-or check constraint and partial unique indexes. They are not polymorphic `type/id` pairs.

## Consequences

- A Bundle remains a commercial definition and does not duplicate a Product or ProductVariant.
- Loose components and a prepacked bundle can coexist in the same warehouse with independent balances.
- Warehouse prices and order lines consistently reference sellable items; balances and movements consistently reference stock items.
- A prepacked bundle is inventory only after a recorded assembly consumes its component stock.

## Rejected

- A fake “pair product variant” for every bundle: it confuses commercial offers with manufactured goods and creates duplicate molds/fitments.
- Storing `product_variant_id` or `bundle_id` directly in every price/order/inventory table: it requires weak polymorphic constraints in every table.
