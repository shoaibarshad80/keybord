'use client';

import { memo, useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Keyboard — realistic, interactive virtual keyboard                  */
/*  · visualizer mode:                                                 */
/*      - highlights physically pressed keys (window key events)       */
/*      - flashes green on correct keystrokes / red + shake on errors  */
/*      - subtle ring on the next expected key (+ Shift hint)          */
/*      - CapsLock indicator                                           */
/*  · heatmap mode: colors keys by accumulated mistake count           */
/* ------------------------------------------------------------------ */

export interface KeyDef {
  id: string; // canonical id (event.code based)
  label: string;
  width?: string; // flex-grow units
}

const ROWS: KeyDef[][] = [
  [
    { id: 'Backquote', label: '`' },
    { id: 'Digit1', label: '1' },
    { id: 'Digit2', label: '2' },
    { id: 'Digit3', label: '3' },
    { id: 'Digit4', label: '4' },
    { id: 'Digit5', label: '5' },
    { id: 'Digit6', label: '6' },
    { id: 'Digit7', label: '7' },
    { id: 'Digit8', label: '8' },
    { id: 'Digit9', label: '9' },
    { id: 'Digit0', label: '0' },
    { id: 'Minus', label: '-' },
    { id: 'Equal', label: '=' },
    { id: 'Backspace', label: '⌫', width: 'w-[2.1fr]' },
  ],
  [
    { id: 'Tab', label: 'Tab', width: 'w-[1.6fr]' },
    { id: 'KeyQ', label: 'Q' },
    { id: 'KeyW', label: 'W' },
    { id: 'KeyE', label: 'E' },
    { id: 'KeyR', label: 'R' },
    { id: 'KeyT', label: 'T' },
    { id: 'KeyY', label: 'Y' },
    { id: 'KeyU', label: 'U' },
    { id: 'KeyI', label: 'I' },
    { id: 'KeyO', label: 'O' },
    { id: 'KeyP', label: 'P' },
    { id: 'BracketLeft', label: '[' },
    { id: 'BracketRight', label: ']' },
    { id: 'Backslash', label: '\\', width: 'w-[1.3fr]' },
  ],
  [
    { id: 'CapsLock', label: 'Caps', width: 'w-[1.9fr]' },
    { id: 'KeyA', label: 'A' },
    { id: 'KeyS', label: 'S' },
    { id: 'KeyD', label: 'D' },
    { id: 'KeyF', label: 'F' },
    { id: 'KeyG', label: 'G' },
    { id: 'KeyH', label: 'H' },
    { id: 'KeyJ', label: 'J' },
    { id: 'KeyK', label: 'K' },
    { id: 'KeyL', label: 'L' },
    { id: 'Semicolon', label: ';' },
    { id: 'Quote', label: "'" },
    { id: 'Enter', label: '⏎', width: 'w-[2.1fr]' },
  ],
  [
    { id: 'ShiftLeft', label: 'Shift', width: 'w-[2.5fr]' },
    { id: 'KeyZ', label: 'Z' },
    { id: 'KeyX', label: 'X' },
    { id: 'KeyC', label: 'C' },
    { id: 'KeyV', label: 'V' },
    { id: 'KeyB', label: 'B' },
    { id: 'KeyN', label: 'N' },
    { id: 'KeyM', label: 'M' },
    { id: 'Comma', label: ',' },
    { id: 'Period', label: '.' },
    { id: 'Slash', label: '/' },
    { id: 'ShiftRight', label: 'Shift', width: 'w-[2.5fr]' },
  ],
  [{ id: 'Space', label: 'Space', width: 'w-full' }],
];

/* Map printable characters to their event.code so the visualizer can
   highlight keys from character-level data (e.g. heatmap, expected key). */
export function charToCode(ch: string): string | null {
  const lower = ch.toLowerCase();
  if (/^[a-z]$/.test(lower)) return `Key${lower.toUpperCase()}`;
  if (/^[0-9]$/.test(ch)) return `Digit${ch}`;
  const map: Record<string, string> = {
    ' ': 'Space',
    '-': 'Minus',
    '=': 'Equal',
    '[': 'BracketLeft',
    ']': 'BracketRight',
    '\\': 'Backslash',
    ';': 'Semicolon',
    "'": 'Quote',
    ',': 'Comma',
    '.': 'Period',
    '/': 'Slash',
    '`': 'Backquote',
  };
  return map[ch] ?? null;
}

/** Characters that require Shift on a standard US layout. */
const SHIFTED_CHARS = new Set([
  '!', '@', '#', '$', '%', '^', '&', '*', '(', ')', '_', '+',
  '{', '}', '|', ':', '"', '<', '>', '?', '~',
]);
export function charNeedsShift(ch: string): boolean {
  if (/^[A-Z]$/.test(ch)) return true;
  return SHIFTED_CHARS.has(ch);
}

/* colorful row tones — each keyboard row carries its own hue */
const ROW_TONES = ['kc-num', 'kc-top', 'kc-home', 'kc-bot'] as const;
const MOD_IDS = new Set([
  'Backspace', 'Tab', 'CapsLock', 'Enter', 'ShiftLeft', 'ShiftRight',
]);
/* tactile home-row reference bumps (like real F/J keycaps) */
const BUMP_IDS = new Set(['KeyF', 'KeyJ']);
function toneClass(rowIndex: number, key: KeyDef): string {
  if (key.id === 'Space') return 'kc-space';
  if (MOD_IDS.has(key.id)) return 'kc-mod';
  return ROW_TONES[rowIndex] ?? '';
}

/** Per-keystroke visual feedback — seq forces animation restart. */
export interface KeyFeedback {
  code: string;
  state: 'correct' | 'wrong';
  seq: number;
}

interface KeyboardProps {
  expectedCode?: string | null; // next expected key (subtle ring)
  expectedShift?: boolean; // expected char requires Shift
  feedback?: KeyFeedback | null; // last keystroke correctness
  heatmap?: Record<string, { hits: number; errors: number }>;
  mode?: 'visualizer' | 'heatmap';
  className?: string;
}

function KeyboardInner({
  expectedCode,
  expectedShift = false,
  feedback,
  heatmap,
  mode = 'visualizer',
  className,
}: KeyboardProps) {
  /* pressed keys tracked at window level — syncs even if input focus flickers */
  const [pressed, setPressed] = useState<Set<string>>(new Set());
  const [capsOn, setCapsOn] = useState(false);

  useEffect(() => {
    if (mode !== 'visualizer') return;

    const NON_KEYS = new Set([
      'MetaLeft', 'MetaRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight',
      'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12',
    ]);

    const down = (e: KeyboardEvent) => {
      if (NON_KEYS.has(e.code)) return;
      setCapsOn(e.getModifierState?.('CapsLock') ?? false);
      setPressed((prev) => {
        if (prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.add(e.code);
        return next;
      });
    };
    const up = (e: KeyboardEvent) => {
      if (NON_KEYS.has(e.code)) return;
      setPressed((prev) => {
        if (!prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.delete(e.code);
        return next;
      });
    };
    const clear = () => setPressed(new Set());

    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up, true);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down, true);
      window.removeEventListener('keyup', up, true);
      window.removeEventListener('blur', clear);
    };
  }, [mode]);

  const maxErrors = useMemo(() => {
    if (!heatmap) return 0;
    return Math.max(1, ...Object.values(heatmap).map((v) => v.errors));
  }, [heatmap]);

  return (
    <div
      className={cn(
        'key-deck select-none rounded-2xl border border-border p-2 sm:p-3',
        className
      )}
      aria-label={mode === 'heatmap' ? 'Keyboard mistake heatmap' : 'Virtual keyboard'}
      role="img"
    >
      <div aria-hidden className="key-deck-accent mx-auto mb-2 h-px w-[92%] rounded-full opacity-80" />
      <div className="kb-rows mx-auto flex max-w-3xl flex-col gap-1 sm:gap-1.5">
        {ROWS.map((row, ri) => (
          <div key={ri} className="kb-row flex justify-center gap-1 sm:gap-1.5">
            {row.map((key) => {
              const isPressed = pressed.has(key.id);
              const isCaps = key.id === 'CapsLock' && capsOn;

              /* correctness feedback for the last keystroke */
              const isFeedback =
                feedback != null && feedback.code === key.id
                  ? feedback.state
                  : null;

              const isExpected =
                mode === 'visualizer' &&
                expectedCode === key.id &&
                !isPressed; // don't double-style while pressed

              const isShiftHint =
                mode === 'visualizer' &&
                expectedShift &&
                (key.id === 'ShiftLeft' || key.id === 'ShiftRight') &&
                !isPressed;

              const stat = heatmap?.[key.id];
              let heatClass = '';
              if (mode === 'heatmap' && stat && stat.errors > 0) {
                const ratio = stat.errors / maxErrors;
                if (ratio > 0.66) heatClass = 'bg-red-500/80 text-white! border-red-500/60';
                else if (ratio > 0.33) heatClass = 'bg-orange-400/70 text-white! border-orange-400/50';
                else heatClass = 'bg-amber-300/60 text-amber-900! border-amber-300/40';
              }

              /* colorful row tint — visualizer only (heatmap owns its palette) */
              const tone = mode === 'visualizer' ? toneClass(ri, key) : '';
              const hasBump = mode === 'visualizer' && BUMP_IDS.has(key.id);

              return (
                <div
                  /* remount on new feedback so the CSS animation always restarts */
                  key={
                    isFeedback ? `${key.id}-fb-${feedback?.seq}` : key.id
                  }
                  className={cn(
                    'key-cap relative flex h-8 min-w-0 flex-1 items-center justify-center rounded-lg border text-[10.5px] font-semibold sm:h-10 sm:rounded-lg sm:text-xs',
                    key.width,
                    tone,
                    mode === 'visualizer' && tone && 'key-row',
                    isPressed && 'key-active',
                    isCaps && 'key-caps-on',
                    isExpected && 'key-expected',
                    isShiftHint && 'border-dashed',
                    isFeedback === 'correct' && 'key-correct',
                    isFeedback === 'wrong' && 'key-wrong',
                    heatClass
                  )}
                  title={
                    stat
                      ? `${key.label}: ${stat.hits} / ${stat.errors} errors`
                      : key.label
                  }
                  aria-hidden
                >
                  {key.label}
                  {hasBump && (
                    <span className="absolute bottom-[3px] left-1/2 h-[2.5px] w-[9px] -translate-x-1/2 rounded-full bg-current opacity-40" />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {mode === 'heatmap' && (
        <div className="mx-auto mt-2.5 flex max-w-3xl items-center justify-end gap-2 text-[10px] text-muted-foreground">
          <span>Low</span>
          <span className="h-2 w-6 rounded-sm bg-amber-300/60" />
          <span className="h-2 w-6 rounded-sm bg-orange-400/70" />
          <span className="h-2 w-6 rounded-sm bg-red-500/80" />
          <span>High errors</span>
        </div>
      )}
    </div>
  );
}

export const Keyboard = memo(KeyboardInner);
