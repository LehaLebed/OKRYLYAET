# Local setup on macOS

## Prerequisites

- Node.js 22 LTS (`node --version` should report `v22.x`). With nvm, run `nvm install 22 && nvm use` from the repository root; `.nvmrc` records the required major version.
- Corepack, included with Node 22: `corepack enable && corepack prepare pnpm@11.9.0 --activate`.
- Either Docker Desktop or a local PostgreSQL 16 instance.

The project uses the standard npm registry (`https://registry.npmjs.org/`) and does not require a custom registry or proxy.

## Docker Desktop option

1. Start Docker Desktop and wait until it reports that the engine is running.
2. From the repository root:

   ```bash
   cp .env.example .env.local
   pnpm install
   pnpm db:start
   pnpm db:migrate
   pnpm db:seed
   pnpm test
   pnpm build
   pnpm dev
   ```

3. Open `/`, `/design-system`, `/toyota/land-cruiser/100`, and `/control` at `http://localhost:3000`.

## Local PostgreSQL option

Install PostgreSQL 16 with a trusted local package manager, start its service, then create the local development database and role. The default `.env.local` expects database `okrylyaet`, user `okrylyaet`, password `okrylyaet`, host `localhost`, and port `5432`. You may instead use a different local role/database by changing only `DATABASE_URL` in `.env.local`.

After PostgreSQL accepts local connections, run:

```bash
pnpm db:migrate
pnpm db:seed
pnpm test
pnpm build
pnpm dev
```

Do not run `pnpm db:start` for this option.

## Development authentication

`DEV_AUTH_ENABLED=true` and `DEV_AUTH_EMAIL=owner@okrylyaet.local` are development-only defaults. Open `/control`; unauthenticated users are sent to `/signin`, where the configured development user can continue with one button and returns to `/control`. The callback accepts only `/control` paths, and this credentials provider is unavailable in production.

## Troubleshooting

### `ENOTFOUND registry.npmjs.org`

Check `pnpm config get registry`; it should be `https://registry.npmjs.org/`. Check `pnpm config get proxy` and `pnpm config get https-proxy`; both should be `undefined` unless your network intentionally uses a proxy. Check DNS/network access, then retry `pnpm install`. Do not delete global npm configuration or change system proxy settings just for this repository.

### Docker is unavailable

Install and start Docker Desktop, or use the local PostgreSQL option above. Confirm availability with `docker version` before running `pnpm db:start`.

### PostgreSQL connection failure

Confirm that PostgreSQL is running and that `DATABASE_URL` points to the active host, port, database, user, and password. For Docker, use `docker compose -f infrastructure/docker/docker-compose.yml ps` and wait for the health check to be healthy.

### Migration failure

Run `pnpm db:migrate` again after correcting the connection. Migrations are tracked by Drizzle and are not rerun after completion. Review `packages/db/drizzle/0000_technical_foundation.sql` and `packages/db/drizzle/0001_vehicle_taxonomy.sql` before manually changing a database.

### Port 5432 or 3000 is occupied

For PostgreSQL, stop the conflicting service or change the host-side Compose port and `DATABASE_URL` together. For the web app, run `pnpm --filter @okrylyaet/web dev -- --port 3001`.
