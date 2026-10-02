'use client';

import { useMemo } from 'react';
import {
  Gauge,
  Target,
  Flame,
  ArrowRight,
  Trophy,
  CheckCircle2,
  PlayCircle,
  Layers,
  CalendarDays,
  Timer,
  FileText,
  Type as TypeIcon,
  Crosshair,
  Zap,
} from 'lucide-react';
import { navigate } from '@/lib/router';
import { useAppStore, getStreakDays } from '@/lib/store';
import { StatCard, ProgressBar } from '@/components/typing/StatCard';
import PageHero from '@/components/typing/PageHero';
import { WpmChart } from '@/components/typing/WpmChart';
import { getGreeting, dayOfYear, dateKey } from '@/lib/typing/dateUtils';
import { getChallengeForDate } from '@/data/challenges';
import { LEVELS } from '@/data/levels';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Home — dashboard: hero, stats, continue practice, quick practice,   */
/* recent performance                                                  */
/* ------------------------------------------------------------------ */

const QUICK_MODES = [
  { name: '30 Second', desc: 'Quick sprint', icon: Timer, href: '/typing?mode=quick&duration=30', tint: 'bg-primary/10 text-primary' },
  { name: '60 Second', desc: 'Standard test', icon: Timer, href: '/typing?mode=quick&duration=60', tint: 'bg-violet-100 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400' },
  { name: 'Words', desc: '50 random words', icon: TypeIcon, href: '/typing?mode=words', tint: 'bg-cyan-100 text-cyan-600 dark:bg-cyan-950/50 dark:text-cyan-400' },
  { name: 'Paragraph', desc: 'Full passage', icon: FileText, href: '/typing?mode=paragraph', tint: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400' },
  { name: 'Accuracy', desc: 'Precision drill', icon: Crosshair, href: '/typing?mode=accuracy', tint: 'bg-green-100 text-green-600 dark:bg-green-950/50 dark:text-green-400' },
  { name: 'Speed', desc: 'Max velocity', icon: Zap, href: '/typing?mode=speed', tint: 'bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400' },
];

export default function Home() {
  const progress = useAppStore((s) => s.data.progress);
  const history = useAppStore((s) => s.data.history);

  const challenge = getChallengeForDate(dayOfYear());
  const dailyDone = progress.dailyChallenges[challenge.id]?.completed ?? false;
  const greeting = getGreeting();

  const week = useMemo(() => getStreakDays(progress), [progress]);
  const completedCount = Object.values(progress.levelStats).filter((s) => s.completed).length;
  const currentLevel = Math.min(progress.currentLevel, 10);
  const currentLevelData = LEVELS[currentLevel - 1];
  const avgAccuracy = useMemo(() => {
    if (history.length === 0) return 0;
    const recent = history.slice(0, 10);
    return recent.reduce((a, h) => a + h.accuracy, 0) / recent.length;
  }, [history]);

  /* recent performance trend — last 10 tests, oldest → newest */
  const trend = useMemo(
    () =>
      history
        .slice(0, 10)
        .reverse()
        .map((h, i) => ({ t: i + 1, wpm: Math.round(h.wpm) })),
    [history]
  );

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-5 sm:px-6 sm:py-6">
      {/* hero with background image */}
      <PageHero
        icon={Gauge}
        title={`${greeting} 👋`}
        subtitle="Keep practicing to improve your typing skills."
        accent="indigo"
        right={
          <button
            type="button"
            onClick={() => navigate('/challenges')}
            className="group w-full rounded-xl border border-white/30 bg-white/15 p-4 text-left backdrop-blur-sm transition-colors hover:bg-white/25 sm:w-72"
          >
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/85">
                <CalendarDays className="h-3.5 w-3.5" /> Daily challenge
              </p>
              {dailyDone && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" /> Done
                </span>
              )}
            </div>
            <p className="mt-1.5 truncate text-sm font-bold tracking-tight text-white">{challenge.title}</p>
            <p className="mt-0.5 text-xs text-white/80">
              Target {challenge.targetWpm} WPM · {challenge.targetAccuracy}% ·{' '}
              <span className="font-semibold text-white group-hover:underline">Start →</span>
            </p>
          </button>
        }
      >
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => navigate(`/typing?mode=level&level=${currentLevel}`)}
            className="gap-2 bg-white text-indigo-700 shadow-sm hover:bg-indigo-50"
          >
            <PlayCircle className="h-4 w-4" /> Start Typing
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate('/levels')}
            className="gap-2 border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
          >
            <Layers className="h-4 w-4" /> View Levels
          </Button>
        </div>
      </PageHero>

      {/* stat cards */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Key statistics">
        <StatCard
          icon={Gauge}
          label="Best WPM"
          value={`${Math.round(progress.bestWpm)}`}
          sub={history[0] ? `Last test ${Math.round(history[0].wpm)} WPM` : 'Take your first test'}
          iconClassName="bg-primary/10 text-primary"
        />
        <StatCard
          icon={Target}
          label="Accuracy"
          value={`${Math.round(Math.max(progress.bestAccuracy, avgAccuracy))}%`}
          sub="Recent average"
          iconClassName="bg-green-100 text-green-600 dark:bg-green-950/50 dark:text-green-400"
        />
        <StatCard
          icon={Layers}
          label="Tests"
          value={String(progress.totalTests)}
          sub={`${completedCount}/10 levels done`}
          iconClassName="bg-violet-100 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400"
        />
        <StatCard
          icon={Flame}
          label="Streak"
          value={`${progress.streak.current} day${progress.streak.current === 1 ? '' : 's'}`}
          sub={`Longest ${progress.streak.longest}`}
          iconClassName="bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400"
        />
      </section>

      {/* continue practice + recent performance */}
      <section className="grid gap-4 lg:grid-cols-[1fr_1.15fr]">
        {/* continue practice */}
        <div className="flex flex-col rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Continue practice</h2>
            <span className="text-[11px] font-medium text-muted-foreground">{completedCount}/10 completed</span>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/typing?mode=level&level=${currentLevel}`)}
            className="group mt-3 flex items-center gap-3.5 rounded-xl border border-primary/25 bg-primary/5 p-3.5 text-left transition-colors hover:bg-primary/10"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-base font-extrabold text-primary-foreground shadow-sm">
              {currentLevel}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-primary">
                Level {currentLevel} · {currentLevelData.difficulty}
              </span>
              <span className="block truncate text-base font-bold tracking-tight">{currentLevelData.name}</span>
            </span>
            <ArrowRight className="h-4.5 w-4.5 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
          </button>

          <ProgressBar value={completedCount * 10} className="mt-4" />

          {/* streak week — compact dots */}
          <div className="mt-4 flex items-center justify-between border-t border-border pt-3.5">
            <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              This week
            </span>
            <div className="flex items-center gap-1.5" aria-label="Practiced days this week">
              {week.map((d) => (
                <span
                  key={d.key}
                  title={`${d.label}${d.practiced ? ' — practiced' : ''}`}
                  className={cn(
                    'h-5 w-5 rounded-md text-center text-[9px] font-bold leading-5',
                    d.practiced
                      ? 'bg-amber-400 text-white'
                      : d.isToday
                        ? 'border border-primary/50 text-primary'
                        : 'bg-secondary text-transparent',
                    d.isFuture && 'opacity-40'
                  )}
                >
                  {d.practiced ? '✓' : '·'}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* recent performance */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Recent performance</h2>
            {history.length > 0 ? (
              <button
                type="button"
                onClick={() => navigate('/progress')}
                className="text-[11px] font-medium text-primary hover:underline"
              >
                Full stats →
              </button>
            ) : null}
          </div>
          {trend.length >= 2 ? (
            <>
              <WpmChart samples={trend} height={148} className="w-full" />
              <p className="mt-1 text-center text-[11px] text-muted-foreground">
                Last {trend.length} tests · best {Math.round(progress.bestWpm)} WPM
              </p>
            </>
          ) : (
            <div className="flex h-[148px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border text-center">
              <p className="text-sm font-medium">No history yet</p>
              <p className="max-w-52 text-xs text-muted-foreground">
                Complete a test and your WPM trend will appear here.
              </p>
              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => navigate('/typing?mode=quick&duration=30')}>
                <PlayCircle className="h-3.5 w-3.5" /> Quick 30s test
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* quick practice */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Quick practice</h2>
          <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs text-primary" onClick={() => navigate('/practice')}>
            All modes <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {QUICK_MODES.map((m) => (
            <button
              key={m.name}
              type="button"
              onClick={() => navigate(m.href)}
              className="group flex flex-col gap-2 rounded-xl border border-border bg-card p-3.5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <span className={cn('flex h-8 w-8 items-center justify-center rounded-lg', m.tint)}>
                <m.icon className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-[13px] font-bold tracking-tight">{m.name}</span>
                <span className="block text-[11px] text-muted-foreground">{m.desc}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* footer nudge */}
      <section className="flex items-center justify-between rounded-xl border border-amber-200/70 bg-amber-50 px-4 py-3 dark:border-amber-800/60 dark:bg-amber-950/30">
        <p className="flex items-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-300">
          <Trophy className="h-4 w-4 shrink-0 text-amber-500" />
          {dailyDone
            ? 'Daily challenge completed — nice work. Keep the streak alive tomorrow!'
            : 'Today’s daily challenge is waiting — meet the targets to extend your streak.'}
        </p>
        <Button size="sm" variant="outline" className="hidden shrink-0 border-amber-300/70 bg-transparent text-amber-800 hover:bg-amber-100 hover:text-amber-900 sm:inline-flex dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-900/40 dark:hover:text-amber-200" onClick={() => navigate('/challenges')}>
          {dailyDone ? 'View' : 'Start'}
        </Button>
      </section>
    </div>
  );
}
