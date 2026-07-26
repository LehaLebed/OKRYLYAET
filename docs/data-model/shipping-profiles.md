# Shipping profiles

Shipping dimensions belong to a versioned `shipping_profile` for a variant or bundle, optionally overridden per warehouse. A profile has one or more `shipping_package` cargo places with gross weight, dimensions, a database-calculated volume, packaging form, crate/oversize/stackability flags, and optional bubble-wrap estimate.

Profile status is `estimated`, `verified`, `inactive`, or `archived`. Product dimensions are not treated as a substitute for packaged shipping dimensions.
