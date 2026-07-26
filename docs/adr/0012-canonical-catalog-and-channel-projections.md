# ADR 0012: Canonical Catalog and Channel Projections

- Status: Accepted
- Date: 2026-07-25

OKRYLYAET catalog, pricing, inventory, descriptions, and media are the source of truth. FarPost, Avito, Japancar, and future channels receive normalized projections with optional channel mappings/overrides. External edits do not write back into canonical data automatically.

This avoids duplicated products per marketplace and prevents an external platform from silently changing availability or commercial truth. Channel-specific text, category, image selection, price adjustment, availability wording, and external listing ID are explicitly scoped to a `channel_listing`.
