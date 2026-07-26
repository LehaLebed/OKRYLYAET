# Product configurator

The configurator is a public decision surface built on the server read model and the domain configuration engine. It must never calculate price, weight or lead time in a separate UI formula.

## Layout

On desktop, the configuration steps appear in the main column and the product/summary panel is sticky in the secondary column. On mobile, the product preview appears near the start and the full summary follows the choices. The sticky panel naturally ends with its containing layout rather than overlapping the footer.

## Information architecture

1. Product and vehicle context.
2. Execution.
3. Preparation for installation.
4. Molding when configured for the product.
5. Current summary: base price, selected choices, total, estimated weight, lead time and validity.

Execution, preparation and molding are UI groups only; assignments and choices remain the canonical product-configuration model. The customer view has no SKU or storage implementation language.

## Images and help

`ProductMediaFrame` can be replaced by an approved `MediaAsset` rendering path later. Until a product image is published, it provides a restrained neutral frame. Option help appears only when meaningful help content exists. The `/design-system/product-configurator` route enables low-priority development diagnostics; public product pages must not.

## Responsive behaviour

Choice controls become full width on phones. The summary is not hidden on mobile and no action relies on hover. Dialog help becomes a bottom sheet through the shared dialog layout below the mobile breakpoint.
