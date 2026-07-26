import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { resolvePublicProductPage } from '@okrylyaet/db/public-product-read-model';

import { ProductDetailPage } from '../../../../../components/product-detail';

export const dynamic = 'force-dynamic';
type RouteParams = Promise<{ manufacturer: string; model: string; body: string; productSlug: string }>;

export async function generateMetadata({ params }: { params: RouteParams }): Promise<Metadata> {
  const route = await params;
  const product = await resolvePublicProductPage(route.manufacturer, route.model, route.body, route.productSlug);
  if (!product) return {};
  const canonical = `/${route.manufacturer}/${route.model}/${route.body}/${route.productSlug}`;
  return { title: `${product.title} для ${product.vehicle.manufacturer} ${product.vehicle.model} ${product.vehicle.body} | ОКРЫЛЯЕТ`, description: product.description, alternates: { canonical } };
}

export default async function Page({ params }: { params: RouteParams }) {
  const route = await params;
  const product = await resolvePublicProductPage(route.manufacturer, route.model, route.body, route.productSlug);
  if (!product) notFound();
  return <ProductDetailPage product={product} />;
}
