import { NextResponse } from 'next/server';

import { auth } from '../../../../../auth';
import { searchCatalog } from '@okrylyaet/db/catalog-management';

export async function GET(request: Request) {
  if (!await auth()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const query = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  if (query.length < 2) return NextResponse.json({ items: [] });
  return NextResponse.json({ items: await searchCatalog(query) });
}
