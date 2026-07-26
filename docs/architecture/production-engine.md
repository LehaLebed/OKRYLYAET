# Production engine

The manufacturing model is `Customer Order → Order Item → Production Group →
Production Jobs`. A Production Job is one physical manufactured product.

A commercial pair creates one Production Group with two independent jobs: the
left physical variant and the right physical variant. The group preserves their
commercial relationship and future packaging/shipment context; it never turns
two physical jobs into one lifecycle.

Each Production Job freezes its own configuration snapshot and owns its stage,
operation history, QC state, warehouse state, completion date, attachments, and
future assignment. Product definitions, option wording, prices, and operation
mappings can change later without changing that record.

After approved QC, a job at Warehouse/Completed may be explicitly received.
That transaction creates one linked physical-inventory passport and copies the
frozen configuration. A job never becomes stock merely because a screen says it
is ready.

Production stages are data, not React branches. The initial canonical sequence
is New → Scheduled → Forming → Demolding → Trimming → Preparation → Embedded
Inserts → Quality Control → Packaging → Warehouse → Completed. Configuration
operations are inserted from the approved operation mapping: reinforcement
affects forming; openings happen after trimming; embedded inserts follow their
required openings; and irreversible completion locks incompatible changes.
