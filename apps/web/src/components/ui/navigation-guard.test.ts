import { beforeEach, describe, expect, it } from 'vitest';

import {
  createNavigationGuardController,
  type NavigationIntent,
} from './navigation-guard-state';

describe('form navigation guard integration', () => {
  const formId = 'form';
  let controller = createNavigationGuardController();
  let performed: NavigationIntent[] = [];
  const perform = (intent: NavigationIntent) => performed.push(intent);

  beforeEach(() => {
    controller = createNavigationGuardController();
    performed = [];
  });

  it('blocks an internal link while the form is dirty', () => {
    controller.setGuard(formId, true);
    const intent: NavigationIntent = { href: '/control', kind: 'push' };

    expect(controller.request(intent, perform)).toBe(false);
    expect(controller.getPending()).toEqual({ intent, ownerId: formId });
    expect(performed).toEqual([]);
  });

  it('cancels a pending leave without navigating', () => {
    controller.setGuard(formId, true);
    controller.request({ href: '/control', kind: 'push' }, perform);

    controller.cancel(formId);

    expect(controller.getPending()).toBeNull();
    expect(performed).toEqual([]);
  });

  it('confirms a pending leave and performs the saved navigation', () => {
    const intent: NavigationIntent = {
      href: '/control/vehicles',
      kind: 'replace',
    };
    controller.setGuard(formId, true);
    controller.request(intent, perform);

    expect(controller.confirm(formId, perform)).toBe(true);
    expect(controller.getPending()).toBeNull();
    expect(performed).toEqual([intent]);
  });

  it('guards browser back navigation', () => {
    const intent: NavigationIntent = { delta: -1, kind: 'traverse-delta' };
    controller.setGuard(formId, true);

    expect(controller.intercept(intent)).toBe(true);
    controller.confirm(formId, perform);

    expect(performed).toEqual([intent]);
  });

  it('guards browser forward navigation', () => {
    const intent: NavigationIntent = { delta: 1, kind: 'traverse-delta' };
    controller.setGuard(formId, true);

    expect(controller.intercept(intent)).toBe(true);
    controller.confirm(formId, perform);

    expect(performed).toEqual([intent]);
  });

  it('guards programmatic push and replace navigation', () => {
    controller.setGuard(formId, true);
    const push: NavigationIntent = { href: '/first', kind: 'push' };
    const replace: NavigationIntent = { href: '/second', kind: 'replace' };

    controller.request(push, perform);
    controller.cancel(formId);
    controller.request(replace, perform);
    controller.confirm(formId, perform);

    expect(performed).toEqual([replace]);
  });

  it('removes the guard after a successful submit marks the form clean', () => {
    controller.setGuard(formId, true);
    controller.request({ href: '/blocked', kind: 'push' }, perform);

    controller.setGuard(formId, false);
    const savedNavigation: NavigationIntent = { href: '/saved', kind: 'push' };

    expect(controller.getPending()).toBeNull();
    expect(controller.request(savedNavigation, perform)).toBe(true);
    expect(performed).toEqual([savedNavigation]);
  });

  it('allows navigation without a dialog when the form is clean', () => {
    controller.setGuard(formId, false);
    const intent: NavigationIntent = { href: '/control', kind: 'push' };

    expect(controller.request(intent, perform)).toBe(true);
    expect(controller.getPending()).toBeNull();
    expect(performed).toEqual([intent]);
  });
});
