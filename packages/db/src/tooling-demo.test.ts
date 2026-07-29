import { describe, expect, it } from 'vitest';

import { toolingActiveDemoCount, toolingDemoCount } from './seed/tooling';

describe('tooling development seed', () => {
  it('contains exactly three registry records', () => {
    expect(toolingDemoCount).toBe(3);
  });

  it('links two eligible demo versions as active physical products', () => {
    expect(toolingActiveDemoCount).toBe(2);
  });
});
