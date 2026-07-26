import { describe, expect, it } from 'vitest'; import { parseEnv } from './env.js';
describe('environment validation', () => it('rejects short secret', () => expect(() => parseEnv({ DATABASE_URL:'postgres://a:b@localhost/x', AUTH_SECRET:'short' })).toThrow()));
