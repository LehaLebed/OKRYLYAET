import { z } from 'zod';
export const envSchema = z.object({ DATABASE_URL: z.string().url(), AUTH_SECRET: z.string().min(16), AUTH_TRUST_HOST: z.enum(['true','false']).default('false'), DEV_AUTH_ENABLED: z.enum(['true','false']).default('false'), DEV_AUTH_EMAIL: z.string().email().optional(), LOG_LEVEL: z.enum(['debug','info','warn','error']).default('info') });
export function parseEnv(input: Record<string, string | undefined>) { return envSchema.parse(input); }
