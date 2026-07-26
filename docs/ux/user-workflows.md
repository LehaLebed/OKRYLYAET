# User Workflows

## Operating principles

- A workflow begins from the work staff already has, not from a generic empty form.
- The system suggests, calculates, and preserves context; a person approves commercial, production, and mold decisions.
- The dashboard, queues, and task lists use attention states: `new`, `blocked`, `waiting`, `ready`, `overdue`, and `needs approval` are display concepts, not replacements for approved domain statuses.
- Any action that creates stock movement, reservation, production approval, price commitment, QC result, or mold approval records actor, time, before/after state, and reason where applicable.

## 1. Start of the workday

**Primary question:** What requires attention today?

1. Owner opens **Today**.
2. Scan three fixed blocks: finished inventory requiring action, in-progress orders, and production work needed today.
3. Triage new FarPost messages/inquiries; convert only meaningful conversations to an Inquiry/Lead.
4. Review production queue: delayed tasks, tasks waiting for approval, and ready work.
5. In workshop, compare visible material levels with the small materials list; record approximate levels or create purchase reminders.
6. Review orders ready to ship and scheduled pickups/transport-company handoff.

No action is required to leave the dashboard. Each card links directly to the next responsible screen. Target: 1 click from Today to the relevant work list, 2 clicks to an individual record.

## 2–8. Customer inquiry to availability, execution, delivery, and production suggestion

**Primary question:** Can we fulfill exactly what the customer needs, from where, and by when?

1. Create or open an Inquiry from FarPost/manual message; reuse existing customer/lead by phone/email when found.
2. Select vehicle through manufacturer → model → generation; show only fitment-relevant configuration fields (facelift/body style first; steering/engine/etc. only if needed).
3. Select ProductVariant or Bundle. The system shows verified fitment, warehouse availability, and 5–7 day manufacturing indication where a capability exists.
4. Select execution: standard or reinforced. Only show modification fields allowed for the selected variant/execution.
5. Capture requested holes, embedded mounting elements, and other notes as line-level production instructions—not as a change to the global product.
6. Select pickup, local delivery, or transport company. For carrier shipment, select/recommend fulfillment warehouse, destination city/terminal, then calculate an Energia estimate server-side.
7. For a fender bundle: present prepacked stock first; otherwise indicate assembly from individual left/right parts; if missing, show exact shortage and eligible production suggestion.
8. Save as lead, quote, or order. Creating a production order is never an automatic side effect; the owner/staff explicitly submits it for approval.

Progressive disclosure: no shipping fields for pickup; no reinforced fields for a standard variant; no configuration attributes that do not affect fitment. Target: common stocked inquiry to quote in 4–6 focused actions.

## 9–14. Production queue, task stages, and visual QC

**Primary question:** What should be made next, what is its current stage, and is it acceptable to release?

1. A manager/owner reviews shortage-backed production suggestions and explicitly creates a draft production order.
2. Owner or authorized approver approves and prioritizes it; priority shows customer deadline, reservation source, stock shortage, and planned-ready date.
3. Production employee opens **My Production Tasks**, starts assigned work, and records only the current stage: forming, trimming, or submitted for QC.
4. On forming completion, record actor/time and optional issue/note; task moves to trimming.
5. On trimming completion, record actor/time and optional issue/note; task moves to QC.
6. QC inspector records `checked/not checked`, result (`approved`, `rework required`, `rejected`), time, comment, and optional defect photo.
7. Rework returns to the relevant stage with a mandatory defect/rework reason. Rejected units do not enter finished inventory.

Production status is not inventory. Only approved QC and explicit production completion create a finished-goods receipt.

## 15–20. Package, receive, reserve, and ship

**Primary question:** What physical item is being packed, where is it, and what leaves today?

1. Warehouse employee receives approved completed items into the production warehouse; this posts the production receipt and creates available finished stock.
2. For an order, reserve the exact StockItem at the selected warehouse. A bundle reserves existing prepacked stock first, otherwise reserves eligible components for assembly.
3. Package the item/order: select proposed ShippingProfile, record actual cargo places, gross weight, dimensions, and whether measurements are estimated or verified.
4. Record planned and actual bubble-wrap usage; require a note if actual differs materially from plan.
5. For transport company shipment, confirm a current delivery estimate; rigid crate/additional transport packaging remains a carrier service, not company stock unless later modeled.
6. Final shipment confirmation displays order, reservation, warehouse, cargo places, and recipient snapshot. Confirming consumes reservation and posts shipment movements atomically.

## 21–22. Raw materials and purchase reminders

**Primary question:** What is low, and what should the owner buy before it blocks work?

1. Owner/production staff selects a material (vinyl ester resin, fiberglass mat, gelcoat, bubble wrap, etc.).
2. Enter approximate observed level, unit, and optional note; do not imply counted accuracy.
3. The system compares it with manually configured warning level and displays planned demand from approved production work when available.
4. Owner creates a purchase reminder with material, suggested quantity, priority, and due date; closing the reminder records who acted and outcome.

This is intentionally a light operational aid, not raw-material accounting or procurement.

## 23–24. Demand for future vehicles

**Primary question:** What do customers repeatedly ask us to develop?

1. During an inquiry, staff records every unsupported-vehicle request with original wording, requested product type, source, and contact/lead.
2. The system suggests potential normalized vehicle matches without changing the raw request.
3. Owner/manager reviews suggestions and accepts/rejects mappings.
4. **Demand / Future Models** shows accepted aggregate demand by vehicle/configuration/product type, with a drill-down to all raw submissions.

## 25–30. Original parts and mold development

**Primary question:** Is this a justified, owner-approved development project, and what knowledge does it create?

1. Record a search for the best available OEM part and candidate purchases; do not create a mold project yet.
2. Once acquired, register the original part, condition, storage location, photos, and intended vehicle/product context.
3. Start preparation: restoration, preparation notes, work/media, and readiness assessment.
4. Only Owner can approve/launch a new mold project after reviewing demand, original-part condition, expected product, cost, and participants.
5. Record mold-project time, cost entries, participants, media, polishing, repairs, and milestone notes.
6. When the mold is approved and capability is verified, create/activate the Mold and ProductionCapability.
7. Publish the resulting product only after the product, fitment, pricing, shipping profile, media, and SEO page are all ready. Content Editor prepares content; Owner approves publication when it affects product architecture/catalog truth.

## Workflow state map

```mermaid
flowchart LR
  Inquiry --> Lead
  Inquiry --> Quote
  Quote --> Order
  Order --> Reservation
  Reservation --> Shipment
  Reservation --> Shortage
  Shortage --> ProductionSuggestion
  ProductionSuggestion -->|human approval| ProductionOrder
  ProductionOrder --> Forming --> Trimming --> VisualQC
  VisualQC -->|approved| FinishedInventory
  VisualQC -->|rework| Forming
  FinishedInventory --> Reservation
  UnsupportedInquiry --> DemandRequest --> DemandReview
  DemandReview --> MoldProjectApproval
```

## Required workflow review

### 10 most common daily actions

| Action | Target clicks/taps | Notes |
|---|---:|---|
| Open today’s attention list | 1 | Default landing screen. |
| Open and answer a new inquiry | 2 | Today → inquiry; response-first detail. |
| Check stock by warehouse | 2 | Search/product → warehouse availability. |
| Create a delivery estimate | 3 | Inquiry item → destination → calculate. |
| Create/confirm an order from inquiry | 3–4 | Depends on customer/product already selected. |
| Reserve a stocked item | 2 | Order → reserve → confirm. |
| Start assigned production stage | 1 | My Tasks → Start. |
| Complete forming or trimming | 2 | Task → Complete → confirm. |
| Perform visual QC | 2–3 | Task → result → optional photo/comment. |
| Update material observation / create reminder | 2 | Materials → amount → save; reminder from warning. |

### Five highest-risk workflows for human error

1. **Fitment promise:** wrong generation/configuration or unverified fitment could sell an incompatible part. Mitigation: verified status, progressive relevant attributes, explicit override audit.
2. **Fender-bundle fulfillment:** consuming loose parts and packed bundle stock from the same physical units could oversell. Mitigation: stock-item allocation/reservation and auditable assembly.
3. **Custom modification:** holes/mounts recorded only in a chat/note can be missed in production. Mitigation: structured line instruction, visible on task/QC, acknowledgement before start.
4. **Shipment:** wrong warehouse/package measurements can produce incorrect delivery promise or consume wrong stock. Mitigation: reservation-bound shipment, actual cargo-place verification, profile-status warning.
5. **Mold launch:** an employee could spend money/work on an unapproved development path. Mitigation: owner-only approval gate with evidence summary and immutable audit.

### Five actions that always remain human-approved

1. Launch a new mold project — Owner only.
2. Approve a production order from a shortage/suggestion.
3. Approve price exception or commercially significant order cancellation.
4. Approve inventory correction/write-off and final shipment confirmation.
5. Approve/reject QC result for release to finished inventory (with delegated inspector role only if explicitly assigned).

### Data-model gaps discovered

These are real extensions required before the corresponding workflow is implemented; they are not schema changes in this sprint.

- Implement approved Sprint 4 extensions for inquiries/quotes/customizations, tasks/QC/rework, approximate materials, shipments, and authorization grants before these workflows are built.
- Production task/stage events, assignment, QC inspection, rework, and QC-media bridges.
- Approximate material observations, usage (planned/actual), warning thresholds, and purchase reminders; later raw-material inventory/purchasing.
- Shipment, shipment package, and verified measurement/packaging records distinct from ShippingProfile and DeliveryQuote.
- Original OEM part, search/acquisition, storage/preparation, mold project, participant/time/cost/polishing, and media bridges.
- Explicit staff-role assignment/permission records if Auth.js identity tables do not provide auditable domain authorization.

### Explicitly postponed beyond MVP

- Automated FarPost ingestion/replying; initial intake is manual.
- Automatic production-order creation or scheduling.
- Full raw-material accounting, purchasing, suppliers, batch traceability, and accounting integration.
- Complex laboratory QC, automated image inspection, and factory machine integration.
- Carrier booking/tracking/payment; first delivery scope is an estimate only.
- Offline-first workshop application, route optimization, advanced forecasting, and broad analytics.
