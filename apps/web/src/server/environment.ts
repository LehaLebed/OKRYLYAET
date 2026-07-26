import { config } from 'dotenv';

/**
 * Local development keeps .env.local at the monorepo root. Next may start
 * the web package from either the workspace root or apps/web, so load
 * both documented locations without overwriting deployment-provided values.
 * Production receives its environment from the deployment and never reads a
 * repository file at runtime.
 */
if (process.env.NODE_ENV !== 'production') {
  config({ path: '.env.local' });
  config({ path: '../../.env.local' });
}
