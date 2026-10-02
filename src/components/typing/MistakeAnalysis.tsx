'use client';

import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, KeyRound, Type, Dumbbell } from 'lucide-react';
import { navigate } from '@/lib/router';
import { Button } from '@/components/ui/button';
import { TECH_WORDS, COMMON_WORDS, DIFFICULT_WORDS } from '@/data/wordPools';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* MistakeAnalysis — most mistyped keys/words + weak-area detection    */
/* ------------------------------------------------------------------ */

interface MistakeAnalysisProps {
  keyMistakes: Record<string, number>;
  wordMistakes: Record<string, number>;
  compact?: boolean;
}

const PUNCTUATION_CHARS = new Set(['.', ',', '!', '?', ';', ':', "'", '"', '-', '—', '(', ')']);

export function detectWeakAreas(keyMistakes: Record<string, number>, wordMistakes: Record<string, number>) {
  const techSet = new Set(TECH_WORDS);
  const commonSet = new Set(COMMON_WORDS);
  const difficultSet = new Set(DIFFICULT_WORDS);

  let punctuation = 0;
  let numbers = 0;
  let capitals = 0;
  for (const [ch, count] of Object.entries(keyMistakes)) {
    if (PUNCTUATION_CHARS.has(ch)) punctuation += count;
    else if (/[0-9]/.test(ch)) numbers += count;
    else if (/[A-Z]/.test(ch)) capitals += count;
  }
  let technical = 0;
  let difficult = 0;
  let common = 0;
  for (const [w, count] of Object.entries(wordMistakes)) {
    const lower = w.toLowerCase().replace(/[^a-z]/g, '');
    if (techSet.has(lower) || techSet.has(w.toLowerCase())) technical += count;
    else if (difficultSet.has(lower)) difficult += count;
    else if (commonSet.has(lower)) common += count;
    else technical += 0;
  }

  const areas = [
    { id: 'punctuation', name: 'Punctuation', mistakes: punctuation, category: 'punctuation' },
    { id: 'numbers', name: 'Numbers', mistakes: numbers, category: 'numbers' },
    { id: 'capitals', name: 'Capital letters', mistakes: capitals, category: 'capitals' },
    { id: 'technical', name: 'Technical vocabulary', mistakes: technical + difficult, category: 'technical' },
    { id: 'common', name: 'Common words', mistakes: common, category: 'common' },
  ];
  const max = Math.max(1, ...areas.map((a) => a.mistakes));
  return areas.map((a) => ({
    ...a,
    status: a.mistakes >= 3 || (a.mistakes > 0 && a.mistakes / max >= 0.5) ? 'warn' : 'ok',
  }));
}

export default function MistakeAnalysis({ keyMistakes, wordMistakes, compact = false }: MistakeAnalysisProps) {
  const topKeys = useMemo(
    () =>
      Object.entries(keyMistakes)
        .sort((a, b) => b[1] - a[1])
        .slice(0, compact ? 5 : 6),
    [keyMistakes, compact]
  );
  const topWords = useMemo(
    () =>
      Object.entries(wordMistakes)
        .sort((a, b) => b[1] - a[1])
        .slice(0, compact ? 4 : 6),
    [wordMistakes, compact]
  );
  const weakAreas = useMemo(() => detectWeakAreas(keyMistakes, wordMistakes), [keyMistakes, wordMistakes]);
  const warnAreas = weakAreas.filter((a) => a.status === 'warn');

  const empty = topKeys.length === 0 && topWords.length === 0;

  return (
    <div className="space-y-4">
      {empty ? (
        <div className="flex items-center gap-3 rounded-xl border border-success/30 bg-green-50 p-4 dark:bg-green-950/30">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
          <div>
            <p className="text-sm font-semibold">Flawless run — no repeated mistakes</p>
            <p className="text-xs text-muted-foreground">Keep practicing to collect deeper mistake insights.</p>
          </div>
        </div>
      ) : (
        <div className={cn('grid gap-4', compact ? 'sm:grid-cols-2' : 'md:grid-cols-2')}>
          {/* Most mistyped keys */}
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <KeyRound className="h-4 w-4 text-primary" /> Most mistyped keys
            </p>
            {topKeys.length === 0 ? (
              <p className="text-xs text-muted-foreground">No key mistakes recorded.</p>
            ) : (
              <ul className="space-y-2">
                {topKeys.map(([key, count]) => (
                  <li key={key} className="flex items-center gap-3 text-sm">
                    <span className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-secondary font-mono text-xs font-bold uppercase">
                      {key === ' ' ? '␣' : key}
                    </span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-destructive/80"
                        style={{ width: `${(count / topKeys[0][1]) * 100}%` }}
                      />
                    </div>
                    <span className="w-16 text-right text-xs text-muted-foreground">
                      {count} mistake{count > 1 ? 's' : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Most mistyped words */}
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Type className="h-4 w-4 text-primary" /> Most mistyped words
            </p>
            {topWords.length === 0 ? (
              <p className="text-xs text-muted-foreground">No word mistakes recorded.</p>
            ) : (
              <ul className="space-y-2">
                {topWords.map(([word, count]) => (
                  <li key={word} className="flex items-center gap-3 text-sm">
                    <span className="max-w-[140px] truncate rounded-md bg-secondary px-2 py-0.5 font-mono text-xs">
                      {word}
                    </span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-amber-500/80"
                        style={{ width: `${(count / topWords[0][1]) * 100}%` }}
                      />
                    </div>
                    <span className="w-10 text-right text-xs text-muted-foreground">×{count}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Weak areas */}
      {!compact && (
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <AlertTriangle className="h-4 w-4 text-warning" /> Your weak areas
            </p>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() =>
                navigate(
                  warnAreas.length > 0
                    ? `/typing?mode=challenge&category=${warnAreas[0].category}`
                    : '/typing?mode=accuracy'
                )
              }
            >
              <Dumbbell className="h-3.5 w-3.5" />
              Practice weak areas
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {weakAreas.map((area) => (
              <span
                key={area.id}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium',
                  area.status === 'warn'
                    ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                    : 'border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950/40 dark:text-green-400'
                )}
              >
                {area.name}
                {area.status === 'warn' ? <AlertTriangle className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {warnAreas.length > 0
              ? `Focus suggested: ${warnAreas.map((a) => a.name.toLowerCase()).join(', ')}. A targeted practice session is ready above.`
              : 'No weak areas detected in recent tests — excellent balance across all categories.'}
          </p>
        </div>
      )}
    </div>
  );
}
