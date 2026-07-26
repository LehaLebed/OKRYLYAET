import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import * as schema from './schema';

let pool: Pool | undefined;

export function databaseUrl(): string {
  const value = process.env.DATABASE_URL;

  if (!value) {
    throw new Error('DATABASE_URL is required to access PostgreSQL. Copy .env.example to .env.local first.');
  }

  return value;
}

export function database() {
  pool ??= new Pool({ connectionString: databaseUrl() });
  return drizzle(pool, { schema });
}

export async function closeDatabase(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}
