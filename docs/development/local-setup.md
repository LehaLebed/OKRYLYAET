# Local setup

Copy `.env.example` to `.env.local`, run `pnpm install`, `pnpm db:start`, `pnpm db:migrate`, then `pnpm dev`. Open http://localhost:3000. Development sign-in uses `DEV_AUTH_EMAIL` only when `DEV_AUTH_ENABLED=true`.
