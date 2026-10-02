'use client';

import { Lock, CheckCircle2, Star, Gauge, Target, Play, RotateCcw, Layers } from 'lucide-react';
import { navigate } from '@/lib/router';
import { useAppStore } from '@/lib/store';
import PageHero, { HeroChip } from '@/components/typing/PageHero';
import { LEVELS } from '@/data/levels';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Levels — 10 progressive level cards with lock/unlock/completion     */
/* ------------------------------------------------------------------ */

const DIFFICULTY_COLORS: Record<string, string> = {
  Beginner: 'bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400',
  Easy: 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-400',
  Medium: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400',
  Hard: 'bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-400',
  Expert: 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400',
  Master: 'bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-400',
};

export default function Levels() {
  const progress = useAppStore((s) => s.data.progress);
  const completedCount = Object.values(progress.levelStats).filter((s) => s.completed).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-6">
      <PageHero
        icon={Layers}
        title="Typing Levels"
        subtitle="Progress through 10 levels — each unlocks after you complete the previous one."
        accent="sky"
        right={
          <div className="flex flex-wrap gap-2">
            <HeroChip icon={CheckCircle2} label="Completed" value={`${completedCount}/10`} />
            <HeroChip
              icon={Play}
              label="Current"
              value={`Level ${Math.min(progress.currentLevel, 10)}`}
              onClick={() => navigate(`/typing?mode=level&level=${Math.min(progress.currentLevel, 10)}`)}
            />
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {LEVELS.map((level) => {
          const stat = progress.levelStats[level.id];
          const locked = level.id > progress.currentLevel;
          const completed = stat?.completed ?? false;
          const isCurrent = level.id === progress.currentLevel;

          return (
            <article
              key={level.id}
              className={cn(
                'relative flex flex-col rounded-xl border bg-card p-4 shadow-sm transition-all',
                locked ? 'border-border opacity-80' : 'border-border hover:-translate-y-0.5 hover:shadow-md',
                isCurrent && 'border-primary/50 ring-2 ring-primary/15',
                completed && !isCurrent && 'border-green-200 dark:border-green-900'
              )}
            >
              {/* status pill */}
              <div className="absolute right-3 top-3">
                {completed ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-1.5 py-0.5 text-[10px] font-semibold text-green-700 dark:bg-green-950/60 dark:text-green-400">
                    <CheckCircle2 className="h-3 w-3" /> Done
                  </span>
                ) : locked ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    <Lock className="h-3 w-3" /> Locked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                    <Play className="h-3 w-3" /> Current
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5 pr-16">
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-extrabold',
                    completed
                      ? 'bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400'
                      : locked
                        ? 'bg-secondary text-muted-foreground'
                        : 'bg-primary text-primary-foreground shadow-sm'
                  )}
                >
                  {locked ? <Lock className="h-4 w-4" /> : String(level.id).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-[15px] font-bold tracking-tight">{level.name}</h2>
                  <div className="flex items-center gap-1.5">
                    <span className={cn('rounded px-1.5 py-px text-[10px] font-semibold', DIFFICULTY_COLORS[level.difficulty])}>
                      {level.difficulty}
                    </span>
                    <span aria-label={`Difficulty ${level.stars} of 5 stars`} className="flex gap-px">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={cn('h-2.5 w-2.5', i < level.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-700')}
                        />
                      ))}
                    </span>
                  </div>
                </div>
              </div>

              <p className="mt-2.5 line-clamp-2 flex-1 text-xs leading-relaxed text-muted-foreground">
                {level.description}
              </p>

              <div className="mt-3 flex items-center gap-3 border-t border-border pt-2.5 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Gauge className="h-3 w-3 text-primary" />
                  <b className="text-foreground">{stat ? Math.round(stat.bestWpm) : '—'}</b> wpm
                </span>
                <span className="inline-flex items-center gap-1">
                  <Target className="h-3 w-3 text-success" />
                  <b className="text-foreground">{stat ? Math.round(stat.bestAccuracy) : '—'}%</b>
                </span>
                <span className="ml-auto">{stat?.attempts ?? 0} tries</span>
              </div>

              <div className="mt-3">
                {locked ? (
                  <Button disabled size="sm" className="w-full gap-1.5 text-xs">
                    <Lock className="h-3.5 w-3.5" /> Finish level {level.id - 1} to unlock
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    className={cn('w-full gap-1.5 text-xs', completed && 'bg-success hover:bg-success/90')}
                    onClick={() => navigate(`/typing?mode=level&level=${level.id}`)}
                  >
                    {completed ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" /> Replay
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" /> Start Level
                      </>
                    )}
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
