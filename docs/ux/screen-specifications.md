# Screen Specifications

## Common specification rules

All screens show record status, responsible role/person where relevant, and last update. Technical table names never appear. “Primary action” is one clear action, not a row of equivalent buttons. Standard audit: actor, time, source, before/after for meaningful changes; attachment/media actions record uploader and context.

| Screen | Primary question / roles | Immediate information and primary action | Filters, warnings, empty state | Confirmation, audit, mobile, click target |
|---|---|---|---|---|
| Today | What needs attention? All, scoped | Priority blocks; **Open work list** | My work, warehouse, due; blockers/overdue; “Nothing needs attention.” | Assignment/acknowledgement audited; phone one-column; 1 click list/2 record. |
| Inquiries | Who needs an answer? Owner, Manager | Source, customer, vehicle/product, last message; **Process inquiry** | New/assigned/waiting, source, owner; duplicate-customer suggestion; “No new inquiries.” | Conversion and notes audited; phone reply-first; 2 clicks to answer. |
| Inquiry detail | What exactly was asked and what can be promised? Owner, Manager | Conversation summary, fitment, execution, availability; **Create quote/order** | Warehouse, vehicle, item; unverified fitment/shipping warning; guided empty fields | Customer merge, price exception, production request confirm; audit all promises; mobile progressive sections; 3–5 actions. |
| Orders | Which promises are at risk? Owner, Manager, Warehouse view | Status, due date, warehouse, allocation; **Open next action** | Status, warehouse, date, owner; missing reservation/quote warning; “No open orders.” | Status/cancel audit; mobile compact list; 2 clicks to detail. |
| Order detail | How will this order be fulfilled? Owner, Manager, Warehouse | Items, snapshots, allocations, shipping; **Reserve / prepare shipment** | Allocation state, warehouse; shortage/rework/expired quote warnings | Confirm price/reservation/cancel; immutable snapshots; mobile summary + next action; 2–3 clicks. |
| Production Queue | What should be approved and made next? Owner, Manager view | Priority, due date, shortage source, stage; **Approve/prioritize** | Status, due, mold, variant; no capability/material/QC-return warnings; “Queue is clear.” | Approval and reprioritization audited; phone drag alternative is explicit priority buttons; 2 clicks. |
| My Production Tasks | What do I work on now? Production, Owner | Current stage, instructions, due date; **Start/complete stage** | Mine, stage, due; missing custom note/QC rework warning; “No assigned tasks.” | Stage completion audit; phone-first large action; 1–2 clicks. |
| QC detail | Is this part acceptable to release? Owner/delegated inspector | Item, order notes, visual checklist; **Approve / send to rework** | Pending/failed, inspector; missing photo/comment warning for failure; “No parts await QC.” | Rework/reject require reason; result/media audited; mobile camera upload; 2 clicks. |
| Finished Inventory | What can ship now? Owner, Warehouse, Manager view | Available/reserved/on-hand by warehouse and stock form; **Reserve or receive** | Warehouse, SKU, availability; negative/low/locked warning; “No matching stock.” | Corrections confirm + reason; ledger audit; mobile scan/search; 2 clicks. |
| Packaging Profiles | How does this ship? Owner, Warehouse | Active profile, cargo places, verified status; **Verify/revise profile** | Warehouse, bundle/variant, form, status; missing/estimated dimensions warning; “No profile.” | Activate/revise confirm, version audit; mobile measurement entry; 2–3 clicks. |
| Shipments | What leaves today? Warehouse, Owner, Manager view | Ready orders, reservation, destination, packages; **Complete shipment** | Warehouse, carrier, ready/blocked; expired reservation/quote warning; “No shipments ready.” | Shipment confirmation consumes stock; immutable audit; phone package check; 2 clicks. |
| Raw Materials | What is low? Owner, Production, Warehouse scoped | Approximate level, warning threshold, planned demand; **Update observed level** | Material type, low, location; approximate-data badge; “No warnings.” | Update/reminder audit; phone numeric entry; 1–2 clicks. |
| Products | What is sold and how is it configured? Owner, Content scoped | Product/variant status, fitment, shipping readiness; **Open variant** | Type, status, vehicle; unverified fitment/missing profile warning; “No products.” | Architecture changes require owner; audit; mobile read-first; 2 clicks. |
| Vehicles | What vehicles are supported? Owner, Manager/Content view | Hierarchy and verified fitments; **Open vehicle** | Manufacturer/model/status; demand/unverified warning; “No matching vehicle.” | Fitment activation owner audit; mobile search; 2 clicks. |
| Demand / Future Models | What should we develop next? Owner, Manager | Accepted demand, raw request count, context; **Review mappings** | Vehicle/product/status/source; unmatched warning; “No reviewed demand.” | Acceptance/rejection audited, raw text immutable; mobile review; 2 clicks. |
| Original Parts | What OEM reference is available/prepared? Owner, delegated staff | Condition, location, readiness, media; **Record preparation** | Vehicle, status, location; missing photo/condition warning; “No recorded part.” | Condition/location audit; mobile photo-first; 2 clicks. |
| Molds / Tooling | What molds are registered and what is their declared resource state? Owner, Production view | Identity, linked product, lifecycle status and resource; **Open registry record** | Search, status, product; below-20%/exhausted warning; “No molds.” | Archive/restore instead of delete; mobile read/edit; event history remains a placeholder until later sprints. |
| Media / Content | What can be published? Content Editor, Owner | Draft status, media/SEO completeness; **Edit content** | Subject/status/missing fields; published URL warning; “No content work.” | Publication owner confirmation when product truth changes; editorial audit; mobile limited. |
| Settings | What controlled operating rules apply? Owner | Roles, warehouses, carrier origins, policies; **Edit setting** | Section/status; invalid mapping warning; contextual empty state | Always confirm and audit; desktop preferred; 2–3 clicks. |

## Form discipline

- Start from selected product/order/vehicle context whenever possible.
- Show standard vs reinforced and custom modification fields only after the relevant execution is selected.
- Use inline “add another cargo place,” “add note,” and “attach photo” actions; never force empty optional sections.
- Disable primary actions with a plain-language reason and link to the missing prerequisite.
