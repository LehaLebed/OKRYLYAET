import { describe, expect, it } from 'vitest';

import { productionBoardQuery } from './production.js';

describe('production board query', () => {
  it('accepts only supported priority filters', () => {
    expect(productionBoardQuery.parse({ query: 'LC100', priority: 'high' })).toMatchObject({ query: 'LC100', priority: 'high' });
    expect(() => productionBoardQuery.parse({ priority: 'instant' })).toThrow();
  });
});
