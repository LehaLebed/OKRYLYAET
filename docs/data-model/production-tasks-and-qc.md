# Production Tasks and Quality Control

## Configurable stages

`production_stage_definition`: `id`, `code unique`, name, sequence, `is_terminal`, `is_active`. Seed default: queued; release_and_gelcoat; lamination; demold_and_mold_cleaning; trimming; quality_control; rework; packaging; completed_to_warehouse; completed_to_shipment. Future configuration changes add versions/definitions; events retain code snapshots.

| Table | Columns and constraints | Lifecycle/audit |
|---|---|---|
| `production_task` | `id PK`, `production_order_id NN`, output ProductVariant/StockItem, quantity `>0`, assignee N, current_stage_definition_id, status, direct_order_item_allocation N, idempotency key. Unique `(production_order_id, task_sequence)`. | Created only after order approval; one produced unit/lot cannot map to multiple allocations. |
| `production_task_stage` | `id PK`, task FK, stage-definition FK, sequence, status, started/completed timestamps. Unique `(task, sequence)`. | Current stage is projection; events are authority. |
| `production_stage_event` | `id PK`, task/stage FK, event type (`started/completed/blocked/reopened`), actor, occurred_at, notes, idempotency key. Unique `(task,idempotency_key)`. | Append-only E. |
| `quality_inspection` | `id PK`, task FK, inspection_number, inspector_subject, inspected_at, result (`approved/rework_required/rejected`), comment, reinspection_of N. Unique `(task,inspection_number)`. | Append-only; inspector needs Owner or QC_INSPECTOR. |
| `quality_inspection_media` | inspection/media composite PK, role (`defect/reference`), caption. | Join audit; media immutable. |
| `rework_task` | `id PK`, failed inspection FK unique, production task FK, return_stage FK, status, reason NN, assigned subject N, completed_at. | Created only from rework-required inspection; completion opens a new QC stage/inspection. |

Passed QC is prerequisite for packaging. Rejected parts cannot package/receive. A completed task reaches exactly one terminal disposition: warehouse receipt or direct allocated shipment; enforce with unique completed disposition and inventory movement source reference.
