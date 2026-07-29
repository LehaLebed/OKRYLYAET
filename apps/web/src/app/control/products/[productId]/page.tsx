import { notFound } from 'next/navigation';
import { resolveProductWorkspace } from '@okrylyaet/db/product-workspace';

import '../../../../server/environment';
import { ProductWorkspace } from '../../../../components/product-workspace';
import { toolingRegistry } from '../../../../modules/tooling';

export const dynamic = 'force-dynamic';

export default async function ProductWorkspacePage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  const [workspace, tooling] = await Promise.all([
    resolveProductWorkspace(productId),
    toolingRegistry.resolveProduct(productId),
  ]);
  if (!workspace) notFound();
  return (
    <ProductWorkspace
      activationKeys={Object.fromEntries(
        tooling.map((variant) => [variant.id, crypto.randomUUID()]),
      )}
      tooling={tooling}
      workspace={workspace}
    />
  );
}
