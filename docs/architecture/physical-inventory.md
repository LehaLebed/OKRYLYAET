# Physical inventory

## Decision

Physical stock is represented by `physical_inventory_item`: one passport for one tangible manufactured object. It complements the existing aggregate inventory ledger and never replaces a product, physical variant, warehouse price, or Production Job.

## Reason

Two visually similar fenders can have different irreversible preparation. An aggregate count cannot tell an operator what can actually be sold, adapted, reserved, or found on a rack.

## Consequences

- A Production Job can create at most one physical item through a transactional receipt command.
- The item copies the immutable job configuration snapshot, source job/group, QC outcome and completed physical state.
- `physical_inventory_movement` is an append-only journal for one object. Existing aggregate `inventory_movement` remains a separate ledger for aggregate stock concepts.
- A physical reservation is attached to one physical item. It is not a direct balance edit.
- `warehouse_storage_location` is intentionally a simple location reference, not route optimisation.

## Future notes

Media, labels and scanner hardware attach to this object without changing its identity. Shipment, allocation and accounting are deliberately outside Sprint 24.
