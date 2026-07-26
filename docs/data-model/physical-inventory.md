# Physical inventory item

`physical_inventory_item` is the digital passport of one real manufactured product.

| Fact | Meaning |
| --- | --- |
| `inventory_number` | Human operator identifier such as `OKR-000001`; UUID remains internal. |
| `product_variant_id` | The real left/right physical variant. |
| `production_job_id` | Unique source job when the object is received from production. |
| `manufactured_configuration_snapshot` | Frozen execution and preparation that physically exist. |
| `preparation_state` | `unprepared`, `partially_prepared`, or `prepared_configured`. |
| `inventory_status` | Availability/lifecycle state of this one object. |
| warehouse/location | Exact place where staff should find it. |
| `qr_payload` | Safe internal passport route, with no credential or database secret. |

Receipt is allowed only from a job at Warehouse/Completed with approved QC. The transaction creates the item, its immutable receipt movement and the production-job link, then blocks another receipt for the same job.

Matching is server-authoritative: `EXACT_MATCH` means the exact state exists, `ADAPTABLE_MATCH` means an unprepared/partially prepared compatible item can receive missing work, and `INCOMPATIBLE` protects against an already conflicting irreversible state.
