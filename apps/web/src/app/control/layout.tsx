import { redirect } from 'next/navigation';

import { auth } from '../../auth';
import { ControlShell } from '../../components/control-shell';
import { signInPath } from '../../server/development-auth';

export default async function ControlLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (!session) {
    redirect(signInPath('/control'));
  }

  return <ControlShell userEmail={session.user?.email} userName={session.user?.name}>{children}</ControlShell>;
}
