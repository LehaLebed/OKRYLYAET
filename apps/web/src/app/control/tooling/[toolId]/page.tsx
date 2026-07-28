import { notFound } from 'next/navigation';

import { ToolWorkspace, toolingRegistry } from '../../../../modules/tooling';
import {
  archiveToolAction,
  restoreToolAction,
  updateToolAction,
} from '../actions';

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
      archiveAction={archiveToolAction.bind(null, toolId)}
      products={products}
      record={record}
      restoreAction={restoreToolAction.bind(null, toolId)}
      updateAction={updateToolAction.bind(null, toolId)}
    />
  );
}
