'use server';

import { executeProductionCommand } from '@okrylyaet/db/production-commands';
import { revalidatePath } from 'next/cache';
import { auth } from '../../../auth';

export async function runBoardProductionCommand(formData: FormData) {
  const jobId = String(formData.get('jobId') ?? '');
  const transitionId = String(formData.get('transitionId') ?? '');
  if (!jobId || !transitionId) throw new Error('Команда производства не определена.');
  const session = await auth();
  await executeProductionCommand({ jobId, transitionId, actorSubject: session?.user?.email, source: 'BOARD' });
  revalidatePath('/control/production');
  revalidatePath(`/control/production/jobs/${jobId}`);
}
