'use client';

import { useState, useSyncExternalStore } from 'react';
import type { Settings } from '@/lib/typing/types';
import {
  Home,
  Keyboard,
  Trophy,
  Layers,
  BarChart3,
  Volume2,
  VolumeX,
  Settings as SettingsIcon,
  Sun,
  Moon,
  MonitorSmartphone,
  Menu,
  X,
  Play,
} from 'lucide-react';
import { navigate } from '@/lib/router';
import { useAppStore } from '@/lib/store';
import { playSound } from '@/lib/typing/sound';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { name: 'Dashboard', icon: Home, route: '/' },
  { name: 'Levels', icon: Layers, route: '/levels' },
  { name: 'Practice', icon: Keyboard, route: '/practice' },
  { name: 'Progress', icon: BarChart3, route: '/progress' },
  { name: 'Challenges', icon: Trophy, route: '/challenges' },
];

export function SoundToggle({ className }: { className?: string }) {
  const settings = useAppStore((s) => s.data.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  return (
    <button
      type="button"
      aria-label={settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
      title={settings.soundEnabled ? 'Sound on' : 'Sound off'}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-all hover:bg-secondary hover:text-foreground active:scale-90',
        className
      )}
      onClick={() => {
        const next = !settings.soundEnabled;
        updateSettings({ soundEnabled: next });
        if (next) playSound('click', true, settings.volume, settings.soundProfile);
      }}
    >
      {settings.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
    </button>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const settings = useAppStore((s) => s.data.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);

  /* resolve current system preference reactively (no effect setState) */
  const systemDark = useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
    () => false
  );

  const resolvedDark =
    settings.theme === 'dark' || (settings.theme === 'system' && systemDark);

  const cycle = () => {
    const order: Settings['theme'][] = ['light', 'dark', 'system'];
    const idx = order.indexOf(settings.theme);
    const next = order[(idx + 1) % order.length];
    updateSettings({ theme: next });
  };

  const label =
    settings.theme === 'system' ? 'System theme' : settings.theme === 'dark' ? 'Dark theme' : 'Light theme';

  return (
    <button
      type="button"
      aria-label={`Theme: ${label}. Click to switch`}
      title={label}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-all hover:bg-secondary hover:text-foreground active:scale-90',
        className
      )}
      onClick={cycle}
    >
      {settings.theme === 'system' ? (
        <MonitorSmartphone className="h-4 w-4" />
      ) : resolvedDark ? (
        <Moon className="h-4 w-4" />
      ) : (
        <Sun className="h-4 w-4" />
      )}
    </button>
  );
}

export default function Navbar({ current }: { current: string }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const progress = useAppStore((s) => s.data.progress);

  const isActive = (route: string) =>
    route === '/' ? current === 'home' : current === route.slice(1);

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      {/* thin multicolor accent line along the very top */}
      <div aria-hidden className="nav-hairline pointer-events-none absolute inset-x-0 top-0 h-[2px]" />

      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        {/* Logo — gradient tile + gradient wordmark */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="group flex shrink-0 items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-ring"
          aria-label="TypeMaster home"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-violet-500 text-white shadow-[0_4px_14px_-4px] shadow-primary/60 transition-transform duration-200 group-hover:scale-105 group-active:scale-95">
            <ZapIcon />
          </span>
          <span className="hidden text-[17px] font-extrabold tracking-tight sm:block">
            Type
            <span className="bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">
              Master
            </span>
          </span>
        </button>

        {/* Desktop nav — floating glass pill with icons + gradient active state */}
        <nav
          className="hidden items-center gap-1 rounded-2xl border border-border/60 bg-card/70 p-1 shadow-sm backdrop-blur md:flex"
          aria-label="Primary"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.route);
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => navigate(item.route)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] font-semibold transition-all duration-200',
                  active
                    ? 'bg-gradient-to-r from-primary to-violet-500 text-white shadow-[0_6px_16px_-6px] shadow-primary/70'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
              >
                <item.icon className={cn('h-3.5 w-3.5', active && 'drop-shadow')} />
                {item.name}
              </button>
            );
          })}
        </nav>

        {/* Right cluster — glass segmented controls + gradient CTA */}
        <div className="flex shrink-0 items-center gap-1 rounded-2xl border border-border/60 bg-card/70 p-1 shadow-sm backdrop-blur">
          <SoundToggle />
          <ThemeToggle />
          <span aria-hidden className="mx-0.5 hidden h-5 w-px bg-border sm:block" />
          <button
            type="button"
            aria-label="Settings"
            title="Settings"
            onClick={() => navigate('/settings')}
            className="hidden h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-all hover:bg-secondary hover:text-foreground active:scale-90 sm:inline-flex"
          >
            <SettingsIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/typing?mode=quick&duration=30')}
            className="ml-0.5 hidden items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-violet-500 px-3.5 py-1.5 text-[13px] font-semibold text-white shadow-[0_6px_16px_-6px] shadow-primary/70 transition-all duration-200 hover:brightness-110 active:scale-95 sm:flex"
          >
            <Play className="h-3.5 w-3.5 fill-current" /> Start Typing
          </button>
          {/* Mobile menu button */}
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-all hover:bg-secondary active:scale-90 md:hidden"
            onClick={() => setMobileOpen((o) => !o)}
          >
            {mobileOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown — rounded cards */}
      {mobileOpen && (
        <nav
          className="border-t border-border/70 bg-background/95 px-3 pb-3 pt-2 backdrop-blur-xl md:hidden"
          aria-label="Mobile"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.route);
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate(item.route);
                  }}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-semibold transition-colors',
                    active
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  )}
                >
                  <span
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-lg',
                      active ? 'bg-gradient-to-br from-primary to-violet-500 text-white shadow-sm' : 'bg-secondary'
                    )}
                  >
                    <item.icon className="h-4 w-4" />
                  </span>
                  {item.name}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate('/typing?mode=quick&duration=30');
              }}
              className="mt-1 flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-violet-500 px-3 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_-6px] shadow-primary/70 active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-current" /> Start Typing — 30s test
            </button>
          </div>
          <div className="mt-2 rounded-xl border border-border/60 bg-card/70 px-3 py-2 text-xs text-muted-foreground">
            Level {Math.min(progress.currentLevel, 10)} · {progress.streak.current} day streak · Best{' '}
            {Math.round(progress.bestWpm)} WPM
          </div>
        </nav>
      )}
    </header>
  );
}

function ZapIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z" fill="currentColor" stroke="none" />
    </svg>
  );
}
