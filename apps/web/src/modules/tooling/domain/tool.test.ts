import { describe, expect, it } from 'vitest';

import {
  calculateToolHealth,
  calculateToolResource,
  nextServiceLabel,
  toolActivationAvailability,
  toolUseAvailability,
} from './tool';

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

  it.each([
    {
      currentShots: 100,
      expected: 'normal',
      maxShots: 1_000,
      nextServiceAtShots: 500,
      serviceInterval: 500,
    },
    {
      currentShots: 400,
      expected: 'service_soon',
      maxShots: 1_000,
      nextServiceAtShots: 500,
      serviceInterval: 500,
    },
    {
      currentShots: 500,
      expected: 'service_due',
      maxShots: 1_000,
      nextServiceAtShots: 500,
      serviceInterval: 500,
    },
    {
      currentShots: 1_000,
      expected: 'resource_exhausted',
      maxShots: 1_000,
      nextServiceAtShots: 1_500,
      serviceInterval: 500,
    },
  ])('derives $expected lifecycle health', ({ expected, ...input }) => {
    expect(calculateToolHealth(input)).toBe(expected);
  });

  it('marks due service and repair as unavailable without production integration', () => {
    expect(toolUseAvailability({ health: 'service_due', status: 'production' }).available).toBe(false);
    expect(toolUseAvailability({ health: 'normal', status: 'repair' }).available).toBe(false);
    expect(toolUseAvailability({ health: 'normal', status: 'archived' }).available).toBe(false);
    expect(toolUseAvailability({ health: 'normal', status: 'production' }).available).toBe(true);
  });

  it('blocks activation only for archived tools and tools in repair', () => {
    expect(toolActivationAvailability('archived').available).toBe(false);
    expect(toolActivationAvailability('repair').available).toBe(false);
    expect(toolActivationAvailability('maintenance').available).toBe(true);
    expect(toolActivationAvailability('production').available).toBe(true);
  });
});
