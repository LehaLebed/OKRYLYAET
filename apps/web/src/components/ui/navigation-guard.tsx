'use client';

import type { ReactNode } from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';

import {
  createNavigationGuardController,
  type NavigationIntent,
  type NavigationOptions,
} from './navigation-guard-state';

const historyPointKey = '__okrylyaetNavigationPoint';

type NavigationDestination = {
  key: string;
  url: string;
};

type BrowserNavigateEvent = Event & {
  destination: NavigationDestination;
  hashChange: boolean;
  navigationType: 'push' | 'reload' | 'replace' | 'traverse';
};

type BrowserNavigation = EventTarget & {
  traverseTo: (key: string) => void;
};

type GuardContextValue = {
  cancel: (ownerId: string) => void;
  confirm: (ownerId: string) => void;
  pendingOwnerId: string | null;
  removeGuard: (ownerId: string) => void;
  request: (intent: NavigationIntent) => boolean;
  setGuard: (ownerId: string, blocked: boolean) => void;
};

const NavigationGuardContext = createContext<GuardContextValue | null>(null);

function browserNavigation() {
  return (window as Window & { navigation?: BrowserNavigation }).navigation;
}

function historyPoint(state: unknown) {
  if (!state || typeof state !== 'object') return undefined;
  const point = (state as Record<string, unknown>)[historyPointKey];
  return typeof point === 'number' ? point : undefined;
}

function setCurrentHistoryPoint(point: number) {
  const state =
    window.history.state && typeof window.history.state === 'object'
      ? window.history.state
      : {};
  window.history.replaceState({ ...state, [historyPointKey]: point }, '');
}

function internalUrl(href: string) {
  const url = new URL(href, window.location.href);
  return url.origin === window.location.origin ? url : null;
}

function sameDocumentHash(url: URL) {
  return (
    url.pathname === window.location.pathname &&
    url.search === window.location.search &&
    url.hash !== window.location.hash
  );
}

function performWithoutGuard(navigate: () => void) {
  navigate();
  return true;
}

function navigationIntentFromEvent(event: BrowserNavigateEvent): NavigationIntent | null {
  if (event.navigationType === 'reload' || event.hashChange) return null;
  const url = internalUrl(event.destination.url);
  if (!url) return null;
  if (event.navigationType === 'traverse') {
    return { key: event.destination.key, kind: 'traverse-key' };
  }
  return {
    href: url.href,
    kind: event.navigationType === 'replace' ? 'replace' : 'push',
  };
}

export function NavigationGuardProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [controller] = useState(() => createNavigationGuardController());
  const [pendingOwnerId, setPendingOwnerId] = useState<string | null>(null);
  const currentPointRef = useRef(0);
  const restoreTraversalRef = useRef(false);
  const bypassTraversalRef = useRef(false);
  const bypassNavigateRef = useRef<NavigationIntent | null>(null);
  const scheduledFramesRef = useRef(new Set<number>());
  const scheduledTimeoutsRef = useRef(new Set<number>());

  useEffect(
    () =>
      controller.subscribe(() => {
        setPendingOwnerId(controller.getPending()?.ownerId ?? null);
      }),
    [controller],
  );

  const scheduleHistoryPoint = useCallback((intent: NavigationIntent) => {
    if (intent.kind !== 'push' && intent.kind !== 'replace') return;
    if (browserNavigation()) return;

    const destination = new URL(intent.href, window.location.href).href;
    const nextPoint =
      intent.kind === 'replace' ? currentPointRef.current : currentPointRef.current + 1;
    let attempts = 0;

    const scheduleMark = () => {
      const frame = window.requestAnimationFrame(() => {
        scheduledFramesRef.current.delete(frame);
        mark();
      });
      scheduledFramesRef.current.add(frame);
    };

    const mark = () => {
      if (window.location.href === destination) {
        setCurrentHistoryPoint(nextPoint);
        currentPointRef.current = nextPoint;
        return;
      }
      if (attempts >= 120) return;
      attempts += 1;
      scheduleMark();
    };

    scheduleMark();
  }, []);

  const allowNextNavigation = useCallback((intent: NavigationIntent) => {
    if (!browserNavigation() || intent.kind === 'refresh' || intent.kind === 'traverse-delta') {
      return;
    }
    bypassNavigateRef.current = intent;
    const timeout = window.setTimeout(() => {
      scheduledTimeoutsRef.current.delete(timeout);
      if (bypassNavigateRef.current === intent) bypassNavigateRef.current = null;
    }, 1500);
    scheduledTimeoutsRef.current.add(timeout);
  }, []);

  const perform = useCallback(
    (intent: NavigationIntent) => {
      scheduleHistoryPoint(intent);
      allowNextNavigation(intent);

      switch (intent.kind) {
        case 'push':
          router.push(intent.href, intent.options);
          break;
        case 'replace':
          router.replace(intent.href, intent.options);
          break;
        case 'back':
          if (!browserNavigation()) bypassTraversalRef.current = true;
          router.back();
          break;
        case 'forward':
          if (!browserNavigation()) bypassTraversalRef.current = true;
          router.forward();
          break;
        case 'refresh':
          router.refresh();
          break;
        case 'traverse-key':
          browserNavigation()?.traverseTo(intent.key);
          break;
        case 'traverse-delta':
          bypassTraversalRef.current = true;
          window.history.go(intent.delta);
          break;
      }
    },
    [allowNextNavigation, router, scheduleHistoryPoint],
  );

  const request = useCallback(
    (intent: NavigationIntent) => controller.request(intent, perform),
    [controller, perform],
  );

  const confirm = useCallback(
    (ownerId: string) => {
      controller.confirm(ownerId, perform);
    },
    [controller, perform],
  );

  useEffect(() => {
    const point = historyPoint(window.history.state) ?? 0;
    setCurrentHistoryPoint(point);
    currentPointRef.current = point;

    const navigation = browserNavigation();

    const handleClick = (event: MouseEvent) => {
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>('a[href]')
          : null;
      if (
        !link ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        link.hasAttribute('download') ||
        (link.target && link.target !== '_self')
      ) {
        return;
      }

      const url = internalUrl(link.href);
      if (!url || sameDocumentHash(url)) return;
      const intent: NavigationIntent = { href: url.href, kind: 'push' };

      if (controller.intercept(intent)) {
        event.preventDefault();
        return;
      }

      scheduleHistoryPoint(intent);
    };

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!controller.hasBlocker()) return;
      event.preventDefault();
      event.returnValue = '';
    };

    const handleNavigate = (event: Event) => {
      const navigateEvent = event as BrowserNavigateEvent;
      const intent = navigationIntentFromEvent(navigateEvent);
      if (!intent) return;

      const bypass = bypassNavigateRef.current;
      const bypassMatches =
        bypass &&
        ((intent.kind === 'traverse-key' &&
          ((bypass.kind === 'traverse-key' && intent.key === bypass.key) ||
            bypass.kind === 'back' ||
            bypass.kind === 'forward')) ||
          (intent.kind === 'push' &&
            bypass.kind === 'push' &&
            new URL(intent.href).href === new URL(bypass.href, window.location.href).href) ||
          (intent.kind === 'replace' &&
            bypass.kind === 'replace' &&
            new URL(intent.href).href === new URL(bypass.href, window.location.href).href));
      if (bypassMatches) {
        bypassNavigateRef.current = null;
        return;
      }

      if (event.cancelable && controller.intercept(intent)) event.preventDefault();
    };

    const handlePopState = (event: PopStateEvent) => {
      if (restoreTraversalRef.current) {
        restoreTraversalRef.current = false;
        event.stopImmediatePropagation();
        return;
      }

      const rawDestinationPoint = historyPoint(event.state);
      const destinationPoint =
        rawDestinationPoint === currentPointRef.current
          ? undefined
          : rawDestinationPoint;
      const delta =
        destinationPoint === undefined ? -1 : destinationPoint - currentPointRef.current;

      if (bypassTraversalRef.current) {
        bypassTraversalRef.current = false;
        currentPointRef.current =
          destinationPoint ?? currentPointRef.current + delta;
        if (destinationPoint === undefined) setCurrentHistoryPoint(currentPointRef.current);
        return;
      }

      const intent: NavigationIntent = { delta, kind: 'traverse-delta' };
      if (!controller.intercept(intent)) {
        currentPointRef.current =
          destinationPoint ?? currentPointRef.current + delta;
        if (destinationPoint === undefined) setCurrentHistoryPoint(currentPointRef.current);
        return;
      }

      event.stopImmediatePropagation();
      restoreTraversalRef.current = true;
      window.history.go(-delta);
    };

    document.addEventListener('click', handleClick, true);
    window.addEventListener('beforeunload', handleBeforeUnload);
    if (navigation) navigation.addEventListener('navigate', handleNavigate);
    else window.addEventListener('popstate', handlePopState, true);

    const scheduledFrames = scheduledFramesRef.current;
    const scheduledTimeouts = scheduledTimeoutsRef.current;
    return () => {
      document.removeEventListener('click', handleClick, true);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (navigation) navigation.removeEventListener('navigate', handleNavigate);
      else window.removeEventListener('popstate', handlePopState, true);
      for (const frame of scheduledFrames) {
        window.cancelAnimationFrame(frame);
      }
      scheduledFrames.clear();
      for (const timeout of scheduledTimeouts) {
        window.clearTimeout(timeout);
      }
      scheduledTimeouts.clear();
    };
  }, [controller, scheduleHistoryPoint]);

  const value = useMemo<GuardContextValue>(
    () => ({
      cancel: controller.cancel,
      confirm,
      pendingOwnerId,
      removeGuard: controller.removeGuard,
      request,
      setGuard: controller.setGuard,
    }),
    [confirm, controller, pendingOwnerId, request],
  );

  return (
    <NavigationGuardContext.Provider value={value}>
      {children}
    </NavigationGuardContext.Provider>
  );
}

function useNavigationGuardContext() {
  const context = useContext(NavigationGuardContext);
  return context;
}

export function useFormNavigationGuard(blocked: boolean) {
  const ownerId = useId();
  const guard = useNavigationGuardContext();
  const cancel = guard?.cancel;
  const confirm = guard?.confirm;
  const pendingOwnerId = guard?.pendingOwnerId;
  const removeGuard = guard?.removeGuard;
  const setGuard = guard?.setGuard;

  useEffect(() => {
    setGuard?.(ownerId, blocked);
  }, [blocked, ownerId, setGuard]);

  useEffect(
    () => () => {
      removeGuard?.(ownerId);
    },
    [ownerId, removeGuard],
  );

  return useMemo(
    () => ({
      cancel: () => cancel?.(ownerId),
      confirm: () => confirm?.(ownerId),
      open: Boolean(blocked && pendingOwnerId === ownerId),
    }),
    [blocked, cancel, confirm, ownerId, pendingOwnerId],
  );
}

export function useGuardedRouter() {
  const router = useRouter();
  const guard = useNavigationGuardContext();

  return useMemo(
    () => ({
      back: () =>
        guard?.request({ kind: 'back' }) ?? performWithoutGuard(() => router.back()),
      experimental_gesturePush: router.experimental_gesturePush
        ? (href: string, options?: NavigationOptions) =>
            guard?.request({ href, kind: 'push', options }) ??
            performWithoutGuard(() => router.experimental_gesturePush?.(href, options))
        : undefined,
      forward: () =>
        guard?.request({ kind: 'forward' }) ??
        performWithoutGuard(() => router.forward()),
      prefetch: router.prefetch,
      push: (href: string, options?: NavigationOptions) =>
        guard?.request({ href, kind: 'push', options }) ??
        performWithoutGuard(() => router.push(href, options)),
      refresh: () =>
        guard?.request({ kind: 'refresh' }) ??
        performWithoutGuard(() => router.refresh()),
      replace: (href: string, options?: NavigationOptions) =>
        guard?.request({ href, kind: 'replace', options }) ??
        performWithoutGuard(() => router.replace(href, options)),
    }),
    [guard, router],
  );
}
