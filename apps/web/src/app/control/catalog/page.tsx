import { listCatalogIntelligence } from '@okrylyaet/db/catalog-intelligence';
import { CatalogIntelligence } from '../../../components/catalog-intelligence';
import '../../../server/environment';
export const dynamic = 'force-dynamic';
export default async function CatalogControlPage() { return <CatalogIntelligence rows={await listCatalogIntelligence()} />; }
