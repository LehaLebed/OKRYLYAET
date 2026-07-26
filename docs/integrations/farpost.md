# FarPost integration boundary

FarPost is modeled as the `farpost` adapter. The foundation supports validated CSV/XML export and represents future direct publish/update/deactivate/status actions as server-only mock methods.

Before live work, confirm the account’s current import/API documentation, category identifiers, required columns, image requirements, rate limits, update semantics, and external-ID behavior. Store any resulting token only through `channel_credential_reference`; never in a listing, export, browser response, or log.

The adapter receives only a normalized export record and channel configuration. FarPost field names, request shapes, and response parsing remain inside the adapter.
