# Public product detail page

Public product routes extend, but never replace, the canonical vehicle taxonomy:

`/{manufacturer}/{model}/{body}/{commercial-item}`

The commercial item is a `sellable_item.public_slug`, not a SKU. The initial LC100 routes are `front-left-fender`, `front-right-fender`, and `front-fender-pair`.

The page answers, in order: what the item is, its vehicle platform and physical scope, availability, starting price, and how it can be prepared. Customer-facing pages use customer wording from the configuration scenario only. Internal option codes, SKUs, source records and diagnostics are prohibited.

Single physical variants embed the generic data-driven configurator. The pair page remains one commercial bundle page. Until component-scoped pair configuration is persisted, it must not simulate a mixed left/right calculation; it explains the current boundary and links to the two physical items.
