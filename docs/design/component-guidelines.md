# Component guidelines

Use shared UI exports before creating local components. Local composition is appropriate when it expresses a domain-specific workflow; it should not recreate a button, input, badge, card, dialog or product-media frame.

## Selection controls

- Use segmented controls or choice cards for exclusive alternatives.
- Use a switch or checkbox only for an independent addition.
- A selected choice must have a visible border and light-blue surface in addition to its checked state.
- Show an option price only when it changes the total; zero-cost selections are quiet “included” facts.

## Help and imagery

Show the information action only when meaningful customer help exists. A help dialog may contain approved image/video, concise explanation, result, and guidance about when to choose it. Customer pages must never display object keys, database terminology, content-filling notices or internal diagnostics.

## Summaries

Price, selected options, estimated weight, lead time and validity belong in one coherent summary. The total is the strongest number. Use `PriceDisplay`, `DefinitionList` or `SummaryPanel` rather than custom equivalents.

## Public product cards

Vehicle cards are commercial entry points, not internal records. They show an image/media frame, customer title, brief useful description, availability, starting price and one direct route. They never display SKU, identifiers or data-source diagnostics.
