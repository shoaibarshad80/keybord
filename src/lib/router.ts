/* ------------------------------------------------------------------ */
/* TypeMaster — Lightweight Hash Router (useSyncExternalStore-based)   */
/* Routes:                                                             */
/*   #/                     Home dashboard                             */
/*   #/practice             Practice modes                             */
/*   #/levels               Level selection                            */
/*   #/challenges           Daily challenges                           */
/*   #/progress             Statistics / history                       */
/*   #/settings             Settings                                   */
/*   #/typing?level=5&mode=level       Typing test                     */
/*   #/typing?mode=quick&duration=60   Timed tests                     */
/*   #/result?id=<uuid>     Result screen                              */
/* ------------------------------------------------------------------ */

'use client';

import { useEffect, useSyncExternalStore } from 'react';

export type RouteName =
  | 'home'
  | 'practice'
  | 'levels'
  | 'challenges'
  | 'progress'
  | 'settings'
  | 'typing'
  | 'result';

export interface Route {
  name: RouteName;
  params: URLSearchParams;
  path: string;
  /** raw hash string — '' while SSR / before hydration */
  raw: string;
}

const KNOWN_ROUTES: RouteName[] = [
  'home',
  'practice',
  'levels',
  'challenges',
  'progress',
  'settings',
  'typing',
  'result',
];

function parseHash(raw: string): Route {
  const clean = raw.replace(/^#/, '') || '/';
  const [path, query = ''] = clean.split('?');
  const params = new URLSearchParams(query);
  let name = (path.replace(/^\//, '') || 'home') as RouteName;
  if (!KNOWN_ROUTES.includes(name)) name = 'home';
  return { name, params, path, raw };
}

/* cached snapshots — required for useSyncExternalStore stability */
let cachedRaw = '';
let cachedRoute: Route | null = null;
const SERVER_ROUTE: Route = { name: 'home', params: new URLSearchParams(), path: '/', raw: '' };

function getClientSnapshot(): Route {
  const raw = typeof window === 'undefined' ? '' : window.location.hash;
  if (raw !== cachedRaw || !cachedRoute) {
    cachedRaw = raw;
    cachedRoute = parseHash(raw);
  }
  return cachedRoute;
}

function getServerSnapshot(): Route {
  return SERVER_ROUTE;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}

export function navigate(to: string, opts?: { replace?: boolean }): void {
  const target = to.startsWith('#') ? to : `#${to.startsWith('/') ? to : `/${to}`}`;
  if (opts?.replace) {
    window.history.replaceState(null, '', target);
    /* replaceState does not fire hashchange — notify manually */
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else if (window.location.hash === target) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = target;
  }
}

/** Scroll to top whenever the route identity changes. */
export function useScrollTopOnRoute(route: Route): void {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [route.raw]);
}
