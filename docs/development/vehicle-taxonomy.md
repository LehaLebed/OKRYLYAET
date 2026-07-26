# Vehicle taxonomy

## Public identity

Public identity has exactly three levels: manufacturer, model, body/chassis code. The canonical route is `/{manufacturer}/{model}/{body}`; for example, `/toyota/land-cruiser/100`. `80`, `100`, `105`, `200`, `95`, and `Y60` are body/chassis codes, not models.

Facelift, body style/width, steering side, market, trim, engine, drivetrain, doors, and wheelbase are optional fitment attributes. They can be shown only when relevant to available products and never create nested routes, canonical URLs, or indexable filter pages.

## Executable foundation

The additive migrations run in this order:

1. `0000_technical_foundation` preserves/creates only `app_user`, `audit_event`, and `system_setting`.
2. `0001_vehicle_taxonomy` creates `manufacturer`, `vehicle_model`, `vehicle_body`, `fitment_attribute_definition`, `fitment_attribute_value`, and `vehicle_body_attribute`, with restrictive foreign keys and scoped route-slug uniqueness.

`pgcrypto` is enabled in the technical foundation solely to support PostgreSQL-generated UUIDs (`gen_random_uuid`) in the taxonomy migration. No table is dropped or altered by these migrations.

The development seed is idempotent. It upserts Toyota Land Cruiser (80, 100, 105, 200), Toyota Land Cruiser Prado (95), Nissan Safari (Y60), Lexus LX (470), plus the relevant Land Cruiser 100 facelift filter values. It does not merge Toyota Land Cruiser 100/105 or Lexus LX470 identities.

The normal server-side vehicle read model resolves the three slugs from PostgreSQL and excludes inactive or archived manufacturer, model, and body records. An unknown, inactive, or archived canonical record produces a 404. The legacy prototype route `/toyota/land-cruiser-100` permanently redirects to `/toyota/land-cruiser/100`.

## Internal vehicle enrichment

Migration `0008_vehicle_details_and_compatibility` adds optional internal detail to the existing `vehicle_body` record only. It never adds a public hierarchy level or changes product fitment references.

- `vehicle_body_detail` carries display name, series label, platform, drive/door facts and SEO fields;
- `vehicle_body_alias` carries platform, chassis and market-name aliases such as `J100`, `UZJ100` and `HDJ100`;
- `vehicle_body_restyle_phase` records optional production phases;
- `vehicle_body_compatibility` stores one bidirectional relation between two canonical bodies;
- `vehicle_oem_reference` stores source OEM information;
- `vehicle_body_media.media_role` classifies gallery assets without moving media binary data into PostgreSQL.

Canonical URLs and the public taxonomy remain `/{manufacturer}/{model}/{body}`. A chassis alias, restyle or trim must not generate a nested public route unless separately approved.

## Recovery

Before any later migration depends on taxonomy records, recovery may remove only the taxonomy tables in reverse dependency order: `vehicle_body_attribute`, `fitment_attribute_value`, `fitment_attribute_definition`, `vehicle_body`, `vehicle_model`, `manufacturer`. Do not remove `app_user`, `audit_event`, `system_setting`, or the Drizzle migration tracking table.
