import { listCatalogBuilderOptions } from '@okrylyaet/db/catalog-management';
import { ProductCreationForm } from '../../../../components/catalog-builder';

import '../../../../server/environment';

export const dynamic = 'force-dynamic';

export default async function NewProductPage() {
  return <ProductCreationForm options={await listCatalogBuilderOptions()} />;
}
