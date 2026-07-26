import { config } from 'dotenv';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

import { closeDatabase, database } from './client';

const currentDirectory = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(currentDirectory, '../../../.env.local') });

try {
  await migrate(database(), { migrationsFolder: resolve(currentDirectory, '../drizzle') });
  console.log('Database migrations completed.');
} finally {
  await closeDatabase();
}
