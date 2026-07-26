import { canonicalVehiclePath } from '@okrylyaet/db/vehicle-taxonomy';
import { describe, expect, it } from 'vitest';

import { resolveVehiclePage } from './read-model';

describe('vehicle page route boundary', () => {
  it('builds canonical vehicle identity from exactly three taxonomy segments', () => {
    expect(canonicalVehiclePath('toyota', 'land-cruiser', '100')).toBe('/toyota/land-cruiser/100');
  });

  it('rejects a filter as a nested public route before a database lookup', async () => {
    await expect(resolveVehiclePage('toyota', 'land-cruiser', '100/facelift')).resolves.toBeNull();
  });
});
