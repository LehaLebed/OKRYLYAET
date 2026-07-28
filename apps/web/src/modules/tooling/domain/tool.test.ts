import { describe, expect, it } from 'vitest';

import { calculateToolResource, nextServiceLabel } from './tool';

describe('tool resource', () => {
  it('is healthy while at least twenty percent remains', () => {
    expect(calculateToolResource(800, 1_000)).toMatchObject({
      remainingPercent: 20,
      tone: 'healthy',
      usedPercent: 80,
    });
  });

  it('warns below twenty percent remaining', () => {
    expect(calculateToolResource(810, 1_000)).toMatchObject({
      remainingPercent: 19,
      tone: 'warning',
    });
  });

  it('is critical after the resource is exhausted', () => {
    expect(calculateToolResource(1_020, 1_000)).toMatchObject({
      remainingPercent: -2,
      remainingShots: -20,
      tone: 'critical',
      usedPercent: 100,
    });
  });

  it('describes the next service without creating a service event', () => {
    expect(nextServiceLabel(620, 1_000)).toBe('через 380');
    expect(nextServiceLabel(1_020, 1_000)).toBe('Просрочено на 20');
    expect(nextServiceLabel(0, null)).toBe('Не задано');
  });
});
