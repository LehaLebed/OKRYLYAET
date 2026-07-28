# Catalog lifecycle

## Decision

The Control Panel is the only write surface for canonical product lifecycle:
create, edit, publish, unpublish, archive, restore and duplicate.

## Reason

The public website must reflect approved product facts without a manual export,
second database, or a copied website catalogue.

## Consequences

- A created product is always a `draft`.
- Publication is blocked until verified vehicle fitment, published configuration
  scenario, hero media, active warehouse price, public name, short description
  and required SEO metadata exist.
- Publishing changes the canonical `product.publication_status`; public read
  models query only `published`, non-archived products.
- Archive is a reversible lifecycle state. It retains the product and historical
  references but removes the item from public read models. Restore returns it as
  a draft for deliberate review.
- Every lifecycle command writes an immutable `audit_event`.

## Future notes

Object-storage upload and richer price/media editors remain separate approved
workflows. The current create flow accepts a supplied media object key and
creates only metadata; it never stores image bytes in PostgreSQL.
