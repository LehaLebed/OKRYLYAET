import { describe, expect, it } from 'vitest';

import { optionHelpMediaInput, productConfigurationInput, productOptionInput } from './product-configuration.js';

describe('product configuration validation', () => {
  it('requires stable option codes and accessible help media', () => {
    expect(productOptionInput.safeParse({ code: 'THICKNESS', publicName: 'Толщина', internalProductionName: 'Толщина', inputType: 'single_choice' }).success).toBe(true);
    expect(optionHelpMediaInput.safeParse({ mediaAssetId: '00000000-0000-4000-8000-000000000000', presentationType: 'static_image', altText: 'Фото усиленного крыла' }).success).toBe(true);
  });
  it('requires exactly one configuration target', () => {
    expect(productConfigurationInput.safeParse({ selections: [] }).success).toBe(false);
    expect(productConfigurationInput.safeParse({ productVariantId: '00000000-0000-4000-8000-000000000000', bundleId: '00000000-0000-4000-8000-000000000001', selections: [] }).success).toBe(false);
  });
});
