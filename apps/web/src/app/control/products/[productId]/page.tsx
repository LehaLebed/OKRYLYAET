import { notFound } from 'next/navigation';
import { resolveProductWorkspace } from '@okrylyaet/db/product-workspace';

import '../../../../server/environment';
import { ProductWorkspace } from '../../../../components/product-workspace';

export const dynamic = 'force-dynamic';

export default async function ProductWorkspacePage({ params }: { params: Promise<{ productId: string }> }) {
  const workspace = await resolveProductWorkspace((await params).productId);
  if (!workspace) notFound();
  return <ProductWorkspace workspace={workspace} />;
}
