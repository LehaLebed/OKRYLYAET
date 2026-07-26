# Materials and Purchase Reminders

## Scope

This is a deliberately light first-release workflow for approximate material awareness. It does not claim to be purchasing, supplier management, batch traceability, or raw-material inventory accounting.

## Primary question

**What is running low, what may block approved work, and what should be bought?**

## Material board

Show a short prioritized list, not a dense stock ledger:

- vinyl ester resin;
- fiberglass mat;
- gelcoat;
- bubble wrap;
- other active manufacturing consumables.

Each row shows last observed approximate quantity, unit, warning level, observation time/actor, linked purchase reminder, and planned demand indicator where an approved task has a recipe. Use a visible “approximate” badge until formal stock accounting is approved.

## Workflows

### Check/update observed level

1. Open Raw Materials from Today or workshop.
2. Select material and enter approximate observed amount/unit; optionally attach note/photo.
3. System displays warning level and current production-plan demand as context, not calculated truth.
4. Save. The observation retains actor/time; prior observations remain in history.

Target: 2 taps after choosing the material; phone numeric entry is mandatory.

### Create/close purchase reminder

1. From a low-material warning, choose **Create purchase reminder**.
2. Confirm material, suggested quantity, due date, priority, and note.
3. Owner sees reminders on Today; a reminder may be assigned but cost approval remains owner-controlled.
4. Close as purchased, not needed, or deferred with actor/time/reason. Do not delete it.

## Bubble wrap

At packaging, show planned bubble-wrap consumption from packaging/profile guidance when available. Warehouse employee records actual meters used. A material-usage record must link to shipment/package or packaging operation, distinguish planned from actual, and flag meaningful difference for review. Bubble wrap is company packaging material; rigid crate/transport packaging is an external carrier service unless business later elects to stock it.

## Warnings and empty states

- Low: “Bubble wrap estimate is below warning level; 3 shipments are ready.”
- Stale: “Observed level has not been updated for 14 days.”
- Missing: “No approximate level has been recorded yet.”
- Empty: “No material warnings today.”

## Permissions and audit

Production/warehouse staff may record observations and actual use. Owner may set warning level, approve/close purchase reminders, and view all history. Each observation, usage value, reminder decision, and override needs actor/time/a reason for corrections.

## Data-model implication

The current Material master/recipe design intentionally excludes levels, reminders, and consumption. This workflow requires an approved later extension: `material_level_observation`, `material_usage`, and `material_purchase_reminder` (and eventually supplier/purchase/order tables). Until then, the screen cannot be implemented truthfully.
