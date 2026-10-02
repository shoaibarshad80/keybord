'use client';

import { useMemo, useState } from 'react';
import {
  Layers,
  Gauge,
  Target,
  Activity,
  TrendingUp,
  History as HistoryIcon,
  Award,
  Flame,
  Keyboard as KeyboardIcon,
  ArrowUpDown,
  Dumbbell,
  ClipboardList,
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { navigate } from '@/lib/router';
import { useAppStore, getStreakDays } from '@/lib/store';
import { StatCard } from '@/components/typing/StatCard';
import { Keyboard } from '@/components/typing/Keyboard';
import PageHero, { HeroChip } from '@/components/typing/PageHero';
import MistakeAnalysis from '@/components/typing/MistakeAnalysis';
import { ProgressBar } from '@/components/typing/StatCard';
import { formatPracticeTime } from '@/lib/typing/calculator';
import { useDark } from '@/hooks/use-dark';
import { ACHIEVEMENTS as ACHIEVEMENT_LIST } from '@/data/achievements';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { TestResult } from '@/lib/typing/types';

/* ------------------------------------------------------------------ */
/* Progress — analytics: trends, weekly activity, history, records,    */
/* heatmap, mistakes                                                   */
/* ------------------------------------------------------------------ */

type SortKey = 'date' | 'wpm' | 'accuracy';

export default function ProgressPage() {
  const progress = useAppStore((s) => s.data.progress);
  const history = useAppStore((s) => s.data.history);
  const dark = useDark();
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortAsc, setSortAsc] = useState(false);

  const completedCount = Object.values(progress.levelStats).filter((s) => s.completed).length;
  const avgWpm = history.length ? history.reduce((a, h) => a + h.wpm, 0) / history.length : 0;
  const avgAccuracy = history.length ? history.reduce((a, h) => a + h.accuracy, 0) / history.length : 0;

  /* chart palette — theme aware */
  const gridColor = dark ? '#243050' : '#e2e8f0';
  const axisColor = dark ? '#3a4a75' : '#cbd5e1';
  const tickColor = dark ? '#8a94a9' : '#64748b';
  const tooltipStyle = {
    borderRadius: 10,
    border: `1px solid ${gridColor}`,
    fontSize: 12,
    backgroundColor: dark ? '#131c30' : '#ffffff',
    color: dark ? '#e6eaf2' : '#0f172a',
    boxShadow: '0 2px 8px rgba(15,23,42,0.10)',
  } as const;

  /* trend data — oldest to newest over the last 30 tests */
  const trendData = useMemo(
    () =>
      [...history]
        .slice(0, 30)
        .reverse()
        .map((h, i) => ({
          name: `#${history.length - Math.min(history.length, 30) + i + 1}`,
          WPM: Math.round(h.wpm),
          Accuracy: Math.round(h.accuracy),
          Consistency: Math.round(h.consistency),
        })),
    [history]
  );

  /* weekly activity — real tests per day over the last 7 days */
  const weekActivity = useMemo(() => {
    const days: { day: string; tests: number; wpm: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const dayTests = history.filter((h) => h.date.slice(0, 10) === key);
      days.push({
        day: d.toLocaleDateString(undefined, { weekday: 'short' }),
        tests: dayTests.length,
        wpm: dayTests.length ? Math.round(dayTests.reduce((a, t) => a + t.wpm, 0) / dayTests.length) : 0,
      });
    }
    return days;
  }, [history]);

  /* level progress bars */
  const levelProgress = useMemo(
    () =>
      Array.from({ length: 10 }).map((_, i) => {
        const id = i + 1;
        const stat = progress.levelStats[id];
        return {
          id,
          name: `Level ${id}`,
          completed: stat?.completed ?? false,
          wpm: stat ? Math.round(stat.bestWpm) : 0,
        };
      }),
    [progress.levelStats]
  );

  const sortedHistory = useMemo(() => {
    const copy = [...history];
    copy.sort((a: TestResult, b: TestResult) => {
      let cmp = 0;
      if (sortKey === 'date') cmp = new Date(a.date).getTime() - new Date(b.date).getTime();
      else if (sortKey === 'wpm') cmp = a.wpm - b.wpm;
      else cmp = a.accuracy - b.accuracy;
      return sortAsc ? cmp : -cmp;
    });
    return copy.slice(0, 50);
  }, [history, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const week = useMemo(() => getStreakDays(progress), [progress]);
  const highestLevel = Object.entries(progress.levelStats)
    .filter(([, s]) => s.completed)
    .map(([id]) => Number(id))
    .reduce((max, id) => Math.max(max, id), 0);

  const records = [
    { icon: Gauge, label: 'Fastest WPM', value: `${Math.round(progress.bestWpm)} WPM` },
    { icon: Target, label: 'Best Accuracy', value: `${Math.round(progress.bestAccuracy)}%` },
    { icon: Activity, label: 'Best Consistency', value: `${progress.bestConsistency}%` },
    { icon: ClipboardList, label: 'Tests Completed', value: `${progress.totalTests}` },
    { icon: Flame, label: 'Longest Streak', value: `${progress.streak.longest} day${progress.streak.longest === 1 ? '' : 's'}` },
    { icon: Layers, label: 'Highest Level', value: highestLevel > 0 ? `Level ${highestLevel}` : '—' },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-6">
      <PageHero
        icon={TrendingUp}
        title="Progress"
        subtitle="Your complete typing analytics — trends, records and the keys that trip you up."
        accent="violet"
        right={
          <div className="flex flex-wrap gap-2">
            <HeroChip icon={ClipboardList} label="Tests done" value={String(progress.totalTests)} />
            <HeroChip
              icon={Flame}
              label="Current streak"
              value={`${progress.streak.current}d`}
            />
          </div>
        }
      />

      {/* empty state */}
      {history.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <span className="flex h-13 w-13 items-center justify-center rounded-xl bg-secondary p-3">
            <KeyboardIcon className="h-6 w-6 text-muted-foreground" />
          </span>
          <div>
            <p className="text-lg font-semibold">No history yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Complete your first typing test to see your statistics.
            </p>
          </div>
          <Button onClick={() => navigate('/practice')} className="gap-2">
            <Dumbbell className="h-4 w-4" /> Start Practice
          </Button>
        </div>
      ) : (
        <>
          {/* top cards */}
          <section className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Summary statistics">
            <StatCard icon={Layers} label="Levels Completed" value={`${completedCount}/10`} iconClassName="bg-primary/10 text-primary" />
            <StatCard icon={Gauge} label="Average WPM" value={String(Math.round(avgWpm))} iconClassName="bg-violet-100 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400" />
            <StatCard icon={Target} label="Average Accuracy" value={`${Math.round(avgAccuracy)}%`} iconClassName="bg-green-100 text-green-600 dark:bg-green-950/50 dark:text-green-400" />
            <StatCard icon={TrendingUp} label="Best WPM" value={String(Math.round(progress.bestWpm))} iconClassName="bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400" />
          </section>

          {/* trends */}
          <section className="mb-4 rounded-xl border border-border bg-card p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Performance trends — last {trendData.length} tests</h2>
              <span className="text-[11px] text-muted-foreground">oldest → newest</span>
            </div>
            <div style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 4, right: 12, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: tickColor }} stroke={axisColor} />
                  <YAxis tick={{ fontSize: 10, fill: tickColor }} stroke={axisColor} domain={[0, 120]} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="WPM" stroke={dark ? '#818cf8' : '#4f46e5'} strokeWidth={2.2} dot={false} />
                  <Line type="monotone" dataKey="Accuracy" stroke={dark ? '#4ade80' : '#16a34a'} strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="Consistency" stroke={dark ? '#a78bfa' : '#8b5cf6'} strokeWidth={1.6} strokeDasharray="5 4" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* weekly activity + level progress */}
          <section className="mb-4 grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <h2 className="mb-3 text-sm font-semibold">Weekly activity</h2>
              <div style={{ height: 180 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weekActivity} margin={{ top: 4, right: 8, left: -22, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 10, fill: tickColor }} stroke={axisColor} />
                    <YAxis tick={{ fontSize: 10, fill: tickColor }} stroke={axisColor} allowDecimals={false} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: dark ? '#1c2740' : '#f1f5f9' }} />
                    <Bar dataKey="tests" name="Tests" fill={dark ? '#818cf8' : '#4f46e5'} radius={[4, 4, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <h2 className="mb-3 text-sm font-semibold">Level progress</h2>
              <div className="space-y-2">
                {levelProgress.map((lv) => (
                  <div key={lv.id} className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        'flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[9px] font-bold',
                        lv.completed
                          ? 'bg-success text-success-foreground'
                          : 'bg-secondary text-muted-foreground'
                      )}
                    >
                      {lv.completed ? '✓' : lv.id}
                    </span>
                    <span className="w-14 shrink-0 text-[11px] font-medium text-muted-foreground">{lv.name}</span>
                    <ProgressBar value={lv.completed ? 100 : 0} className="flex-1" height="h-1.5" />
                    <span className="w-14 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
                      {lv.wpm > 0 ? `${lv.wpm} wpm` : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* records */}
          <section className="mb-4" aria-label="Personal records">
            <h2 className="mb-2.5 flex items-center gap-2 text-base font-bold tracking-tight">
              <Award className="h-4.5 w-4.5 text-amber-500" /> Personal records
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {records.map((r) => (
                <div key={r.label} className="rounded-xl border border-border bg-card p-3 text-center shadow-sm">
                  <r.icon className="mx-auto mb-1.5 h-4.5 w-4.5 text-primary" />
                  <p className="text-base font-bold tabular-nums">{r.value}</p>
                  <p className="text-[10px] font-medium text-muted-foreground">{r.label}</p>
                </div>
              ))}
            </div>
          </section>

          {/* history table */}
          <section className="mb-4 rounded-xl border border-border bg-card shadow-sm" aria-label="Test history">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <HistoryIcon className="h-4 w-4 text-primary" /> History
              </h2>
              <span className="text-[11px] text-muted-foreground">showing {sortedHistory.length} of {history.length}</span>
            </div>
            <div className="thin-scrollbar max-h-96 overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-card text-[10px] uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-semibold">
                      <button type="button" className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => toggleSort('date')}>
                        Date <ArrowUpDown className={cn('h-3 w-3', sortKey === 'date' && 'text-primary')} />
                      </button>
                    </th>
                    <th className="px-2 py-2 font-semibold">Mode</th>
                    <th className="px-2 py-2 font-semibold">Level</th>
                    <th className="px-2 py-2 font-semibold">
                      <button type="button" className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => toggleSort('wpm')}>
                        WPM <ArrowUpDown className={cn('h-3 w-3', sortKey === 'wpm' && 'text-primary')} />
                      </button>
                    </th>
                    <th className="px-2 py-2 font-semibold">
                      <button type="button" className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => toggleSort('accuracy')}>
                        Accuracy <ArrowUpDown className={cn('h-3 w-3', sortKey === 'accuracy' && 'text-primary')} />
                      </button>
                    </th>
                    <th className="px-2 py-2 font-semibold">Errors</th>
                    <th className="px-4 py-2 text-right font-semibold">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedHistory.map((h) => (
                    <tr key={h.id} className="border-t border-border/70 hover:bg-secondary/40">
                      <td className="whitespace-nowrap px-4 py-2 text-xs text-muted-foreground">
                        {new Date(h.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}{' '}
                        {new Date(h.date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-2 py-2">
                        <span className="rounded bg-secondary px-1.5 py-0.5 text-[11px] font-medium capitalize">{h.mode}</span>
                      </td>
                      <td className="px-2 py-2 text-xs">{h.level != null ? `Lv ${h.level}` : '—'}</td>
                      <td className="px-2 py-2 font-bold tabular-nums">{Math.round(h.wpm)}</td>
                      <td className="px-2 py-2 tabular-nums">
                        <span className={cn('font-semibold', h.accuracy >= 95 ? 'text-success' : h.accuracy >= 85 ? 'text-foreground' : 'text-warning')}>
                          {Math.round(h.accuracy)}%
                        </span>
                      </td>
                      <td className="px-2 py-2 tabular-nums text-muted-foreground">{h.errors}</td>
                      <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums text-muted-foreground">{h.time}s</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* mistakes + heatmap */}
          <section className="grid gap-4 lg:grid-cols-2">
            <div>
              <h2 className="mb-2.5 text-base font-bold tracking-tight">Mistake analysis</h2>
              <MistakeAnalysis keyMistakes={progress.keyMistakes} wordMistakes={progress.wordMistakes} />
            </div>
            <div>
              <h2 className="mb-2.5 flex items-center justify-between text-base font-bold tracking-tight">
                <span className="flex items-center gap-2">
                  <KeyboardIcon className="h-4.5 w-4.5 text-primary" /> Keyboard heatmap
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1.5 text-xs"
                  onClick={() => navigate('/typing?mode=challenge&category=difficult')}
                >
                  <Dumbbell className="h-3 w-3" /> Train weak keys
                </Button>
              </h2>
              <Keyboard mode="heatmap" heatmap={progress.keyHeatmap} />
              <p className="mt-2.5 text-xs text-muted-foreground">
                Keys glow red where most of your mistakes happen, based on every keystroke you have ever recorded.
              </p>
            </div>
          </section>

          {/* weekly streak */}
          <section className="mt-4 rounded-xl border border-border bg-card p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Flame className="h-4 w-4 text-amber-500" /> Practice week
              </h2>
              <span className="text-[11px] text-muted-foreground">
                Total practice: {formatPracticeTime(progress.totalTime)}
              </span>
            </div>
            <div className="grid max-w-md grid-cols-7 gap-2">
              {week.map((d) => (
                <div key={d.key} className="flex flex-col items-center gap-1.5">
                  <span
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-full border text-xs font-semibold',
                      d.practiced
                        ? 'border-transparent bg-gradient-to-br from-amber-400 to-orange-500 text-white'
                        : d.isToday
                          ? 'border-primary/50 text-primary'
                          : 'border-border text-muted-foreground',
                      d.isFuture && 'opacity-40'
                    )}
                  >
                    {d.practiced ? '✓' : d.isFuture ? '' : '○'}
                  </span>
                  <span className="text-[10px] font-medium text-muted-foreground">{d.label}</span>
                </div>
              ))}
            </div>
          </section>

          {/* achievements */}
          <AchievementsSection />
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Achievements — all cards with locked/unlocked states                */
/* ------------------------------------------------------------------ */

const ACHIEVEMENT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Footprints: Dumbbell,
  Zap: TrendingUp,
  Rocket: Layers,
  Target,
  Flame,
  GraduationCap: ClipboardList,
  Activity,
  Trophy: Award,
  Crown: Award,
};

function AchievementsSection() {
  const progress = useAppStore((s) => s.data.progress);
  const unlockedCount = Object.keys(progress.unlockedAchievements).length;
  return (
    <section className="mt-4" aria-label="Achievements">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-bold tracking-tight">
          <Award className="h-4.5 w-4.5 text-amber-500" /> Achievements
        </h2>
        <span className="text-[11px] font-medium text-muted-foreground">
          {unlockedCount}/{ACHIEVEMENT_LIST.length} unlocked
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENT_LIST.map((a) => {
          const unlocked = Boolean(progress.unlockedAchievements[a.id]);
          const Icon = ACHIEVEMENT_ICONS[a.icon] ?? Award;
          const unlockedAt = progress.unlockedAchievements[a.id];
          return (
            <div
              key={a.id}
              className={cn(
                'rounded-xl border p-3.5 shadow-sm transition-all',
                unlocked
                  ? 'border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 dark:border-amber-800 dark:from-amber-950/30 dark:to-orange-950/20'
                  : 'border-border bg-card opacity-70'
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                    unlocked ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm' : 'bg-secondary text-muted-foreground'
                  )}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <p className={cn('truncate text-sm font-bold', unlocked && 'text-amber-700 dark:text-amber-400')}>
                    {a.name}
                  </p>
                  <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{a.description}</p>
                  {unlocked && unlockedAt && (
                    <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-500">
                      Unlocked {new Date(unlockedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
