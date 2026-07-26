import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { resolveVehicleProductPreviews } from '@okrylyaet/db/catalog-read-model';

import { VehiclePage } from '../../../../components/vehicle';
import { resolveVehiclePage } from '../../../../modules/vehicles/application/read-model';

export const dynamic = 'force-dynamic';

type RouteParams = Promise<{ manufacturer: string; model: string; body: string }>;

export async function generateMetadata({ params }: { params: RouteParams }): Promise<Metadata> {
  const route = await params;
  const vehicle = await resolveVehiclePage(route.manufacturer, route.model, route.body);

  if (!vehicle) {
    return {};
  }

  return {
    title: `${vehicle.model.name} ${vehicle.body.code} — кузовные детали | ОКРЫЛЯЕТ`,
    description: `Кузовные детали для ${vehicle.manufacturer.name} ${vehicle.model.name} ${vehicle.body.code}.`,
    alternates: { canonical: vehicle.canonicalPath },
  };
}

export default async function Page({ params }: { params: RouteParams }) {
  const route = await params;
  const vehicle = await resolveVehiclePage(route.manufacturer, route.model, route.body);

  if (!vehicle) {
    notFound();
  }

  const relevantFilters = Object.fromEntries(
    vehicle.relevantFilters.map((filter) => [filter.definition, filter.values]),
  );
  const products = await resolveVehicleProductPreviews(route.manufacturer, route.model, route.body);

  return (
    <VehiclePage
      vehicle={{
        manufacturer: vehicle.manufacturer.name,
        manufacturerSlug: vehicle.manufacturer.slug,
        model: vehicle.model.name,
        modelSlug: vehicle.model.slug,
        body: vehicle.body.code,
        bodySlug: vehicle.body.slug,
        years: vehicle.body.years,
        intro: 'Платформа, которую владельцы сохраняют надолго. Здесь собраны направления, по которым мы работаем с кузовными деталями.',
        related: ['Land Cruiser 105', 'Lexus LX470'],
        categories: ['Левое крыло', 'Правое крыло', 'Комплект крыльев', 'Обвесы и накладки'],
        products: products.map((product) => ({ name: product.title, note: product.note, href: `${vehicle.canonicalPath}/${product.publicSlug}`, availability: product.availability, priceMinor: product.priceMinor })),
        relevantFilters,
      }}
    />
  );
}
