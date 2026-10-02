'use client';

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import type { Settings } from '@/lib/typing/types';

/* ------------------------------------------------------------------ */
/* TypingText — renders target text with per-character validation      */
/*  · green  = typed correctly                                         */
/*  · red    = typed incorrectly                                       */
/*  · caret  = current position (line / block / underline styles)      */
/*  · long texts live in a ~3-line window that auto-scrolls            */
/*    smoothly so the active line is always in view                    */
/* ------------------------------------------------------------------ */

export type CharState = 'pending' | 'correct' | 'incorrect';

interface TypingTextProps {
  text: string;
  input: string;
  settings: Settings;
  className?: string;
  erroredWord?: { expected: string; typed: string } | null;
  focused?: boolean;
  /** stretch to fill the parent flex container (single-screen layouts) */
  fill?: boolean;
}

function computeStates(text: string, input: string): CharState[] {
  const states: CharState[] = new Array(text.length).fill('pending');
  const n = Math.min(input.length, text.length);
  for (let i = 0; i < n; i++) {
    states[i] = input[i] === text[i] ? 'correct' : 'incorrect';
  }
  /* extra typed characters beyond the text (rare) are marked incorrect */
  return states;
}

interface TextPiece {
  type: 'word' | 'space';
  start: number;
  chars: string;
}

/* split the text into word / space runs — words render as one unbreakable
   inline-block so lines only ever wrap at spaces (never mid-word) */
function splitPieces(text: string): TextPiece[] {
  const pieces: TextPiece[] = [];
  let i = 0;
  while (i < text.length) {
    const isSpace = text[i] === ' ';
    let j = i;
    while (j < text.length && (text[j] === ' ') === isSpace) j++;
    pieces.push({ type: isSpace ? 'space' : 'word', start: i, chars: text.slice(i, j) });
    i = j;
  }
  return pieces;
}

function TypingTextInner({ text, input, settings, className, erroredWord, focused = true, fill = false }: TypingTextProps) {
  const states = useMemo(() => computeStates(text, input), [text, input]);
  const pieces = useMemo(() => splitPieces(text), [text]);
  const containerRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const [overflows, setOverflows] = useState(false);
  const currentIndex = input.length;

  /* keep the active line visible — smooth auto-scroll, centered */
  useEffect(() => {
    const charEl = caretRef.current;
    const container = containerRef.current;
    if (!charEl || !container) return;

    /* track whether a scroll window is active */
    setOverflows(container.scrollHeight > container.clientHeight + 4);

    /* the ref sits on the current char span — its offsetParent is the
       positioned wrapper, so offsetTop is the true y within the content */
    const charTop = charEl.offsetTop;
    const { clientHeight } = container;
    const target = Math.max(0, charTop - clientHeight / 2);
    const behavior: ScrollBehavior = settings.reducedMotion ? 'auto' : 'smooth';
    /* only scroll when the caret drifts out of the comfortable band */
    if (charTop < container.scrollTop + 8 || charTop > container.scrollTop + clientHeight - 44) {
      container.scrollTo({ top: target, behavior });
    }
  }, [currentIndex, text, settings.fontSize, settings.spacing, settings.reducedMotion]);

  const fontSize =
    settings.fontSize === 'sm'
      ? 'text-[19px] sm:text-[22px]'
      : settings.fontSize === 'lg'
        ? 'text-[25px] sm:text-[32px]'
        : 'text-[22px] sm:text-[27px]';
  const lineHeight = settings.spacing === 'compact' ? 'leading-[1.6]' : 'leading-[1.8]';
  const fontFamily =
    settings.fontFamily === 'mono' ? 'font-mono' : settings.fontFamily === 'serif' ? 'font-serif' : 'font-sans';

  const caretClass =
    settings.caretStyle === 'line' ? 'caret-line' : settings.caretStyle === 'block' ? 'caret-block' : 'caret-under';

  /* render one target character with its validation state + caret */
  const renderChar = (ch: string, i: number, key?: string) => {
    const state = states[i];
    const isCurrent = i === currentIndex && focused;
    const showCaret = isCurrent;

    let charClass = 'char-pending';
    if (state === 'correct') charClass = 'char-correct';
    else if (state === 'incorrect') {
      charClass =
        settings.charHighlight === 'bg'
          ? 'char-incorrect bg-destructive/15 rounded-[3px]'
          : settings.charHighlight === 'box'
            ? 'char-incorrect border border-destructive/60 rounded-[3px]'
            : 'char-incorrect char-incorrect-underline';
    }

    const displayCh = ch === ' ' ? ' ' : ch;

    return (
      <span
        key={key ?? i}
        ref={i === currentIndex || (i === text.length - 1 && currentIndex >= text.length) ? caretRef : undefined}
        className={cn(
          'relative inline-block whitespace-pre',
          charClass,
          isCurrent && 'char-current',
          ch === ' ' && state === 'incorrect' && 'bg-destructive/25 rounded-[2px]',
          showCaret && settings.caretStyle === 'block' && 'bg-primary/20 rounded-[3px]'
        )}
      >
        {showCaret && settings.caretStyle !== 'underline' && (
          <span
            aria-hidden
            className={cn(
              'pointer-events-none absolute -left-[1px] top-[6%] h-[88%] w-[2.5px] rounded-full bg-primary caret-blink',
              settings.caretStyle === 'block' && 'opacity-0'
            )}
          />
        )}
        {showCaret && settings.caretStyle === 'underline' && (
          <span
            aria-hidden
            className="pointer-events-none absolute -left-[1px] bottom-[-2px] h-[3px] w-full rounded-full bg-primary caret-smooth"
          />
        )}
        {displayCh === ' ' ? '\u00A0' : displayCh}
      </span>
    );
  };

  return (
    <div
      className={cn(
        'relative',
        fill && 'flex min-h-0 flex-1 flex-col justify-center',
        className
      )}
      data-caret={caretClass}
    >
      <div
        ref={containerRef}
        aria-label="Typing target text"
        role="textbox"
        aria-readonly
        aria-multiline
        tabIndex={-1}
        className={cn(
          'thin-scrollbar overflow-y-auto px-1 tracking-wide selection:bg-primary/20',
          overflows && 'typing-fade',
          /* capped ~4-line window that auto-scrolls as you type — centered
             in the card by the fill parent, never taller than 4 lines */
          fill && 'ss-text min-h-0 max-h-[7.2em]',
          fontFamily,
          fontSize,
          lineHeight
        )}
        style={fill ? undefined : { maxHeight: '7.2em' }} /* fixed ~4-line window unless filling a flex parent */
      >
        {/* capped measure keeps lines 3-4 deep and comfortably readable */}
        <p className={cn('mx-auto w-full max-w-[760px] whitespace-pre-wrap break-words', fill && 'my-auto')} aria-hidden>
          {pieces.map((piece) => {
            if (piece.type === 'word') {
              /* the whole word is one atomic inline-block — it can only move
                 to the next line as a unit, never split mid-word */
              return (
                <span key={`w${piece.start}`} className="inline-block">
                  {piece.chars.split('').map((ch, k) => {
                    const i = piece.start + k;
                    return renderChar(ch, i);
                  })}
                </span>
              );
            }
            return piece.chars.split('').map((ch, k) => renderChar(ch, piece.start + k, `s${piece.start + k}`));
          })}
          {/* caret parked at end when everything typed */}
          {currentIndex >= text.length && (
            <span className="relative inline-block w-0">
              <span
                aria-hidden
                className="pointer-events-none absolute -left-[1px] top-[6%] h-[88%] w-[2.5px] rounded-full bg-primary caret-blink"
              />
            </span>
          )}
        </p>
      </div>

      {/* Non-blocking word error hint */}
      {settings.showErrorMessage && erroredWord && (
        <div
          className="pointer-events-none absolute inset-x-0 -bottom-1 translate-y-full pt-2"
          role="status"
          aria-live="polite"
        >
          <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-amber-300/70 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 shadow-sm dark:border-amber-700/60 dark:bg-amber-950/70 dark:text-amber-400">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-500" />
            Check this word — expected <span className="font-semibold text-amber-900 dark:text-amber-200">{erroredWord.expected}</span>
            <span className="text-amber-500">·</span>
            typed <span className="font-semibold text-red-600 line-through dark:text-red-400">{erroredWord.typed}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export const TypingText = memo(TypingTextInner);
