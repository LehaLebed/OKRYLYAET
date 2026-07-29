import { notFound } from 'next/navigation';

import { ToolWorkspace, toolingRegistry } from '../../../../modules/tooling';
import {
  addToolMaintenanceAction,
  archiveToolAction,
  incrementToolShotsAction,
  restoreToolAction,
  updateToolAction,
} from '../actions';

function todayInVladivostok() {
  return new Intl.DateTimeFormat('en-CA', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Asia/Vladivostok',
    year: 'numeric',
  }).format(new Date());
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ toolId: string }>;
}) {
  const { toolId } = await params;
  const [record, products] = await Promise.all([
    toolingRegistry.resolve(toolId),
    toolingRegistry.listProducts(),
  ]);
  if (!record) notFound();

  return (
    <ToolWorkspace
      archiveAction={archiveToolAction.bind(null, toolId, crypto.randomUUID())}
      maintenanceAction={addToolMaintenanceAction.bind(null, toolId)}
      maintenanceIdempotencyKey={crypto.randomUUID()}
      products={products}
      record={record}
      restoreAction={restoreToolAction.bind(null, toolId)}
      shotAction={incrementToolShotsAction.bind(null, toolId)}
      shotIdempotencyKey={crypto.randomUUID()}
      today={todayInVladivostok()}
      updateAction={updateToolAction.bind(null, toolId)}
    />
  );
}
