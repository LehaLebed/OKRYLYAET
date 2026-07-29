# Product Workspace

`/control/products/{productId}` is the internal home for a product family. It assembles canonical product, variant, price, stock, media, configuration and production-preparation facts without copying them into a workspace-specific record.

The sections are Overview, Content, Media, Configuration, Pricing, Production and Publishing. Content fields are saved to the canonical product record through a validated server action. Media roles are explicit associations intended for the future object-storage upload adapter and public automatic media selection.

The workspace does not show SKU or technical codes as customer content. It may show production names, variants and mold facts because it is an authenticated internal surface.

The dedicated **Матрицы** section reads the public Tooling compatibility
contract. It groups mold versions by physical ProductVariant, shows the active
version and performs an audited replacement. This display and command do not
create production work or change inventory.
