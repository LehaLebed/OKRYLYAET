# Catalog management

## Decision

The Control Panel is the authoring source for public catalog data. The website
uses published canonical records as a read model; it does not create or repair
catalog data.

## Flow

```text
Vehicle → Product → Configuration → Media → Pricing → Publication → Public website
```

Each step owns only its canonical data:

- Vehicles owns `manufacturer`, `vehicle_model`, and `vehicle_body`.
- Products owns the product family, physical variant, fitment and sellable item.
- Configuration owns product-defined scenarios, groups, assignments and effects.
- Media owns `media_asset` and explicit product/variant associations.
- Pricing owns effective-dated `warehouse_price` revisions.
- Publication owns a product's publication state and validates read-model
  prerequisites without copying catalog data.

## Publishing guard

A product can be published only with verified vehicle fitment, a canonical
product hero asset, an active warehouse price, and a published configuration
scenario when it has active option assignments. A product with no configuration
may still be published; configuration is not invented for simple products.

## Local media adapter

Control supports a development upload adapter so the end-to-end authoring flow
can be verified locally. It creates a `media_asset` metadata record and stores
the development file under the local public upload directory. Production must
replace only this adapter with the approved S3-compatible storage adapter;
media metadata and associations remain unchanged.

## Archive and revision policy

Products are archived rather than deleted. Price changes close the current
effective revision and append a new row. Public identity remains separate from
SKU and warehouse facts.
