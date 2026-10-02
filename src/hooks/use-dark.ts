'use client';

import { useSyncExternalStore } from 'react';

/* ------------------------------------------------------------------ */
/* useDark — resolved dark-mode flag for chart & inline colors         */
/* Observes the `dark` class on <html> (set from Settings.theme).      */
/* ------------------------------------------------------------------ */

let cachedDark = false;
const listeners = new Set<() => void>();

function notify() {
  const dark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  if (dark !== cachedDark) {
    cachedDark = dark;
    listeners.forEach((l) => l());
  }
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  if (typeof window !== 'undefined' && listeners.size === 1 && !observer) {
    observer = new MutationObserver(notify);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    notify();
  }
  return () => {
    listeners.delete(onChange);
    if (listeners.size === 0 && observer) {
      observer.disconnect();
      observer = null;
    }
  };
}

let observer: MutationObserver | null = null;

function getSnapshot(): boolean {
  if (typeof document === 'undefined') return false;
  cachedDark = document.documentElement.classList.contains('dark');
  return cachedDark;
}

function getServerSnapshot(): boolean {
  return false;
}

export function useDark(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
