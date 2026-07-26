# Production operations

`production_operation` is the reusable operation library. Product base routes use `product_production_operation`; a selected preparation adds data-driven operations through `product_option_choice_operation`.

Configuration Studio edits this existing choice-to-operation mapping. Production never infers an operation from customer text or product category.

The default fender order is release/gelcoat, forming, demold/cleaning, trimming, configuration work, QC, packaging, completion. Mold-imprinted boundaries and hole locations mean there is no manual marking operation.

Completed irreversible cutting and embedded-mount operations block incompatible changes. Reinforcement maps to forming; openings map after trimming; mirror-mount installation depends on cutting its opening.
