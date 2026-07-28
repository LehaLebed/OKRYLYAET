import { listCustomers } from '@okrylyaet/db/customer-workspace';
import { customerListQuery } from '@okrylyaet/validation/customer-workspace';

import { CustomersList } from '../../../components/customer-workspace';
import '../../../server/environment';

export const dynamic = 'force-dynamic';

export default async function CustomersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = customerListQuery.parse(await searchParams);
  return <CustomersList customers={await listCustomers(query)} query={query.query} />;
}
