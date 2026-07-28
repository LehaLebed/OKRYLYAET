# Product management

## Decision

Catalog Builder reuses the existing canonical data model. It does not introduce
an editor-specific product table.

## Creation transaction

Creating a product creates the smallest viable canonical set:

1. `product` in `draft` state;
2. one physical `product_variant` with a real SKU and optional side;
3. verified `product_fitment` to a canonical `vehicle_body`;
4. one `sellable_item` and `stock_item` for that physical variant;
5. one effective `warehouse_price` revision.

Product configuration, media and publication remain separate subsequent steps.
This prevents configuration choices from becoming extra products or SKUs.

## Publication state

`product.publication_status` supports `draft`, `internal_review`, `published`,
and `archived`. Only `published` products are returned from public catalog read
models. Archiving preserves historical references and removes the product from
normal public/control lists.

## Media

`media_asset` contains metadata and an object key, never binary media. A
`product_media` association supplies the product-level hero role used by the
publication guard. Variant-specific media remains useful for physical detail.

## Price changes

`warehouse_price` stores amounts in kopeks, scoped to a warehouse and a
sellable item. The editor appends revisions and marks the prior row
`superseded`; it does not overwrite price history.
