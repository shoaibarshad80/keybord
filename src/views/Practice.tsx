'use client';

import {
  Layers,
  Timer,
  FileText,
  Type as TypeIcon,
  Target,
  Zap,
  BrainCircuit,
  Hash,
  CaseSensitive,
  Quote,
  Sparkles,
  Code2,
  Blend,
  ArrowRight,
  Keyboard as KeyboardIcon,
} from 'lucide-react';
import { navigate } from '@/lib/router';
import { useAppStore } from '@/lib/store';
import PageHero, { HeroChip } from '@/components/typing/PageHero';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Practice — all practice modes (compact)                             */
/* ------------------------------------------------------------------ */

interface ModeCardProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  badge?: string;
  onClick: () => void;
  accent?: string;
  children?: React.ReactNode;
}

function ModeCard({ icon: Icon, title, description, badge, onClick, accent, children }: ModeCardProps) {
  return (
    <div className="group flex flex-col rounded-xl border border-border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
      <div className="mb-2.5 flex items-start justify-between">
        <span
          className={cn(
            'flex h-9 w-9 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105',
            accent ?? 'bg-primary/10 text-primary'
          )}
        >
          <Icon className="h-[18px] w-[18px]" />
        </span>
        {badge && (
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">{badge}</span>
        )}
      </div>
      <h3 className="text-sm font-bold tracking-tight">{title}</h3>
      <p className="mt-0.5 flex-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
      {children}
      <Button
        variant="outline"
        size="sm"
        className="mt-3 gap-1.5 text-xs transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
        onClick={onClick}
      >
        Start <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
      </Button>
    </div>
  );
}

export default function Practice() {
  const progress = useAppStore((s) => s.data.progress);
  const currentLevel = Math.min(progress.currentLevel, 10);

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-6">
      <PageHero
        icon={KeyboardIcon}
        title="Practice Modes"
        subtitle="Follow the levels, run a quick test, or target a specific skill."
        accent="emerald"
        right={
          <HeroChip
            icon={Layers}
            label="Current level"
            value={`Level ${currentLevel}`}
            onClick={() => navigate(`/typing?mode=level&level=${currentLevel}`)}
          />
        }
      />

      {/* Level mode banner */}
      <button
        type="button"
        onClick={() => navigate(`/typing?mode=level&level=${currentLevel}`)}
        className="mb-4 flex w-full flex-col items-start justify-between gap-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 p-4 text-left text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:flex-row sm:items-center dark:shadow-none"
      >
        <div className="flex items-center gap-3.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15">
            <Layers className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-white/80">Level Mode</p>
            <p className="text-[15px] font-bold tracking-tight">Continue with Level {currentLevel}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-indigo-700">
          Continue <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </button>

      {/* core modes */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <ModeCard
          icon={Timer}
          title="Quick Test"
          description="A timed sprint — pick a duration and type as much as you can."
          badge="Popular"
          onClick={() => navigate('/typing?mode=quick&duration=60')}
        >
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {[15, 30, 60, 120].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => navigate(`/typing?mode=quick&duration=${d}`)}
                className="rounded-lg border border-border bg-secondary/60 py-1.5 text-xs font-bold transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
              >
                {d}s
              </button>
            ))}
          </div>
        </ModeCard>

        <ModeCard
          icon={FileText}
          title="Paragraph Mode"
          description="Type a complete paragraph from start to finish at your own pace."
          accent="bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"
          onClick={() => navigate('/typing?mode=paragraph')}
        />

        <ModeCard
          icon={TypeIcon}
          title="Words Mode"
          description="A stream of 50 random common words to keep you in the zone."
          accent="bg-cyan-100 text-cyan-600 dark:bg-cyan-950/50 dark:text-cyan-400"
          onClick={() => navigate('/typing?mode=words')}
        />

        <ModeCard
          icon={Target}
          title="Accuracy Mode"
          description="Precision first — similar-looking and difficult words punish haste."
          accent="bg-green-100 text-green-600 dark:bg-green-950/50 dark:text-green-400"
          onClick={() => navigate('/typing?mode=accuracy')}
        />

        <ModeCard
          icon={Zap}
          title="Speed Mode"
          description="Maximum velocity on flowing common words. Don't look back."
          accent="bg-violet-100 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400"
          onClick={() => navigate('/typing?mode=speed')}
        />

        <ModeCard
          icon={BrainCircuit}
          title="Adaptive Mode"
          description="Word difficulty auto-adjusts based on your recent performance."
          accent="bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400"
          badge="Smart"
          onClick={() =>
            navigate(
              `/typing?mode=adaptive&wpm=${Math.round(progress.bestWpm)}&acc=${Math.round(progress.bestAccuracy)}`
            )
          }
        />
      </div>

      {/* challenge categories */}
      <section className="mt-5">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span aria-hidden className="h-4 w-1 rounded-full bg-gradient-to-b from-primary to-violet-500" />
            <h2 className="text-sm font-semibold">Challenge Mode</h2>
          </div>
          <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs text-primary" onClick={() => navigate('/challenges')}>
            Daily challenges <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { id: 'numbers', name: 'Numbers', icon: Hash, tint: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400' },
            { id: 'capitals', name: 'Capital Letters', icon: CaseSensitive, tint: 'bg-sky-100 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400' },
            { id: 'punctuation', name: 'Punctuation', icon: Quote, tint: 'bg-violet-100 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400' },
            { id: 'difficult', name: 'Difficult Words', icon: Sparkles, tint: 'bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400' },
            { id: 'technical', name: 'Technical Terms', icon: Code2, tint: 'bg-cyan-100 text-cyan-600 dark:bg-cyan-950/50 dark:text-cyan-400' },
            { id: 'mixed', name: 'Mixed Challenge', icon: Blend, tint: 'bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400' },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => navigate(`/typing?mode=challenge&category=${c.id}`)}
              className="group flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-3.5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <span className={cn('flex h-9 w-9 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110', c.tint)}>
                <c.icon className="h-[18px] w-[18px]" />
              </span>
              <span className="text-center text-xs font-semibold">{c.name}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
