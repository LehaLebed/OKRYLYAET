import { listPublicationProducts } from '@okrylyaet/db/catalog-management';
import { PublicationControl } from '../../../components/catalog-builder';
import '../../../server/environment';

export const dynamic = 'force-dynamic';
export default async function PublicationsPage() { return <PublicationControl products={await listPublicationProducts()} />; }
