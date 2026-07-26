# Production Queue and Workshop Tasks

## Queue purpose

**Primary question:** What should be approved and manufactured next?

The queue is a planning view over approved production orders and shortages. It does not manufacture automatically and it does not replace stock availability.

## Queue order

Default priority is a transparent sortable score, not a hidden algorithm:

1. confirmed/reserved customer order with a promised date;
2. item needed to restore finished-stock target;
3. approved demand/owner decision;
4. manual owner priority adjustment.

Display the reasons separately: order number, shortage quantity, stock target, due date, active mold/capability, and 5–7-day baseline. The owner can reprioritize with a required reason; manager may propose/reorder only within delegated scope.

## Queue lanes

| Lane | Meaning | Action |
|---|---|---|
| Needs approval | Shortage/draft exists; no production starts | Owner approves, rejects, or requests clarification. |
| Ready to queue | Approved and capability/mold available | Assign priority and responsible person. |
| In progress | Forming or trimming underway | Production employee updates current stage. |
| Awaiting QC | Physical item awaits visual decision | Inspector approves/reworks/rejects. |
| Blocked | Mold, material, information, or priority issue | Record blocker and owner; never hide. |
| Completed | QC-approved and received into inventory | View-only history/receipt link. |

## Stage actions

| Stage | Required visible data | Allowed action | Required record |
|---|---|---|---|
| Start | Variant, execution/customization, target quantity, due date | Start task | actor/time. |
| Forming complete | Work instruction, notes | Complete forming | actor/time, optional issue/photo. |
| Trimming complete | Previous stage result | Complete trimming | actor/time, optional issue/photo. |
| QC | Item and order modification notes | Approve, rework, reject | inspector/time, result; reason/photo optional for approved and required for rework/reject. |
| Receive | QC-approved quantity, destination warehouse | Receive finished goods | immutable inventory receipt. |

## Mobile workshop needs

- Show only current task, instructions, customer-requested modifications, and next action.
- Large stage buttons; camera attachment from QC/rework; no drag-and-drop as the only prioritization control.
- Offline support is a later feature; MVP must visibly warn before leaving an unsaved update.

## Confirmations and audit

Production approval, cancellation after start, priority override, QC rework/rejection, and final completion require confirmation. Every transition logs actor/time, and a rework transition includes a reason and returns to a named stage.
