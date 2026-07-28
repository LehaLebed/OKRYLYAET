# Product principles

1. OKRYLYAET has one canonical source of truth.
2. Production reality comes before catalog convenience.
3. A physical variant exists only for a real physical identity; a fender is left or right, not standard or reinforced.
4. Configurable preparation prevents SKU and inventory explosion.
5. Options are reusable first-class entities with controlled rules, effects, instructions, and help.
6. Prefer visual explanation before long technical text; media is referenced through `media_asset`.
7. Server-side compatibility and option validation are authoritative.
8. One configuration action must be reusable by website, quotation, order, production specification, and channel projection.
9. Configuration snapshots preserve internal manufacturing knowledge as well as customer wording.
10. Customer language describes the result; internal language describes the operation.
11. The system should prevent invalid or ambiguous preparation before it reaches production.
12. Customer-facing UI explains the result, never internal option codes, storage records, SKUs or missing-content diagnostics.
13. Product photography and visual explanation have priority over decorative interface graphics; until approved media exists, use the shared neutral media frame.
14. A configuration scenario is an approved product definition: groups, applicability, labels and production effects are versioned data, not UI logic.
15. Shared pair choices are applied once; left/right preparation remains independently traceable.
16. A public product page identifies one commercial item and embeds configuration only when that commercial scope is fully supported by the authoritative calculation policy.

## Design-system foundation

The interface uses one shared, semantic design system across the public site and
the Control Panel.

- The visual language is light, calm and technical: white surfaces, measured
  blue accents, quiet borders and minimal shadows.
- Components consume tokens from `apps/web/src/app/styles.css`; product modules
  do not introduce their own colours, spacing scales, focus rings or primitive
  controls.
- Buttons use the primary, secondary, ghost or danger hierarchy. A destructive
  action must never look identical to a normal save action.
- Cards group one bounded object, decision or task. Empty states explain what is
  absent and offer a useful next action where one exists.
- Tables use the shared toolbar, loading skeleton, empty state and pagination
  foundations. Business modules supply their own data and filters.
- Messages communicate success, warning, error or neutral information with text
  as well as colour.
- Tooltips are supplementary help, keyboard-reachable through their trigger and
  never the sole place where an essential instruction appears.
- Lucide is the single icon library. Icon meanings are fixed in the shared UI
  layer rather than drawn independently by individual screens.
- The token architecture includes a future dark-mode mapping, but dark mode is
  not enabled in the product until explicitly approved.
