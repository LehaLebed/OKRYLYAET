# Catalog intelligence

## Decision

`/control/catalog` is an operational read model composed from canonical product,
variant, fitment, vehicle, pricing, configuration and aggregate-inventory facts.
It is not a second catalog and does not own product or stock data.

## Reason

A manager needs to find a compatible detail within seconds without navigating
between independent reference lists. The existing PostgreSQL models already own
these facts, so a separate search service or duplicate index would add drift
without value at this stage.

## Consequences

- Search is instant in the current client-side projection and does not reload the page.
- The server projection resolves product title, SKU, vehicle fitment, body aliases,
  OEM references, published configuration count, current warehouse price and
  available aggregate quantity.
- Manufacturer → model → body filtering is dependent: a changed parent clears
  child filters rather than yielding an impossible combination.
- A catalog card links to the existing product, configuration, inventory and
  vehicle workspaces. It does not mutate their records.
- Demo fixtures seed 50 product families across 10 canonical vehicle bodies.
  Their names, descriptions and prices are explicitly development-only.

## Current boundaries

The current schema has aggregate `inventory_balance`, not a physical-inventory
number, and no customer/order domain in `develop`. Therefore catalog search does
not claim to search physical inventory labels or customer names. Those fields can
be added to this projection only after their owning domains are available through
public contracts.

## Future notes

For larger catalogues, preserve the public projection shape and replace only its
delivery strategy with approved server-side filtering or a search index. Do not
make channel, public-site or UI-specific copies of catalog data.
