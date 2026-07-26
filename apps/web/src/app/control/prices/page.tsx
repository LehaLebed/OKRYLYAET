import { listPricesForBuilder } from '@okrylyaet/db/catalog-management';
import { PriceEditor } from '../../../components/catalog-builder';
import '../../../server/environment';

export const dynamic = 'force-dynamic';
export default async function PricesPage() { return <PriceEditor prices={await listPricesForBuilder()} />; }
