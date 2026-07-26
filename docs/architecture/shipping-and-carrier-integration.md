# Shipping Profiles and Carrier Integration Boundary

## Decision

Delivery calculation is a shipping-domain capability, not catalogue logic and not an Energia-specific feature. The catalogue/order layer supplies an internal normalized request; a carrier adapter maps it to the carrier's API and maps its response back to a normalized quote.

Energia is the first adapter. Its official partner page states that its API can calculate freight cost on a client's site and links its API V4 documentation. [Energia partner/API page](https://nrg-tk.ru/partneram/)

## Why shipping profiles are separate

Product dimensions are insufficient for freight calculation. The same sellable item can have different real cargo places by fulfillment form and warehouse:

- an individual left or right fender;
- loose components assembled as a fender bundle;
- a physically prepacked bundle;
- a warehouse-specific packaging method;
- a multi-place body kit.

`shipping_profile` resolves the correct versioned packaging configuration. `shipping_package` records each cargo place. ProductVariant/Bundle remain business/catalogue definitions; their shipping form never overwrites product data.

## Logical flow

```mermaid
flowchart LR
  Page["Product page / order draft"] --> Delivery["Shipping module\nDeliveryCalculator"]
  Delivery --> Availability["Availability & fulfillment plan"]
  Delivery --> Profile["ShippingProfile resolver"]
  Availability --> Origin["Fulfillment warehouse\nWarehouseCarrierOrigin"]
  Profile --> Packages["ShippingPackage cargo places"]
  Origin --> Adapter["Carrier adapter boundary"]
  Packages --> Adapter
  Adapter --> Energia["Energia API\nserver-side only"]
  Energia --> Adapter
  Adapter --> Quote["Normalized DeliveryQuote"]
  Quote --> Page
```

1. The customer selects a ProductVariant or Bundle.
2. The system selects/recommends a fulfillment warehouse from actual availability.
3. The customer selects a destination city or terminal.
4. The shipping module resolves the matching effective ShippingProfile: warehouse override first, then global; its fulfillment form must match the available fulfillment plan.
5. It resolves the WarehouseCarrierOrigin for that warehouse and carrier.
6. The carrier adapter converts normalized package data to Energia’s request and calls the API from the server.
7. The adapter returns an internal normalized quote. The page displays an estimate only.

If no matching profile, origin mapping, route, or carrier response exists, return a normalized unavailable result; do not invent a price.

## Carrier-neutral application contract

```text
DeliveryCalculator
  calculateQuote(input: NormalizedDeliveryRequest): NormalizedDeliveryQuote
  listDestinations(query: DestinationQuery): Destination[]
  validateRoute(origin: CarrierOrigin, destination: Destination): RouteValidation
```

`NormalizedDeliveryRequest` includes fulfillment warehouse, carrier origin, selected sellable item, fulfillment form, normalized metric cargo places, city/terminal destination, and requested carrier/service. `NormalizedDeliveryQuote` includes availability, estimated amount/currency, transit range, quote expiry, service, carrier reference, and safe diagnostic code.

The Energia adapter alone owns Energia endpoint paths, credentials, request/response JSON, external city/terminal identifiers, retry behavior, and error translation. No Energia field or secret is exposed to the browser, stored in Product/Order tables, or imported by catalogue modules.

## Quote retention

Store DeliveryQuotes to diagnose calculations and to attach the selected estimate to a future order, with these limits:

- quote validity is carrier-provided or a conservative application expiry;
- unlinked quotes retain redacted normalized request/response data for 30 days, then are purged or anonymized;
- a quote selected for an order retains its normalized snapshot with that order;
- never store API tokens, full customer addresses, names, phone numbers, or unredacted headers/bodies in quote diagnostics.

An estimated quote is not a booking, a binding shipping price, or a replacement for carrier confirmation at fulfillment.

## Module boundary

The shipping module may query public contracts from pricing, inventory, warehouses, catalogue, and orders. Those modules may request a normalized delivery quote, but may not import an Energia adapter or access carrier tables directly. This preserves a future second-carrier integration without rewriting catalogue or order behavior.
