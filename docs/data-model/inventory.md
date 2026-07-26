# Inventory

`inventory_movement` is immutable authority. `inventory_balance` is a transactionally maintained read projection per warehouse/stock item:

```text
available_quantity = on_hand_quantity - reserved_quantity
```

No command may change a final balance without a movement or reservation transition. Lock the balance row before posting a movement/reservation; constraints prevent on-hand, reserved, or available quantity from becoming negative. Reservations reduce availability but do not represent physical movement.

Production receipt source IDs are unique, preventing one produced unit from being received twice. Bundle assembly records component inputs and output stock; a completed assembly consumes loose components before it creates prepacked stock, preventing double counting.

A configured prepared unit may later be tracked as `prepared_variant` stock linked to one immutable `product_configuration`. Committing a base unit to preparation reserves it, consumes/converts it once, then either allocates the prepared unit or returns that exact prepared stock to availability. Base and prepared units must never be counted simultaneously.
