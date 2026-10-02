'use client';

import { useEffect } from 'react';
import { useAppStore } from '@/lib/store';
import { useRoute, useScrollTopOnRoute } from '@/lib/router';
import Navbar from '@/components/typing/Navbar';
import BottomNav from '@/components/typing/BottomNav';
import Home from '@/pages/Home';
import Practice from '@/pages/Practice';
import Levels from '@/pages/Levels';
import Challenges from '@/pages/Challenges';
import ProgressPage from '@/pages/Progress';
import SettingsPage from '@/pages/Settings';
import TypingTest from '@/pages/TypingTest';
import Result from '@/pages/Result';
import { Skeleton } from '@/components/ui/skeleton';

/* ------------------------------------------------------------------ */
/* TypeMaster — SPA Shell (single public route, hash-based navigation) */
/* ------------------------------------------------------------------ */

function PageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-8 sm:px-6">
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-56 rounded-xl" />
    </div>
  );
}

export default function TypeMasterApp() {
  const route = useRoute();
  useScrollTopOnRoute(route);
  const hydrate = useAppStore((s) => s.hydrate);
  const hydrated = useAppStore((s) => s.hydrated);
  const settings = useAppStore((s) => s.data.settings);

  /* hydrate localStorage data once */
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  /* apply theme (light / dark / system) */
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark =
        settings.theme === 'dark' || (settings.theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    if (settings.theme === 'system') {
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [settings.theme]);

  /* apply accessibility classes from settings */
  useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle('reduce-motion', settings.reducedMotion);
    el.classList.toggle('high-contrast', settings.highContrast);
    if (settings.largeText) {
      el.style.fontSize = '18px';
    } else {
      el.style.fontSize = '';
    }
  }, [settings.reducedMotion, settings.highContrast, settings.largeText]);

  /* while hydrating, avoid flashing stored-data-dependent UI */
  if (!hydrated && route.name !== 'typing') {
    return (
      <div className="min-h-screen">
        <Navbar current="__loading__" />
        <PageSkeleton />
        <BottomNav current="__loading__" />
      </div>
    );
  }

  const showChrome = route.name !== 'result';

  return (
    <div className="flex min-h-screen flex-col">
      {/* ambient background image behind the whole app (theme-aware) */}
      <div className="app-bg" aria-hidden />
      {showChrome && <Navbar current={route.name} />}
      <main className="flex-1 pb-16 md:pb-0" aria-live="polite">
        <div key={route.path + route.params.toString()} className="page-in">
          {route.name === 'home' && <Home />}
          {route.name === 'practice' && <Practice />}
          {route.name === 'levels' && <Levels />}
          {route.name === 'challenges' && <Challenges />}
          {route.name === 'progress' && <ProgressPage />}
          {route.name === 'settings' && <SettingsPage />}
          {route.name === 'typing' && <TypingTest params={route.params} />}
          {route.name === 'result' && <Result params={route.params} />}
        </div>
      </main>
      {showChrome && <BottomNav current={route.name} />}
    </div>
  );
}
