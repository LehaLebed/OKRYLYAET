# Warehouse pricing

`warehouse_price` belongs to one warehouse and one `sellable_item` (variant or bundle), never directly to a product. Monetary values are stored in kopeks (`amount_minor`) with `RUB` only in the initial foundation. Rows are effective-dated and archived rather than rewritten for historical audit.

Development seed only configures Land Cruiser 100 standard fender examples in Vladivostok: left 14,000 RUB, right 14,000 RUB, pair 27,000 RUB. They are not global price rules or final commercial prices.

Configuration price is the effective base warehouse price plus itemized selected-choice adjustments. Choice effects are fixed RUB additions in this foundation; no percentage preparation pricing is used. Product-specific choice overrides take precedence over reusable choice effects. Presets do not create prices.
