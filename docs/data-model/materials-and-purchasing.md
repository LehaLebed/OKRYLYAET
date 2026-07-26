# Approximate Materials and Purchasing

| Table | Columns and constraints | Lifecycle/audit |
|---|---|---|
| `material_stock` | `id PK`, material FK, warehouse N (production default), unit, `current_approx_quantity >=0`, low threshold N, desired level N, last_observed_at/by. Unique `(material, warehouse) NULLS NOT DISTINCT`; units must match Material. | Balance changes only through adjustment. |
| `material_adjustment` | `id PK`, material_stock FK, previous/new quantity `>=0`, reason NN, observed_at, actor, idempotency key unique per stock. | Append-only E; trigger checks previous equals locked current balance. |
| `material_purchase_reminder` | `id PK`, material FK, warehouse N, suggested quantity N `>0`, status (`open/ordered/purchased/cancelled`), priority, due_at N, notes, closed actor/time/reason. | Never delete after closure. |
| `material_usage_observation` | `id PK`, material FK, production task N, shipment package N, planned/actual kind, quantity `>=0`, unit, actor/time, notes. Check exactly one work context. | Approximate evidence only; does not deduct MaterialStock automatically. |

Seed units: resin/gelcoat `kg`; fiberglass `roll`; bubble wrap `linear_m`; other materials use configured Material unit. Fiberglass recipe quantities may be estimates but never cause exact stock deduction.
