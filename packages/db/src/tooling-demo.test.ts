import { describe, expect, it } from 'vitest';

import { toolingDemoCount } from './seed/tooling';

describe('tooling development seed', () => {
  it('contains exactly three registry records', () => {
    expect(toolingDemoCount).toBe(3);
  });
});
