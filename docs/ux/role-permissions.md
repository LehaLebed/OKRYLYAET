# Role Permissions

## Permission model

Roles are additive: one staff member may hold several roles. Permissions are expressed as domain actions, not navigation access alone. A person without a permission must not be able to invoke the equivalent server action through another route/API.

| Capability | Owner | Manager | Production employee | Warehouse employee | Content editor |
|---|---:|---:|---:|---:|---:|
| View Today dashboard | Full | Relevant cards | Assigned work only | Warehouse cards | Content cards |
| Create/process inquiries, leads, quotes | Full | Full | View linked task context | View order fulfillment context | No |
| Confirm orders / approve price exception | Full | Confirm within approved pricing | No | No | No |
| Calculate delivery quote | Full | Full | No | View selected quote | No |
| Reserve/release stock | Full | Full | No | Full | No |
| Post stock receipt/shipment/adjustment | Full | View | No | Full, adjustment needs reason | No |
| Create production suggestion/draft | Full | Full | View assigned | No | No |
| Approve/prioritize/start production order | Full | Prioritize/start only if delegated; no mold approval | Start assigned task only | No | No |
| Update forming/trimming/material use | Full | View | Assigned tasks | No | No |
| Record visual QC / rework | Full | View | Submit for QC | Record if delegated as inspector | No |
| Maintain shipping profiles / verify package measurements | Full | View | View task values | Full | No |
| Update approximate material levels / reminders | Full | View/create reminder | Update observed level | Update packaging-material level | No |
| Create demand request / review normalization | Full | Create/review | Create from task context | Create from shipment context | View |
| Create original-part record / preparation log | Full | Create/propose | Update assigned preparation | Store/location update | Media only |
| **Approve and launch new mold project** | **Only role** | No | No | No | No |
| Mold lifecycle, cost, repair history | Full | View | Record assigned work only | No | No |
| Product architecture, variants, fitment, pricing | Full | View basic catalog | View task fields | View packing fields | Text/media only |
| Publish product / SEO/article content | Approve sensitive publication | No | No | No | Prepare/publish editorial content only |

## Human-approval gates

- Owner only: launch new mold project; activate a mold/project-derived capability; approve product architecture changes; approve sensitive catalog publication.
- Owner or explicitly delegated approver: production order approval, cancellation after work starts, price exception, inventory correction/write-off, and final product release.
- Warehouse employee may verify measurements and ship only against an active reservation; they may not alter product/mold architecture.

## Scope rules

- Production employees see assigned tasks and only the minimal order/customization notes required to make the part.
- Warehouse employees see warehouse-local inventory, reservations, packages, and shipment details—not demand analytics or mold costs.
- Content editors never see customer contacts beyond what is strictly required for editorial moderation (normally none).
- Manager sees commercial workflows but not raw material costs, mold approval controls, or global catalog architecture changes unless separately granted.

Every role change, approval, stock action, production-stage transition, QC decision, and publication action requires actor/time audit. Owner actions should additionally display a concise confirmation summary of impact.

`qc_inspector` is an explicit additive permission, delegable by Owner to Senior Master; it is not implied by Production Employee or Warehouse Employee. UserRoleAssignment and UserPermissionAssignment retain grant/revoke actor, time, and reason. Mold-project launch remains Owner-only regardless of any other permission.
