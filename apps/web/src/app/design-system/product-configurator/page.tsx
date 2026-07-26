import { notFound } from 'next/navigation';
import { resolveProductConfiguratorForSku } from '@okrylyaet/db/product-configurator-read-model';

import '../../../server/environment';
import { ProductConfigurator, type ProductConfiguratorData } from '../../../components/product-configurator';

export const dynamic = 'force-dynamic';

export default async function ProductConfiguratorPage() {
  const configurator = await resolveProductConfiguratorForSku('LC100-FENDER-L', 'VVO-SALES');
  if (!configurator) notFound();
  const options: ProductConfiguratorData['options'] = configurator.options.map((option) => ({
    ...option,
    choices: option.choices.map(({ shortExplanation, detailedExplanation, ...choice }) => ({
      ...choice,
      shortExplanation: shortExplanation ?? undefined,
      detailedExplanation: detailedExplanation ?? undefined,
    })),
    inputType: option.inputType as ProductConfiguratorData['options'][number]['inputType'],
    chargeScope: option.chargeScope as ProductConfiguratorData['options'][number]['chargeScope'],
    rules: option.rules as ProductConfiguratorData['options'][number]['rules'],
  }));

  return <ProductConfigurator data={{
    productName: configurator.variant.productName,
    sku: configurator.variant.sku,
    side: configurator.variant.side as 'left' | 'right' | 'none',
    warehouseName: configurator.warehouse.name,
    basePriceMinor: configurator.basePriceMinor,
    estimatedGrossWeightGrams: configurator.estimatedGrossWeightGrams,
    leadTime: { minDays: configurator.variant.defaultLeadTimeMinDays, maxDays: configurator.variant.defaultLeadTimeMaxDays },
    options,
    groups: configurator.groups,
    showDevelopmentDiagnostics: true,
  }} />;
}
