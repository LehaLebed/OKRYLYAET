import { z } from 'zod';

const callbackUrl = z.string().max(2_048);

export function isDevelopmentAuthEnabled(environment: NodeJS.ProcessEnv = process.env) {
  return environment.NODE_ENV !== 'production'
    && environment.DEV_AUTH_ENABLED === 'true'
    && Boolean(developmentAuthEmail(environment));
}

export function developmentAuthEmail(environment: NodeJS.ProcessEnv = process.env) {
  return environment.DEV_AUTH_EMAIL?.trim();
}

/** Only a local control-panel path may be used after development sign-in. */
export function safeControlCallbackUrl(value: unknown) {
  const parsed = callbackUrl.safeParse(value);

  if (!parsed.success || !parsed.data.startsWith('/') || parsed.data.startsWith('//')) {
    return '/control';
  }

  const url = new URL(parsed.data, 'http://okrylyaet.local');
  const isControlPath = url.pathname === '/control' || url.pathname.startsWith('/control/');

  return isControlPath ? `${url.pathname}${url.search}${url.hash}` : '/control';
}

export function signInPath(callback: unknown = '/control') {
  return `/signin?callbackUrl=${encodeURIComponent(safeControlCallbackUrl(callback))}`;
}
