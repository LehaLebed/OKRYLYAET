export type NavigationOptions = {
  scroll?: boolean;
  transitionTypes?: string[];
};

export type NavigationIntent =
  | { href: string; kind: 'push' | 'replace'; options?: NavigationOptions }
  | { kind: 'back' | 'forward' | 'refresh' }
  | { delta: number; kind: 'traverse-delta' }
  | { key: string; kind: 'traverse-key' };

export type PendingNavigation = {
  intent: NavigationIntent;
  ownerId: string;
};

type PerformNavigation = (intent: NavigationIntent) => void;
type Listener = () => void;

/**
 * Shared decision state for navigation blocking. Browser and Next.js adapters
 * stay outside this controller, so the guard does not patch either API.
 */
export function createNavigationGuardController() {
  const guards = new Map<string, boolean>();
  const listeners = new Set<Listener>();
  let pending: PendingNavigation | null = null;

  const emit = () => {
    for (const listener of listeners) listener();
  };

  const blockedOwner = () => {
    for (const [ownerId, blocked] of guards) {
      if (blocked) return ownerId;
    }
    return null;
  };

  const clearPendingFor = (ownerId: string) => {
    if (pending?.ownerId !== ownerId) return;
    pending = null;
    emit();
  };

  const intercept = (intent: NavigationIntent) => {
    const ownerId = blockedOwner();
    if (!ownerId) return false;
    if (!pending) {
      pending = { intent, ownerId };
      emit();
    }
    return true;
  };

  return {
    cancel(ownerId: string) {
      clearPendingFor(ownerId);
    },
    confirm(ownerId: string, perform: PerformNavigation) {
      if (!pending || pending.ownerId !== ownerId) return false;
      const { intent } = pending;
      pending = null;
      emit();
      perform(intent);
      return true;
    },
    getPending() {
      return pending;
    },
    hasBlocker() {
      return blockedOwner() !== null;
    },
    intercept,
    removeGuard(ownerId: string) {
      guards.delete(ownerId);
      clearPendingFor(ownerId);
    },
    request(intent: NavigationIntent, perform: PerformNavigation) {
      if (intercept(intent)) return false;
      perform(intent);
      return true;
    },
    setGuard(ownerId: string, blocked: boolean) {
      guards.set(ownerId, blocked);
      if (!blocked) clearPendingFor(ownerId);
    },
    subscribe(listener: Listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type NavigationGuardController = ReturnType<typeof createNavigationGuardController>;
