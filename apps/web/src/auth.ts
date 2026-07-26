import './server/environment';

import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';

import { developmentAuthEmail, isDevelopmentAuthEnabled } from './server/development-auth';

export const { handlers, auth, signIn } = NextAuth({
  providers: [
    Credentials({
      name: 'Development access',
      credentials: { email: { type: 'email' } },
      authorize(credentials) {
        const email = developmentAuthEmail();

        if (!isDevelopmentAuthEnabled() || credentials?.email !== email) {
          return null;
        }

        return { id: 'dev-owner', email, name: 'Development Owner' };
      },
    }),
  ],
  pages: { signIn: '/signin' },
});
