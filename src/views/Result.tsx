'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  PartyPopper,
  Gauge,
  Target,
  AlertTriangle,
  Timer as TimerIcon,
  Type,
  Activity,
  TrendingUp,
  TrendingDown,
  RotateCcw,
  ArrowRight,
  LayoutGrid,
  Award,
  Printer,
  Download,
  X,
  Zap,
  Dumbbell,
  Medal,
} from 'lucide-react';
import { navigate } from '@/lib/router';
import { useAppStore } from '@/lib/store';
import { formatTime } from '@/lib/typing/calculator';
import { WpmChart } from '@/components/typing/WpmChart';
import { SoundToggle } from '@/components/typing/Navbar';
import { Button } from '@/components/ui/button';
import { ACHIEVEMENTS } from '@/data/achievements';
import type { SpeedSample } from '@/lib/typing/types';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Result — celebration summary + printable/downloadable certificate   */
/* ------------------------------------------------------------------ */

interface SessionReport {
  samples: SpeedSample[];
  keyMistakes: Record<string, number>;
  wordMistakes: Record<string, number>;
  keyStats: Record<string, { hits: number; errors: number }>;
  prevBest: number;
  unlocked: string[];
  reason: 'completed' | 'time';
}

interface Props {
  params: URLSearchParams;
}

/* animated number that counts up from 0 (skipped for reduced motion) */
function useCountUp(target: number, animate: boolean, duration = 800): number {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!animate) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, animate, duration]);
  return animate ? v : target;
}

function wpmTier(wpm: number): { label: string; className: string } {
  if (wpm >= 90)
    return { label: 'Pro Typist', className: 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300' };
  if (wpm >= 70)
    return { label: 'Fast', className: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300' };
  if (wpm >= 50)
    return { label: 'Good', className: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' };
  if (wpm >= 30)
    return { label: 'Steady', className: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300' };
  return { label: 'Getting Started', className: 'border-border bg-secondary text-muted-foreground' };
}

function modeChipOf(mode: string, level: number | null): string {
  switch (mode) {
    case 'level': return `Level ${level ?? 1}`;
    case 'quick': return 'Quick Sprint';
    case 'paragraph': return 'Paragraph';
    case 'words': return 'Words';
    case 'accuracy': return 'Accuracy';
    case 'speed': return 'Speed';
    case 'challenge': return 'Challenge';
    case 'adaptive': return 'Adaptive';
    case 'daily': return 'Daily Challenge';
    default: return 'Typing Test';
  }
}

export default function Result({ params }: Props) {
  const id = params.get('id') ?? '';
  const history = useAppStore((s) => s.data.history);
  const progress = useAppStore((s) => s.data.progress);
  const reducedMotion = useAppStore((s) => s.data.settings.reducedMotion);

  const result = useMemo(() => history.find((h) => h.id === id), [history, id]);

  /* sessionStorage is read lazily; the page remounts per id via route key */
  const [report] = useState<SessionReport | null>(() => {
    try {
      if (typeof window === 'undefined') return null;
      const raw = window.sessionStorage.getItem(`typemaster:report:${id}`);
      return raw ? (JSON.parse(raw) as SessionReport) : null;
    } catch {
      return null;
    }
  });

  /* certificate state */
  const [showCert, setShowCert] = useState(false);
  const [certName, setCertName] = useState(() => {
    try {
      return localStorage.getItem('typemaster:cert-name') ?? '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      if (certName) localStorage.setItem('typemaster:cert-name', certName);
    } catch {
      /* ignore */
    }
  }, [certName]);

  /* certificate print plumbing: A4 landscape @page + body print class */
  useEffect(() => {
    if (!showCert) return;
    document.body.classList.add('certificate-open');
    const style = document.createElement('style');
    style.id = 'certificate-page-style';
    style.textContent = '@page { size: A4 landscape; margin: 0; }';
    document.head.appendChild(style);
    return () => {
      document.body.classList.remove('certificate-open');
      document.getElementById('certificate-page-style')?.remove();
    };
  }, [showCert]);

  /* top mistake keys — compact insight */
  const topMistakes = useMemo(() => {
    if (!report?.keyMistakes) return [];
    return Object.entries(report.keyMistakes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [report]);

  /* count-up numbers — hooks must run before any early return */
  const shownWpm = useCountUp(Math.round(result?.wpm ?? 0), !reducedMotion);
  const shownAcc = useCountUp(Math.round(result?.accuracy ?? 0), !reducedMotion, 600);

  if (!result) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-lg font-semibold">Result not found</p>
        <p className="text-sm text-muted-foreground">
          This test result is no longer available. It may have been completed in a previous session.
        </p>
        <Button onClick={() => navigate('/practice')}>Back to Practice</Button>
      </div>
    );
  }

  /* Special TYPEMASTER COMPLETE screen after finishing level 10 */
  const justMastered =
    result.mode === 'level' && result.level === 10 && result.accuracy >= 60 && report?.reason === 'completed';

  if (justMastered && report) {
    const avgW = history.length ? history.reduce((a, h) => a + h.wpm, 0) / history.length : 0;
    const avgA = history.length ? history.reduce((a, h) => a + h.accuracy, 0) / history.length : 0;
    return (
      <div className="relative mx-auto flex min-h-dvh max-w-4xl flex-col justify-center px-4 py-8 sm:px-6">
        <div className="result-in rounded-2xl border border-amber-200 bg-gradient-to-b from-amber-50 to-card p-6 text-center shadow-sm dark:border-amber-800 dark:from-amber-950/30">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-3xl shadow-lg shadow-amber-200 dark:shadow-none">
            🏆
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">TYPEMASTER COMPLETE</h1>
          <p className="mt-1 text-sm text-muted-foreground">You completed all 10 levels.</p>

          <dl className="mx-auto mt-6 grid max-w-2xl grid-cols-2 gap-2.5 sm:grid-cols-4">
            <CompleteStat label="Total Tests" value={String(progress.totalTests)} />
            <CompleteStat label="Best WPM" value={String(Math.round(progress.bestWpm))} accent />
            <CompleteStat label="Avg WPM" value={String(Math.round(avgW))} />
            <CompleteStat label="Best Accuracy" value={`${Math.round(progress.bestAccuracy)}%`} success />
            <CompleteStat label="Avg Accuracy" value={`${Math.round(avgA)}%`} />
            <CompleteStat label="Practice Time" value={`${Math.round(progress.totalTime / 60)} min`} />
            <div className="col-span-2 rounded-xl border border-border bg-card p-3">
              <dt className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Achievements</dt>
              <dd className="mt-0.5 text-xl font-extrabold text-amber-600 tabular-nums">
                {Object.keys(progress.unlockedAchievements).length} / {ACHIEVEMENTS.length}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Button onClick={() => setShowCert(true)} className="gap-2">
              <Printer className="h-4 w-4" /> Print Certificate
            </Button>
            <Button variant="outline" onClick={() => navigate('/typing?mode=level&level=10')} className="gap-2">
              <RotateCcw className="h-4 w-4" /> Practice Again
            </Button>
            <Button variant="outline" onClick={() => navigate('/progress')} className="gap-2">
              <LayoutGrid className="h-4 w-4" /> View Progress
            </Button>
          </div>
        </div>
        <CertificateOverlay
          open={showCert}
          onClose={() => setShowCert(false)}
          certName={certName}
          setCertName={setCertName}
          label="TypeMaster — All 10 Levels Mastered"
          wpm={Math.round(result.wpm)}
          accuracy={Math.round(result.accuracy)}
          consistency={result.consistency}
          date={new Date(result.date)}
          resultId={result.id}
        />
      </div>
    );
  }

  const prevBest = report?.prevBest ?? 0;
  const isPersonalBest = result.wpm > 0 && result.wpm >= prevBest;
  const delta = Math.round(result.wpm - prevBest);

  const nextLevel =
    result.mode === 'level' && result.level != null && result.level < 10 && result.accuracy >= 60
      ? result.level + 1
      : null;
  const retryHref =
    result.mode === 'level' && result.level != null
      ? `/typing?mode=level&level=${result.level}`
      : result.mode === 'daily' && result.challengeId
        ? `/typing?mode=daily&challenge=${result.challengeId}`
        : '/typing?mode=paragraph';

  const unlockedAchievements = (report?.unlocked ?? [])
    .map((aid) => ACHIEVEMENTS.find((a) => a.id === aid))
    .filter(Boolean);

  const hasSamples = (report?.samples?.length ?? 0) > 2;
  const tier = wpmTier(Math.round(result.wpm));

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col justify-center px-4 py-6 sm:px-6">
      {/* header — single compact row with brand gradient tile + mode chip */}
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-violet-500 text-white shadow-[0_6px_16px_-6px] shadow-primary/70">
          <PartyPopper className="h-5.5 w-5.5" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-lg font-extrabold tracking-tight sm:text-xl">Test Complete!</h1>
            <span className="hidden shrink-0 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary sm:inline-block">
              {modeChipOf(result.mode, result.level)}
            </span>
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {result.label ?? 'Typing test'} · {new Date(result.date).toLocaleString()}
          </p>
        </div>
        {isPersonalBest ? (
          <span className="ml-auto hidden shrink-0 items-center gap-1.5 rounded-full border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 px-3 py-1.5 text-xs font-semibold text-amber-700 sm:inline-flex dark:border-amber-800 dark:from-amber-950/40 dark:to-orange-950/40 dark:text-amber-400">
            <Medal className="h-3.5 w-3.5" />
            {delta > 0 ? `New best! +${delta} WPM` : 'Personal best'}
          </span>
        ) : prevBest > 0 ? (
          <span className="ml-auto hidden shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground sm:inline-flex">
            {delta >= 0 ? <TrendingUp className="h-3.5 w-3.5 text-success" /> : <TrendingDown className="h-3.5 w-3.5" />}
            {Math.abs(delta)} WPM {delta >= 0 ? 'vs' : 'below'} best ({Math.round(prevBest)})
          </span>
        ) : null}
      </div>

      {/* hero numbers + stat grid */}
      <div className="grid gap-3 sm:grid-cols-[210px_1fr]">
        <div className="result-in flex flex-row items-center justify-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:flex-col sm:gap-1">
          <Gauge className="h-5 w-5 text-primary" />
          <p className="text-6xl font-extrabold leading-none tracking-tight text-primary tabular-nums">
            {shownWpm}
          </p>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Words / Minute</p>
          <span className={cn('rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide', tier.className)}>
            {tier.label}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <ResultStat icon={Target} label="Accuracy" value={`${shownAcc}%`} accent delay={60} animate={!reducedMotion} final={Math.round(result.accuracy)} suffix="%" />
          <ResultStat icon={TimerIcon} label="Time" value={formatTime(result.time)} delay={120} animate={false} final={0} />
          <ResultStat icon={AlertTriangle} label="Errors" value={String(result.errors)} warn={result.errors > 0} delay={180} animate={false} final={0} />
          <ResultStat icon={Type} label="Characters" value={String(result.characters)} delay={240} animate={false} final={0} />
          <ResultStat icon={Type} label="Correct" value={String(result.correctChars)} delay={300} animate={false} final={0} />
          <ResultStat icon={Activity} label="Consistency" value={`${result.consistency}%`} delay={360} animate={false} final={0} />
        </div>
      </div>

      {/* compact insights — speed chart + top mistake keys */}
      <div className="result-in mt-3 grid gap-3 lg:grid-cols-2" style={{ animationDelay: '160ms' }}>
        {hasSamples ? (
          <div className="rounded-xl border border-border bg-card p-3.5 shadow-sm">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-xs font-semibold">Speed over time</h2>
              <span className="text-[11px] text-muted-foreground">{result.consistency}% consistent</span>
            </div>
            <WpmChart samples={report?.samples ?? []} height={108} className="w-full" />
          </div>
        ) : (
          <div className="flex items-center justify-center rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            Run a slightly longer test to see your speed curve here.
          </div>
        )}

        <div className="rounded-xl border border-border bg-card p-3.5 shadow-sm">
          {topMistakes.length > 0 ? (
            <>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-xs font-semibold">Keys to watch</h2>
                <button
                  type="button"
                  onClick={() => navigate('/typing?mode=challenge&category=difficult')}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                >
                  <Dumbbell className="h-3 w-3" /> Train weak keys
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {topMistakes.map(([key, count]) => (
                  <span
                    key={key}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 px-2 py-1"
                  >
                    <kbd className="flex h-6 min-w-6 items-center justify-center rounded-md border border-destructive/40 bg-card px-1.5 font-mono text-xs font-bold text-destructive">
                      {key === ' ' ? 'Space' : key}
                    </kbd>
                    <span className="text-xs font-semibold text-destructive tabular-nums">×{count}</span>
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-1 py-1.5 text-center">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-success">
                <Target className="h-4 w-4" /> Flawless run — zero key mistakes!
              </p>
              <p className="text-xs text-muted-foreground">Perfect accuracy across every keystroke.</p>
            </div>
          )}
        </div>
      </div>

      {/* unlocked achievements */}
      {unlockedAchievements.length > 0 && (
        <div className="result-in mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 dark:border-amber-800 dark:bg-amber-950/30" style={{ animationDelay: '240ms' }}>
          <span className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400">
            <Award className="h-3.5 w-3.5" /> Unlocked:
          </span>
          {unlockedAchievements.map(
            (a) =>
              a && (
                <span
                  key={a.id}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-amber-700 shadow-sm dark:bg-amber-900/40 dark:text-amber-300"
                >
                  <Zap className="h-3 w-3" /> {a.name}
                </span>
              )
          )}
        </div>
      )}

      {/* actions */}
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-center">
        <Button variant="outline" onClick={() => navigate(retryHref)} className="gap-2">
          <RotateCcw className="h-4 w-4" /> Try Again
        </Button>
        {nextLevel && (
          <Button onClick={() => navigate(`/typing?mode=level&level=${nextLevel}`)} className="gap-2">
            Next Level <ArrowRight className="h-4 w-4" />
          </Button>
        )}
        <Button variant="outline" onClick={() => setShowCert(true)} className="gap-2">
          <Printer className="h-4 w-4" /> Certificate
        </Button>
        <Button variant="ghost" onClick={() => navigate('/')} className="gap-2">
          <LayoutGrid className="h-4 w-4" /> Dashboard
        </Button>
        <span className="hidden h-9 w-9 items-center justify-center rounded-lg border border-border bg-card sm:inline-flex" title="Toggle sound">
          <SoundToggle className="h-7 w-7" />
        </span>
      </div>

      {/* printable / downloadable certificate overlay */}
      <CertificateOverlay
        open={showCert}
        onClose={() => setShowCert(false)}
        certName={certName}
        setCertName={setCertName}
        label={result.label ?? 'Typing Test'}
        wpm={Math.round(result.wpm)}
        accuracy={Math.round(result.accuracy)}
        consistency={result.consistency}
        date={new Date(result.date)}
        resultId={result.id}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Certificate — ornate A4 landscape sheet + print + PNG download      */
/* ------------------------------------------------------------------ */

function CornerOrn({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <path d="M52 5 H22 Q5 5 5 22 V52" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M52 12 H26 Q12 12 12 26 V52" stroke="currentColor" strokeWidth="1" opacity="0.55" strokeLinecap="round" />
      <rect x="2" y="2" width="7" height="7" transform="rotate(45 5.5 5.5)" fill="currentColor" />
    </svg>
  );
}

function GoldSeal() {
  return (
    <div className="relative flex h-14 w-14 flex-col items-center justify-center sm:h-[4.5rem] sm:w-[4.5rem]">
      {/* ribbon tails */}
      <span aria-hidden className="absolute -bottom-3 left-1/2 h-6 w-4 -translate-x-[85%] -rotate-[14deg] bg-rose-500 shadow-sm [clip-path:polygon(0_0,100%_0,100%_100%,50%_72%,0_100%)]" />
      <span aria-hidden className="absolute -bottom-3 left-1/2 h-6 w-4 -translate-x-[15%] rotate-[14deg] bg-indigo-500 shadow-sm [clip-path:polygon(0_0,100%_0,100%_100%,50%_72%,0_100%)]" />
      {/* gold disc */}
      <span aria-hidden className="absolute inset-0 rounded-full bg-gradient-to-br from-amber-300 via-amber-500 to-amber-600 shadow-md" />
      <span aria-hidden className="absolute inset-[3px] rounded-full border border-amber-100/90" />
      <span aria-hidden className="absolute inset-[7px] rounded-full border border-dashed border-amber-200/70" />
      <Zap className="relative h-5 w-5 fill-white text-white drop-shadow-sm sm:h-6 sm:w-6" />
      <span className="relative mt-0.5 text-[5px] font-black uppercase tracking-[0.22em] text-amber-50 sm:text-[6px]">
        Certified
      </span>
    </div>
  );
}

function CertificateOverlay({
  open,
  onClose,
  certName,
  setCertName,
  label,
  wpm,
  accuracy,
  consistency,
  date,
  resultId,
}: {
  open: boolean;
  onClose: () => void;
  certName: string;
  setCertName: (v: string) => void;
  label: string;
  wpm: number;
  accuracy: number;
  consistency: number;
  date: Date;
  resultId: string;
}) {
  if (!open) return null;
  const certId = `TM-${date.toISOString().slice(0, 10).replace(/-/g, '')}-${(resultId || '0000').replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || '0000'}`;
  /* portal to <body> — immune to transformed ancestors, prints cleanly */
  return createPortal(
    <div
      className="certificate-overlay fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3 overflow-auto bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Typing certificate"
    >
      {/* toolbar (screen only) */}
      <div className="no-print flex w-full max-w-[880px] flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-white/90">
          Enter your name, then print or download — formatted for A4 landscape.
        </p>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => window.print()}
            className="gap-1.5 bg-white text-slate-900 hover:bg-slate-100"
          >
            <Printer className="h-3.5 w-3.5" /> Print
          </Button>
          <Button
            size="sm"
            onClick={() => {
              try {
                downloadCertificatePng({ certName, label, wpm, accuracy, consistency, date, certId });
              } catch {
                /* download failures are non-fatal */
              }
            }}
            className="gap-1.5 bg-gradient-to-r from-amber-400 to-amber-500 text-amber-950 hover:brightness-105"
          >
            <Download className="h-3.5 w-3.5" /> Download PNG
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onClose}
            className="gap-1.5 border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" /> Close
          </Button>
        </div>
      </div>

      {/* the sheet — always paper-white, even in dark mode */}
      <div className="certificate-sheet aspect-[297/210] w-full max-w-[880px] shrink-0 overflow-hidden rounded-xl bg-[#FFFEF9] p-2.5 text-slate-900 shadow-2xl">
        <div className="relative h-full w-full rounded-lg bg-gradient-to-br from-amber-300 via-indigo-200 to-amber-300 p-[3px]">
          <div className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-[5px] border border-indigo-100/80 bg-[#FFFEF9] px-6 py-4 text-center sm:px-10 sm:py-5">
            {/* corner ornaments */}
            <CornerOrn className="absolute left-2 top-2 h-8 w-8 text-amber-500/80 sm:h-10 sm:w-10" />
            <CornerOrn className="absolute right-2 top-2 h-8 w-8 -scale-x-100 text-amber-500/80 sm:h-10 sm:w-10" />
            <CornerOrn className="absolute bottom-2 left-2 h-8 w-8 -scale-y-100 text-amber-500/80 sm:h-10 sm:w-10" />
            <CornerOrn className="absolute bottom-2 right-2 h-8 w-8 -scale-100 text-amber-500/80 sm:h-10 sm:w-10" />

            {/* soft corner glows + center watermark */}
            <div className="pointer-events-none absolute -left-10 -top-10 h-32 w-32 rounded-full bg-indigo-100/70 blur-xl" aria-hidden />
            <div className="pointer-events-none absolute -bottom-10 -right-10 h-32 w-32 rounded-full bg-amber-100/70 blur-xl" aria-hidden />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
              <span className="-rotate-12 select-none whitespace-nowrap font-serif text-5xl font-black uppercase tracking-[0.18em] text-indigo-950/[0.04] sm:text-7xl">
                TypeMaster
              </span>
            </div>

            {/* header */}
            <div className="relative flex w-full items-center justify-center gap-3">
              <span aria-hidden className="h-px w-14 bg-gradient-to-r from-transparent to-amber-400 sm:w-24" />
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-500 text-white shadow sm:h-9 sm:w-9">
                <Zap className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
              </span>
              <span className="text-[11px] font-black uppercase tracking-[0.3em] text-indigo-800 sm:text-sm">
                TypeMaster Academy
              </span>
              <span aria-hidden className="h-px w-14 bg-gradient-to-l from-transparent to-amber-400 sm:w-24" />
            </div>

            <div className="relative">
              <h2 className="font-serif text-xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Certificate of Achievement
              </h2>
              <div className="mt-1 flex items-center justify-center gap-2" aria-hidden>
                <span className="h-px w-10 bg-amber-400" />
                <span className="h-1.5 w-1.5 rotate-45 bg-amber-500" />
                <span className="h-px w-10 bg-amber-400" />
              </div>
              <p className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.28em] text-slate-500 sm:text-xs">
                This certificate is proudly presented to
              </p>
              <input
                value={certName}
                onChange={(e) => setCertName(e.target.value)}
                placeholder="Type your name"
                aria-label="Your name on the certificate"
                className="mt-1.5 w-full max-w-md border-b-2 border-amber-300 bg-transparent text-center font-serif text-xl font-semibold italic text-indigo-900 placeholder:text-slate-300 focus:border-indigo-500 focus:outline-none sm:mt-2 sm:text-3xl"
              />
              <p className="mx-auto mt-1.5 max-w-lg text-[11px] text-slate-600 sm:mt-2 sm:text-sm">
                for outstanding typing performance in <b className="text-slate-900">{label}</b>.
              </p>
            </div>

            {/* stats */}
            <div className="relative grid w-full max-w-xl grid-cols-4 divide-x divide-slate-200">
              <CertStat value={String(wpm)} unit="WPM" />
              <CertStat value={`${accuracy}%`} unit="Accuracy" />
              <CertStat value={`${consistency}%`} unit="Consistency" />
              <CertStat
                value={date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                unit="Date"
                small
              />
            </div>

            {/* footer — signatures + seal */}
            <div className="relative grid w-full max-w-xl grid-cols-[1fr_auto_1fr] items-end gap-3">
              <div className="text-left">
                <p className="font-serif text-sm italic text-slate-600 sm:text-lg" style={{ fontFamily: '"Segoe Script","Brush Script MT",cursive' }}>
                  M. Typewell
                </p>
                <div className="border-t border-slate-400 pt-1 text-[8px] font-medium uppercase tracking-[0.2em] text-slate-500 sm:text-[10px]">
                  Director of Typing
                </div>
              </div>
              <GoldSeal />
              <div className="text-right">
                <p className="font-serif text-sm italic text-slate-600 sm:text-lg" style={{ fontFamily: '"Segoe Script","Brush Script MT",cursive' }}>
                  TypeMaster
                </p>
                <div className="border-t border-slate-400 pt-1 text-[8px] font-medium uppercase tracking-[0.2em] text-slate-500 sm:text-[10px]">
                  TypeMaster Academy
                </div>
              </div>
            </div>

            <p className="relative text-[7px] font-medium tracking-[0.14em] text-slate-400 sm:text-[9px]">
              Certificate ID {certId} · Issued by TypeMaster Academy · {date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ------------------------------------------------------------------ */
/* Canvas PNG export — matches the on-screen sheet at print quality    */
/* ------------------------------------------------------------------ */

function downloadCertificatePng(opts: {
  certName: string;
  label: string;
  wpm: number;
  accuracy: number;
  consistency: number;
  date: Date;
  certId: string;
}): void {
  const W = 3508;
  const H = 2480; // A4 landscape @300dpi
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  if (!c) return;

  const SERIF = 'Georgia, "Times New Roman", serif';
  const SCRIPT = '"Segoe Script", "Brush Script MT", cursive';
  const cx = W / 2;
  const ctx2 = c as CanvasRenderingContext2D & { letterSpacing?: string };
  const setSpacing = (v: string) => {
    try {
      ctx2.letterSpacing = v;
    } catch {
      /* older engines */
    }
  };

  /* paper */
  c.fillStyle = '#FFFEF9';
  c.fillRect(0, 0, W, H);

  /* outer gold gradient frame */
  const gold = c.createLinearGradient(0, 0, W, H);
  gold.addColorStop(0, '#D3A84C');
  gold.addColorStop(0.5, '#F3D588');
  gold.addColorStop(1, '#B98A2E');
  c.strokeStyle = gold;
  c.lineWidth = 18;
  c.strokeRect(64, 64, W - 128, H - 128);
  c.strokeStyle = '#C9A44B';
  c.lineWidth = 3;
  c.strokeRect(100, 100, W - 200, H - 200);
  /* inner indigo hairline */
  c.strokeStyle = '#C7D2FE';
  c.lineWidth = 4;
  c.strokeRect(140, 140, W - 280, H - 280);

  /* corner ornaments (double arc + diamond), mirroring the UI corners */
  const corner = (sx: number, sy: number) => {
    c.save();
    c.translate(sx < 0 ? W - 170 : 170, sy < 0 ? H - 170 : 170);
    c.scale(sx, sy);
    c.strokeStyle = '#D9A93F';
    c.lineWidth = 8;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(120, 0);
    c.lineTo(40, 0);
    c.quadraticCurveTo(0, 0, 0, 40);
    c.lineTo(0, 120);
    c.stroke();
    c.lineWidth = 3;
    c.globalAlpha = 0.55;
    c.beginPath();
    c.moveTo(120, 22);
    c.lineTo(52, 22);
    c.quadraticCurveTo(22, 22, 22, 52);
    c.lineTo(22, 120);
    c.stroke();
    c.globalAlpha = 1;
    c.fillStyle = '#D9A93F';
    c.beginPath();
    c.moveTo(0, -26);
    c.lineTo(14, -12);
    c.lineTo(0, 2);
    c.lineTo(-14, -12);
    c.closePath();
    c.fill();
    c.restore();
  };
  corner(1, 1);
  corner(-1, 1);
  corner(1, -1);
  corner(-1, -1);

  /* watermark */
  c.save();
  c.translate(cx, H / 2 + 60);
  c.rotate((-12 * Math.PI) / 180);
  c.font = `900 330px ${SERIF}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = 'rgba(30, 27, 75, 0.045)';
  c.fillText('TYPEMASTER', 0, 0);
  c.restore();

  /* header — rules + tile + wordmark */
  const headY = 320;
  c.strokeStyle = '#D9A93F';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(620, headY);
  c.lineTo(cx - 420, headY);
  c.moveTo(cx + 420, headY);
  c.lineTo(W - 620, headY);
  c.stroke();
  const tile = c.createLinearGradient(cx - 70, headY - 70, cx + 70, headY + 70);
  tile.addColorStop(0, '#4F46E5');
  tile.addColorStop(1, '#8B5CF6');
  c.fillStyle = tile;
  c.beginPath();
  c.roundRect(cx - 70, headY - 70, 140, 140, 28);
  c.fill();
  bolt(c, cx - 38, headY - 52, 76, '#FFFFFF');
  c.fillStyle = '#3730A3';
  c.font = `900 66px ${SERIF}`;
  setSpacing('26px');
  c.fillText('TYPEMASTER ACADEMY', cx + 10, headY + 190);
  setSpacing('0px');

  /* title */
  c.fillStyle = '#0F172A';
  c.font = `700 150px ${SERIF}`;
  c.fillText('Certificate of Achievement', cx, 640);
  /* gold ornament under the title */
  c.strokeStyle = '#D9A93F';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(cx - 260, 706);
  c.lineTo(cx - 36, 706);
  c.moveTo(cx + 36, 706);
  c.lineTo(cx + 260, 706);
  c.stroke();
  c.fillStyle = '#D9A93F';
  c.save();
  c.translate(cx, 706);
  c.rotate(Math.PI / 4);
  c.fillRect(-14, -14, 28, 28);
  c.restore();

  /* presented-to + name */
  c.fillStyle = '#64748B';
  c.font = `600 52px ${SERIF}`;
  setSpacing('14px');
  c.fillText('THIS CERTIFICATE IS PROUDLY PRESENTED TO', cx, 810);
  setSpacing('0px');
  const hasName = opts.certName.trim().length > 0;
  c.fillStyle = hasName ? '#3730A3' : '#CBD5E1';
  c.font = `italic 700 130px ${SCRIPT}`;
  c.fillText(hasName ? opts.certName.trim() : 'Your Name', cx, 980);
  const underline = c.createLinearGradient(cx - 900, 0, cx + 900, 0);
  underline.addColorStop(0, '#F3D588');
  underline.addColorStop(0.5, '#B45309');
  underline.addColorStop(1, '#F3D588');
  c.strokeStyle = underline;
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(cx - 900, 1046);
  c.lineTo(cx + 900, 1046);
  c.stroke();

  /* body line (auto-wrapped) */
  c.fillStyle = '#475569';
  c.font = `400 58px ${SERIF}`;
  const body = `for outstanding typing performance in ${opts.label}.`;
  const lines = wrapText(c, body, 2300);
  lines.forEach((ln, i) => c.fillText(ln, cx, 1180 + i * 78));

  /* stats */
  const statsY = 1420;
  const stats: { v: string; u: string }[] = [
    { v: String(opts.wpm), u: 'WPM' },
    { v: `${opts.accuracy}%`, u: 'ACCURACY' },
    { v: `${opts.consistency}%`, u: 'CONSISTENCY' },
    {
      v: opts.date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
      u: 'DATE',
    },
  ];
  const colW = 620;
  stats.forEach((s, i) => {
    const x = cx + (i - 1.5) * colW;
    c.fillStyle = '#0F172A';
    c.font = `700 108px ${SERIF}`;
    c.fillText(s.v, x, statsY);
    c.fillStyle = '#94A3B8';
    c.font = `600 42px ${SERIF}`;
    setSpacing('10px');
    c.fillText(s.u, x, statsY + 76);
    setSpacing('0px');
    if (i < 3) {
      c.strokeStyle = '#E2E8F0';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(cx + (i - 1) * colW + colW / 2, statsY - 130);
      c.lineTo(cx + (i - 1) * colW + colW / 2, statsY + 100);
      c.stroke();
    }
  });

  /* signatures + seal */
  const footY = 1900;
  c.fillStyle = '#334155';
  c.font = `italic 600 88px ${SCRIPT}`;
  c.fillText('M. Typewell', cx - 880, footY);
  c.fillText('TypeMaster', cx + 880, footY);
  c.strokeStyle = '#94A3B8';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(cx - 1290, footY + 46);
  c.lineTo(cx - 470, footY + 46);
  c.moveTo(cx + 470, footY + 46);
  c.lineTo(cx + 1290, footY + 46);
  c.stroke();
  c.fillStyle = '#64748B';
  c.font = `600 40px ${SERIF}`;
  setSpacing('8px');
  c.fillText('DIRECTOR OF TYPING', cx - 880, footY + 116);
  c.fillText('TYPEMASTER ACADEMY', cx + 880, footY + 116);
  setSpacing('0px');

  /* gold seal */
  const sealX = cx;
  const sealY = footY - 10;
  /* ribbons */
  const ribbon = (angle: number, color: string) => {
    c.save();
    c.translate(sealX, sealY);
    c.rotate(angle);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-46, 60);
    c.lineTo(46, 60);
    c.lineTo(46, 210);
    c.lineTo(0, 168);
    c.lineTo(-46, 210);
    c.closePath();
    c.fill();
    c.restore();
  };
  ribbon(-0.22, '#E11D48');
  ribbon(0.22, '#6366F1');
  const disc = c.createRadialGradient(sealX - 40, sealY - 40, 30, sealX, sealY, 150);
  disc.addColorStop(0, '#FCD34D');
  disc.addColorStop(1, '#B45309');
  c.fillStyle = disc;
  c.beginPath();
  c.arc(sealX, sealY, 150, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(255,251,235,0.95)';
  c.lineWidth = 5;
  c.beginPath();
  c.arc(sealX, sealY, 132, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([10, 12]);
  c.lineWidth = 3;
  c.beginPath();
  c.arc(sealX, sealY, 112, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([]);
  bolt(c, sealX - 30, sealY - 52, 60, '#FFFFFF');
  c.fillStyle = '#FEF3C7';
  c.font = `900 26px ${SERIF}`;
  setSpacing('6px');
  c.fillText('CERTIFIED', sealX, sealY + 62);
  setSpacing('0px');

  /* cert id */
  c.fillStyle = '#94A3B8';
  c.font = `500 38px ${SERIF}`;
  setSpacing('4px');
  c.fillText(`CERTIFICATE ID ${opts.certId} · ISSUED BY TYPEMASTER ACADEMY`, cx, H - 210);
  setSpacing('0px');

  /* trigger download */
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TypeMaster-Certificate-${opts.date.toISOString().slice(0, 10)}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 3000);
  }, 'image/png');
}

/* lightning bolt path used in header tile + seal */
function bolt(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string
): void {
  const s = size;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x + 0.6 * s, y);
  c.lineTo(x + 0.12 * s, y + 0.58 * s);
  c.lineTo(x + 0.44 * s, y + 0.58 * s);
  c.lineTo(x + 0.3 * s, y + s);
  c.lineTo(x + 0.88 * s, y + 0.42 * s);
  c.lineTo(x + 0.55 * s, y + 0.42 * s);
  c.closePath();
  c.fill();
}

function wrapText(c: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (c.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = t;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/* ------------------------------------------------------------------ */
/* Small shared pieces                                                 */
/* ------------------------------------------------------------------ */

function CertStat({ value, unit, small }: { value: string; unit: string; small?: boolean }) {
  return (
    <div className="px-1 sm:px-2">
      <p className={cn('font-serif font-bold text-slate-900', small ? 'text-xs sm:text-base' : 'text-lg sm:text-2xl')}>
        {value}
      </p>
      <p className="text-[8px] font-semibold uppercase tracking-widest text-slate-500 sm:text-[10px]">{unit}</p>
    </div>
  );
}

function CompleteStat({
  label,
  value,
  accent,
  success,
}: {
  label: string;
  value: string;
  accent?: boolean;
  success?: boolean;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <dt className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          'mt-0.5 text-xl font-extrabold tabular-nums',
          accent && 'text-primary',
          success && 'text-success'
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function ResultStat({
  icon: Icon,
  label,
  value,
  accent,
  warn,
  animate,
  final,
  suffix,
  delay,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  accent?: boolean;
  warn?: boolean;
  animate?: boolean;
  final?: number;
  suffix?: string;
  delay?: number;
}) {
  const shown = useCountUp(final ?? 0, Boolean(animate), 600);
  const display = animate ? `${shown}${suffix ?? ''}` : value;
  return (
    <div className="result-in rounded-xl border border-border bg-card p-3 shadow-sm" style={{ animationDelay: `${delay ?? 0}ms` }}>
      <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        <Icon className={cn('h-3 w-3', accent && 'text-success', warn && 'text-destructive')} /> {label}
      </p>
      <p
        className={cn(
          'mt-0.5 text-lg font-bold tabular-nums',
          accent && 'text-success',
          warn && 'text-destructive'
        )}
      >
        {display}
      </p>
    </div>
  );
}
