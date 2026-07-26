# Japancar integration boundary

Japancar is modeled as the `japancar` adapter. The foundation supports normalized CSV/XML generation and leaves future synchronization server-only and unimplemented.

Before live work, confirm the account’s price-list schema, synchronization protocol, category vocabulary, external identifier behavior, image constraints, update/deactivation semantics, and credential mechanism. Channel-specific payload structures must remain in the adapter.
