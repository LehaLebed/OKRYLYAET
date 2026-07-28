import { redirect } from 'next/navigation';

import { auth, signIn } from '../../auth';
import { Form } from '../../components/ui';
import {
  developmentAuthEmail,
  isDevelopmentAuthEnabled,
  safeControlCallbackUrl,
} from '../../server/development-auth';

async function developmentSignIn(formData: FormData) {
  'use server';

  if (!isDevelopmentAuthEnabled()) {
    redirect('/signin?error=development-unavailable');
  }

  await signIn('credentials', {
    email: developmentAuthEmail(),
    redirectTo: safeControlCallbackUrl(formData.get('callbackUrl')),
  });
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const callbackUrl = safeControlCallbackUrl((await searchParams).callbackUrl);

  if (await auth()) {
    redirect(callbackUrl);
  }

  const developmentEnabled = isDevelopmentAuthEnabled();

  return (
    <main className="hero">
      <p className="eyebrow">ОКРЫЛЯЕТ · ВНУТРЕННЯЯ СИСТЕМА</p>
      <h1>Вход для сотрудников</h1>
      {developmentEnabled ? (
        <Form action={developmentSignIn} className="card auth-card" warnOnDiscard={false}>
          <input name="callbackUrl" type="hidden" value={callbackUrl} />
          <p>Локальный development-доступ настроен для {developmentAuthEmail()}.</p>
          <button className="ui-button" type="submit">Продолжить как development user</button>
        </Form>
      ) : (
        <section className="card auth-card">
          <p>Вход через development provider недоступен в этом окружении.</p>
        </section>
      )}
    </main>
  );
}
