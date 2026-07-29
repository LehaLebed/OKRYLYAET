import { describe, expect, it } from 'vitest';

import { productionDemoCount } from './seed/production';

describe('Production demo fixture', () => {
  it('keeps the foundation dataset intentionally small', () => {
    expect(productionDemoCount).toBe(3);
  });
});
