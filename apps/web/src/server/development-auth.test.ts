import { describe, expect, it } from 'vitest';

import {
  developmentAuthEmail,
  isDevelopmentAuthEnabled,
  safeControlCallbackUrl,
  signInPath,
} from './development-auth';

describe('development authentication boundary', () => {
  it('only enables the credentials provider outside production with an explicit configured user', () => {
    const developmentEnvironment: NodeJS.ProcessEnv = {
      NODE_ENV: 'development',
      DEV_AUTH_ENABLED: 'true',
      DEV_AUTH_EMAIL: 'owner@okrylyaet.local',
    };

    expect(developmentAuthEmail(developmentEnvironment)).toBe('owner@okrylyaet.local');
    expect(isDevelopmentAuthEnabled(developmentEnvironment)).toBe(true);

    expect(isDevelopmentAuthEnabled({ ...developmentEnvironment, NODE_ENV: 'production' })).toBe(false);
  });

  it('only accepts local control-panel callback paths and never emits a sign-in loop', () => {
    expect(safeControlCallbackUrl('/control/products?view=all')).toBe('/control/products?view=all');
    expect(safeControlCallbackUrl('/signin')).toBe('/control');
    expect(safeControlCallbackUrl('/api/auth/signin')).toBe('/control');
    expect(safeControlCallbackUrl('https://attacker.example/control')).toBe('/control');
    expect(signInPath('/signin')).toBe('/signin?callbackUrl=%2Fcontrol');
  });
});
