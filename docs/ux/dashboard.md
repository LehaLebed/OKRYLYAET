# Today Dashboard

## Primary question

**What requires attention today?**

This is an operational triage screen, not an analytics dashboard. It must load with concise action blocks and no decorative charts.

## Roles and immediate content

| Audience | Immediate blocks |
|---|---|
| Owner | Finished-product inventory attention, orders in progress, production work required today, then exceptions. |
| Manager | New inquiries, quotes/orders awaiting response, reservations/shipping exceptions. |
| Production employee | My assigned tasks, tasks blocked by material/approval, QC returns. |
| Warehouse employee | Ready-to-ship orders, expiring reservations, receiving/packaging work, low packaging material. |
| Content editor | Drafts awaiting review, missing media/SEO, publication tasks. |

## Fixed priority blocks

1. **Finished inventory:** low/zero available items that affect open orders; show warehouse, stock form, and shortage.
2. **Orders in progress:** count by `needs response`, `reserved`, `production pending`, `ready to ship`.
3. **Daily production plan:** approved/queued work due today, in-progress work, and work waiting for approval.

Secondary attention blocks, shown only when non-empty: new inquiries, low materials, products missing verified shipping measurements, demand spikes, QC/rework, expiring delivery quotes/reservations.

## Actions and interaction rules

- Primary action on each card: **Open work list**.
- Secondary action: acknowledge/assign only when it has an accountable owner and audit trail.
- Filters: my work, warehouse, due today/overdue, priority.
- Warnings use plain language: “2 left fenders missing for confirmed orders”, not table/SQL terms.
- Empty state: “Nothing needs attention in this area today.” Do not replace it with charts.
- Mobile: one-column cards, counts and next action visible without horizontal scrolling; tap target at least 44 px.
- Click target: 1 click to filtered list, 2 clicks to record/action.

## Confirmation and audit

Dashboard actions that only navigate need no confirmation. Assignments, acknowledgements, and approvals record actor/time; stock, production, price, and mold decisions open their dedicated confirmation flow.
