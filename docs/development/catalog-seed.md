# Development catalog seed

`pnpm db:seed` first seeds vehicle taxonomy, then safely upserts one controlled
Toyota Land Cruiser 100 catalog foundation for local lifecycle review:

- front-fender category and one front-fender product;
- left and right physical fender SKUs only;
- one commercial pair bundle;
- reusable LC100 preparation options, a BASIC preset, option-help media placeholders, and left/right mold links;
- Vladivostok production/sales and Yuzhno-Sakhalinsk sales warehouses;
- Vladivostok standard development prices: 14,000 RUB left, 14,000 RUB right, 27,000 RUB pair;
- sample loose standard stock, placeholder media key, and estimated packaging profiles.

Running it again does not duplicate canonical taxonomy, SKUs, bundles, balances, active price/profile records, or option definitions. It does not represent final photography, claims, option amounts, or commercial prices.
# LC100 controlled development catalog

The seed provides three public commercial routes for review:

- `front-left-fender` — 14 000 ₽ base price;
- `front-right-fender` — 14 000 ₽ base price;
- `front-fender-pair` — 27 000 ₽ base bundle price.

The option adjustments are temporary development/demo pricing stored in canonical warehouse-price and option-assignment records. They are not approved final public pricing. The complete applicable left-fender demonstration calculates to 22 500 ₽.
