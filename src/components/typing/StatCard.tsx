'use client';

import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* StatCard — dashboard / statistics metric card (compact)             */
/* ------------------------------------------------------------------ */

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  sub?: string;
  iconClassName?: string;
  className?: string;
}

export function StatCard({ icon: Icon, label, value, sub, iconClassName, className }: StatCardProps) {
  return (
    <div className={cn('rounded-xl border border-border bg-card p-3 sm:p-4', className)}>
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-9 sm:w-9',
            iconClassName ?? 'bg-primary/10 text-primary'
          )}
        >
          <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium text-muted-foreground">{label}</p>
          <p className="truncate text-base font-bold tracking-tight sm:text-xl">{value}</p>
        </div>
      </div>
      {sub && <p className="mt-1.5 truncate text-[11px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ProgressBar — animated horizontal progress                          */
/* ------------------------------------------------------------------ */

interface ProgressBarProps {
  value: number; // 0-100
  className?: string;
  barClassName?: string;
  showLabel?: boolean;
  height?: string;
}

export function ProgressBar({
  value,
  className,
  barClassName,
  showLabel = false,
  height = 'h-1.5',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div className={cn('w-full', className)}>
      <div
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn('w-full overflow-hidden rounded-full bg-secondary', height)}
      >
        <div
          className={cn(
            'h-full rounded-full bg-primary transition-[width] duration-300 ease-out',
            barClassName
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && (
        <p className="mt-1 text-right text-xs font-medium text-muted-foreground">{Math.round(clamped)}%</p>
      )}
    </div>
  );
}
