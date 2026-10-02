'use client';

import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* PageHero — beautiful page header with background image + gradient   */
/* Used on Dashboard / Levels / Practice / Progress / Challenges       */
/* ------------------------------------------------------------------ */

type Accent = 'indigo' | 'sky' | 'emerald' | 'violet' | 'amber';

const ACCENTS: Record<Accent, string> = {
  indigo: 'from-indigo-700/95 via-indigo-600/75 to-violet-500/25',
  sky: 'from-sky-700/95 via-sky-600/75 to-indigo-500/25',
  emerald: 'from-emerald-700/95 via-emerald-600/75 to-teal-500/25',
  violet: 'from-violet-700/95 via-violet-600/75 to-fuchsia-500/25',
  amber: 'from-amber-600/95 via-orange-600/80 to-rose-500/25',
};

interface PageHeroProps {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  accent?: Accent;
  /* right-side slot — glass chips / mini actions */
  right?: React.ReactNode;
  /* extra content under the title (e.g. CTA buttons) */
  children?: React.ReactNode;
  className?: string;
}

export default function PageHero({
  icon: Icon,
  title,
  subtitle,
  accent = 'indigo',
  right,
  children,
  className,
}: PageHeroProps) {
  return (
    <section
      className={cn(
        'relative mb-4 overflow-hidden rounded-2xl border border-border shadow-sm',
        className
      )}
    >
      {/* background image + readable gradient veil */}
      <div className="hero-media absolute inset-0" aria-hidden />
      <div
        className={cn('absolute inset-0 bg-gradient-to-r', ACCENTS[accent])}
        aria-hidden
      />

      <div className="relative z-10 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-6">
        <div className="min-w-0">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/30 bg-white/15 text-white shadow-sm backdrop-blur-sm">
              <Icon className="h-5.5 w-5.5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-extrabold tracking-tight text-white drop-shadow-sm sm:text-2xl">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-0.5 truncate text-sm text-white/85">{subtitle}</p>
              )}
            </div>
          </div>
          {children && <div className="mt-4">{children}</div>}
        </div>

        {right && (
          <div className="shrink-0 self-start sm:self-center">{right}</div>
        )}
      </div>
    </section>
  );
}

/* Glass chip used inside heroes (streaks, counters, links) */
export function HeroChip({
  icon: Icon,
  label,
  value,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  onClick?: () => void;
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      {...(onClick ? { type: 'button' as const, onClick } : {})}
      className={cn(
        'inline-flex items-center gap-2.5 rounded-xl border border-white/30 bg-white/15 px-4 py-2 text-white shadow-sm backdrop-blur-sm transition-colors',
        onClick && 'hover:bg-white/25'
      )}
    >
      <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden />
      <span className="text-left leading-tight">
        <span className="block text-[15px] font-extrabold tabular-nums">{value}</span>
        <span className="block text-[10px] font-semibold uppercase tracking-wide text-white/80">
          {label}
        </span>
      </span>
    </Tag>
  );
}
