# Original Parts and Mold Development

## Operating principle

Every mold begins with the best available OEM part, restored and prepared before mold creation. This workflow preserves why a product was developed and protects the owner-only decision to launch a new mold.

## Primary questions

- **Original Parts:** Do we have a suitable OEM reference part, where is it, and is it ready?
- **Mold Project:** Is this development justified and owner-approved, and what did it cost/time take?
- **Molds:** Is the resulting mold active, maintained, and linked to a valid production capability?

## Original-part workflow

1. Record search candidates: requested vehicle/product, source, condition summary, price/availability, links/photos, and decision.
2. On purchase/receipt, register original-part identifier, acquisition details, storage location, condition, photos, and linked vehicle/product intent.
3. Move through simple states: `candidate`, `acquired`, `stored`, `preparing`, `ready_for_review`, `rejected`, `used_for_project`.
4. Record preparation events: restoration/preparation work, actor/time, notes, media, and readiness decision.

No employee can turn a candidate or prepared part into a mold project.

## Owner approval gate

The **Launch Mold Project** confirmation presents only decision-critical evidence:

- demand evidence and customer requests;
- vehicle/product/fitment target;
- original-part condition and media;
- expected mold/product outcome;
- initial estimate, participants, and known risks.

Owner must explicitly approve. The audit records owner, timestamp, linked evidence, decision note, and target outcome. Rejection/deferral keeps the original part and demand evidence intact.

## Mold project record

Track milestones rather than a complex project-management system:

- original-part preparation complete;
- mold creation started/completed;
- polishing;
- repair/maintenance;
- trial production and capability verification;
- product/catalog readiness.

Each milestone supports time entries, cost entries, participants, notes, and media. Mold repair history remains linked to the physical Mold lifecycle once it exists.

## Catalog release checklist

Before publishing a new developed product, show a concise all-or-blocked checklist:

- product/variant and standard/reinforced execution defined;
- verified vehicle fitment;
- active capable mold and production capability;
- warehouse price decision;
- shipping profile/cargo measurements;
- product media/text/SEO page;
- owner approval for sensitive catalog facts.

Content Editor can prepare text/media/SEO. Owner approves the product architecture, fitment, and final release where applicable.

## Data-model implication

The existing `mold` registry preserves physical mold master data. A future
`mold_lifecycle_event` aggregate may preserve maintenance/repair history, but
neither can truthfully store OEM search/purchase, original-part
storage/preparation, owner launch approval, project participants, time, costs,
polishing, or project media. A future extension must introduce a dedicated
original-part and mold-project aggregate with concrete MediaAsset bridges; do
not overload Mold notes or Product media.
