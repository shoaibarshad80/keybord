'use client';

import { useMemo } from 'react';
import {
  Trophy,
  Target,
  Gauge,
  Play,
  CheckCircle2,
  CalendarDays,
  Hash,
  CaseSensitive,
  Quote,
  Sparkles,
  Code2,
  Blend,
  Zap,
  Crosshair,
  Flame,
} from 'lucide-react';
import { navigate } from '@/lib/router';
import { useAppStore } from '@/lib/store';
import PageHero, { HeroChip } from '@/components/typing/PageHero';
import { DAILY_CHALLENGES, getChallengeForDate } from '@/data/challenges';
import { dayOfYear, addDaysKey, dateKey } from '@/lib/typing/dateUtils';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Challenges — daily challenge + category challenges                  */
/* ------------------------------------------------------------------ */

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Numbers: Hash,
  'Capital Letters': CaseSensitive,
  Punctuation: Quote,
  'Difficult Words': Sparkles,
  'Technical Terms': Code2,
  'Mixed Challenge': Blend,
  'Speed Challenge': Zap,
  'Accuracy Challenge': Crosshair,
};

export default function Challenges() {
  const progress = useAppStore((s) => s.data.progress);
  const today = getChallengeForDate(dayOfYear());
  const todayKey = dateKey();
  const todayResult = progress.dailyChallenges[today.id];

  /* last 7 daily challenges by rotation (deterministic) */
  const recentDays = useMemo(() => {
    const doy = dayOfYear();
    return Array.from({ length: 7 }).map((_, i) => {
      const d = doy - (6 - i);
      const challenge = getChallengeForDate(d);
      return { challenge, dayOffset: 6 - i };
    });
  }, []);

  const streakOfChallenges = useMemo(() => {
    let count = 0;
    for (let i = 0; i < 30; i++) {
      const challenge = getChallengeForDate(dayOfYear() - i);
      if (progress.dailyChallenges[challenge.id]?.completed) {
        count++;
      } else if (i > 0) {
        break;
      }
    }
    return count;
  }, [progress.dailyChallenges, todayKey]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-6">
      <PageHero
        icon={Trophy}
        title="Daily Challenges"
        subtitle="A fresh curated challenge every day — plus special category drills."
        accent="amber"
        right={
          <div className="flex flex-wrap gap-2">
            <HeroChip icon={Flame} label="Challenge streak" value={`${streakOfChallenges}d`} />
            <HeroChip
              icon={CheckCircle2}
              label="Completed"
              value={`${Object.values(progress.dailyChallenges).filter((c) => c.completed).length}`}
            />
          </div>
        }
      />

      {/* today's challenge */}
      <section className="mb-5 overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 dark:from-indigo-700 dark:to-violet-700">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-white/90">
            <CalendarDays className="h-3.5 w-3.5" /> Today&apos;s Challenge ·{' '}
            {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div className="grid gap-5 p-5 lg:grid-cols-[1fr_250px]">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                {today.category}
              </span>
              <span className="flex gap-0.5" aria-label={`Difficulty ${today.difficulty} of 5`}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <span key={i} className={cn('text-sm', i < today.difficulty ? 'text-amber-500' : 'text-slate-300 dark:text-slate-700')}>
                    ★
                  </span>
                ))}
              </span>
              {todayResult?.completed && (
                <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700 dark:bg-green-950/60 dark:text-green-400">
                  <CheckCircle2 className="h-3 w-3" /> Completed today
                  {todayResult.wpm > 0 && ` · ${Math.round(todayResult.wpm)} WPM`}
                </span>
              )}
            </div>
            <h2 className="mt-2.5 text-xl font-extrabold tracking-tight sm:text-2xl">{today.title}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{today.description}</p>
            <blockquote className="thin-scrollbar mt-3.5 max-h-24 overflow-hidden rounded-lg border border-border bg-secondary/50 p-3.5 font-mono text-[13px] leading-relaxed text-muted-foreground">
              “{today.text.slice(0, 180)}
              {today.text.length > 180 ? '…' : ''}”
            </blockquote>
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="rounded-lg border border-border bg-secondary/40 p-3.5">
              <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                <Target className="h-3.5 w-3.5" /> Targets
              </p>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-lg bg-card p-2">
                  <p className="text-lg font-extrabold text-primary tabular-nums">{today.targetWpm}</p>
                  <p className="text-[9px] font-semibold uppercase text-muted-foreground">WPM</p>
                </div>
                <div className="rounded-lg bg-card p-2">
                  <p className="text-lg font-extrabold text-success tabular-nums">{today.targetAccuracy}%</p>
                  <p className="text-[9px] font-semibold uppercase text-muted-foreground">Accuracy</p>
                </div>
              </div>
            </div>
            <Button
              className="w-full gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 shadow-sm hover:from-indigo-500 hover:to-violet-500"
              onClick={() => navigate(`/typing?mode=daily&challenge=${today.id}`)}
            >
              <Play className="h-4 w-4" /> {todayResult?.completed ? 'Replay Challenge' : 'Start Challenge'}
            </Button>
            <p className="text-center text-[11px] text-muted-foreground">
              {todayResult?.completed
                ? 'Beat your previous daily score!'
                : 'Meet the targets to count it toward your streak.'}
            </p>
          </div>
        </div>
      </section>

      {/* recent days */}
      <section className="mb-5">
        <h2 className="mb-2.5 text-base font-bold tracking-tight">Recent days</h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {recentDays.map(({ challenge, dayOffset }) => {
            const done = progress.dailyChallenges[challenge.id]?.completed;
            const isToday = dayOffset === 0;
            const Icon = CATEGORY_ICONS[challenge.category] ?? Trophy;
            return (
              <button
                key={`${challenge.id}-${dayOffset}`}
                type="button"
                disabled={!isToday}
                onClick={() => isToday && navigate(`/typing?mode=daily&challenge=${challenge.id}`)}
                className={cn(
                  'flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-all',
                  isToday
                    ? 'border-primary/40 bg-primary/5 shadow-sm hover:-translate-y-0.5'
                    : 'border-border bg-card opacity-70',
                )}
              >
                <span className="flex w-full items-center justify-between">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 text-success" />
                  ) : (
                    <span className="text-[10px] font-semibold text-muted-foreground">
                      {isToday ? 'Today' : `-${dayOffset}d`}
                    </span>
                  )}
                </span>
                <span className="line-clamp-2 text-xs font-semibold leading-snug">{challenge.title}</span>
                <span className="text-[10px] text-muted-foreground">{challenge.category}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* all challenges */}
      <section>
        <h2 className="mb-2.5 text-base font-bold tracking-tight">Challenge library</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {DAILY_CHALLENGES.map((challenge) => {
            const Icon = CATEGORY_ICONS[challenge.category] ?? Trophy;
            const done = progress.dailyChallenges[challenge.id]?.completed;
            return (
              <article key={challenge.id} className="flex flex-col rounded-xl border border-border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
                <div className="mb-2.5 flex items-start justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  {done && <CheckCircle2 className="h-4.5 w-4.5 text-success" />}
                </div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-primary/70">{challenge.category}</p>
                <h3 className="mt-0.5 text-[15px] font-bold tracking-tight">{challenge.title}</h3>
                <div className="mt-1 flex items-center gap-2">
                  <span className="flex gap-0.5" aria-label={`Difficulty ${challenge.difficulty} of 5`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span key={i} className={cn('text-xs', i < challenge.difficulty ? 'text-amber-500' : 'text-slate-300 dark:text-slate-700')}>
                        ★
                      </span>
                    ))}
                  </span>
                </div>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-muted-foreground">{challenge.description}</p>
                <div className="mt-2.5 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Gauge className="h-3.5 w-3.5 text-primary" /> {challenge.targetWpm} WPM
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Target className="h-3.5 w-3.5 text-success" /> {challenge.targetAccuracy}%
                  </span>
                  {done && (
                    <span className="ml-auto font-semibold text-success">
                      Best {Math.round(progress.dailyChallenges[challenge.id]?.wpm ?? 0)} WPM
                    </span>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 w-full gap-1.5 text-xs"
                  onClick={() => navigate(`/typing?mode=daily&challenge=${challenge.id}`)}
                >
                  <Play className="h-3.5 w-3.5" /> {done ? 'Replay' : 'Practice'}
                </Button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
