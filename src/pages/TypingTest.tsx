'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Pause,
  Play,
  RotateCcw,
  Maximize2,
  Minimize2,
  Gauge,
  Target,
  AlertTriangle,
  Timer as TimerIcon,
  LineChart as LineChartIcon,
  MousePointerClick,
} from 'lucide-react';
import { navigate } from '@/lib/router';
import { useAppStore } from '@/lib/store';
import { buildTest, isTimedMode, type TestConfig } from '@/lib/typing/sessionBuilder';
import { calcWpm, calcAccuracy, calcConsistency, formatTime } from '@/lib/typing/calculator';
import { playSound } from '@/lib/typing/sound';
import { splitWords } from '@/lib/typing/calculator';
import { charToCode, charNeedsShift, Keyboard, type KeyFeedback } from '@/components/typing/Keyboard';
import { TypingText } from '@/components/typing/TypingText';
import { WpmChart } from '@/components/typing/WpmChart';
import { ProgressBar } from '@/components/typing/StatCard';
import { SoundToggle } from '@/components/typing/Navbar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { SpeedSample } from '@/lib/typing/types';
import {
  Layers,
  Timer,
  FileText,
  Type as TypeIcon,
  Zap,
  Trophy,
  BrainCircuit,
  CalendarDays,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/* Mode branding — icon tile + short tag, consistent with the app      */
/* ------------------------------------------------------------------ */

function modeIconOf(config: TestConfig): React.ComponentType<{ className?: string }> {
  switch (config.mode) {
    case 'level': return Layers;
    case 'quick': return Timer;
    case 'paragraph': return FileText;
    case 'words': return TypeIcon;
    case 'accuracy': return Target;
    case 'speed': return Zap;
    case 'challenge': return Trophy;
    case 'adaptive': return BrainCircuit;
    case 'daily': return CalendarDays;
    default: return Keyboard;
  }
}

function modeTagOf(config: TestConfig): string {
  switch (config.mode) {
    case 'level': return `Level ${config.level ?? 1}`;
    case 'quick': return `Quick · ${config.duration ?? 60}s`;
    case 'paragraph': return 'Paragraph';
    case 'words': return 'Words';
    case 'accuracy': return 'Accuracy';
    case 'speed': return 'Speed';
    case 'challenge': return `Challenge${config.category ? ` · ${config.category}` : ''}`;
    case 'adaptive': return 'Adaptive';
    case 'daily': return 'Daily';
    default: return 'Typing';
  }
}

/* ------------------------------------------------------------------ */
/* TypingTest — the main typing experience                             */
/* Modes: level / quick / paragraph / words / accuracy / speed /       */
/* challenge / adaptive / daily                                        */
/* ------------------------------------------------------------------ */

type Phase = 'countdown' | 'ready' | 'running' | 'paused' | 'finished';

interface Props {
  params: URLSearchParams;
}

export default function TypingTest({ params }: Props) {
  const { toast } = useToast();
  const settings = useAppStore((s) => s.data.settings);
  const completeTest = useAppStore((s) => s.completeTest);

  /* ---- session config & text ---- */
  const config: TestConfig = useMemo(() => {
    const mode = (params.get('mode') ?? 'level') as TestConfig['mode'];
    const levelParam = params.get('level');
    const durationParam = params.get('duration');
    return {
      mode,
      level: levelParam ? Number(levelParam) : undefined,
      duration: durationParam ? Number(durationParam) : undefined,
      challengeId: params.get('challenge') ?? undefined,
      category: params.get('category') ?? undefined,
      label: '',
    };
  }, [params]);

  const session = useMemo(() => buildTest(config), [config]);
  const timed = isTimedMode(session.config);

  /* ---- typing state ---- */
  const [phase, setPhase] = useState<Phase>(settings.countdown ? 'countdown' : 'ready');
  const [countdown, setCountdown] = useState(3);
  const [input, setInput] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [samples, setSamples] = useState<SpeedSample[]>([]);
  const [totalTyped, setTotalTyped] = useState(0); // keystrokes that landed (incl. errors)
  const [errorCount, setErrorCount] = useState(0);
  const [lastKey, setLastKey] = useState('');
  const [keystrokes, setKeystrokes] = useState(0);
  const [inputFocused, setInputFocused] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [showChart, setShowChart] = useState(false);
  const [keyFeedback, setKeyFeedback] = useState<KeyFeedback | null>(null);

  /* mutable refs (avoid stale closures in intervals) */
  const inputRef = useRef<HTMLInputElement>(null);
  const text = session.text;
  const startedAtRef = useRef<number | null>(null);
  const pausedAccumRef = useRef(0);
  const pauseStartRef = useRef<number | null>(null);
  const inputStateRef = useRef('');
  const typedRef = useRef(0);
  const errorsRef = useRef(0);
  const finishedRef = useRef(false);
  const keyStatsRef = useRef<Record<string, { hits: number; errors: number }>>({});
  const keyMistakesRef = useRef<Record<string, number>>({});
  const wordMistakesRef = useRef<Record<string, number>>({});
  const feedbackSeqRef = useRef(0);

  /* pre-split target text into words (once per text) */
  const words = useMemo(() => splitWords(text), [text]);

  /* next expected key for the visualizer */
  const expectedChar = input.length < text.length ? text[input.length] : null;
  const expectedCode = expectedChar ? charToCode(expectedChar) : null;
  const expectedShift = expectedChar ? charNeedsShift(expectedChar) : false;

  /* focus input automatically when allowed */
  useEffect(() => {
    if (settings.autoFocus && phase !== 'countdown' && phase !== 'finished') {
      const t = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [settings.autoFocus, phase, focusMode]);

  /* clicking anywhere or pressing a printable key refocuses the hidden input */
  useEffect(() => {
    if (inputFocused || phase === 'countdown' || phase === 'finished' || phase === 'paused') return;
    const onWinKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.length === 1 || e.key === 'Backspace') {
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onWinKey);
    return () => window.removeEventListener('keydown', onWinKey);
  }, [inputFocused, phase]);

  /* countdown sequence 3-2-1-GO */
  useEffect(() => {
    if (phase !== 'countdown') return;
    playSound('countdown', settings.soundEnabled, settings.volume, settings.soundProfile);
    const t = setTimeout(() => {
      if (countdown > 1) {
        setCountdown((c) => c - 1);
      } else {
        playSound('go', settings.soundEnabled, settings.volume, settings.soundProfile);
        setPhase('ready');
      }
    }, 750);
    return () => clearTimeout(t);
  }, [phase, countdown, settings.soundEnabled, settings.volume, settings.soundProfile]);

  const correctCharsNow = useCallback((currentInput: string) => {
    let correct = 0;
    const n = Math.min(currentInput.length, text.length);
    for (let i = 0; i < n; i++) if (currentInput[i] === text[i]) correct++;
    return correct;
  }, [text]);

  const currentCorrect = useMemo(() => correctCharsNow(input), [input, correctCharsNow]);

  const liveWpm = calcWpm(currentCorrect, elapsed);
  const liveAccuracy = calcAccuracy(currentCorrect, totalTyped);
  const progressPct = timed
    ? session.config.duration
      ? Math.min(100, (elapsed / session.config.duration) * 100)
      : 0
    : text.length > 0
      ? (input.length / text.length) * 100
      : 0;

  /* ---- finish & record ---- */
  const finish = useCallback(
    (reason: 'completed' | 'time') => {
      try {
        if (finishedRef.current) return;
        finishedRef.current = true;

      const end = startedAtRef.current != null ? performance.now() : 0;
      const elapsedFinal =
        startedAtRef.current == null
          ? 0
          : (end - startedAtRef.current - pausedAccumRef.current) / 1000;

      const finalInput = inputStateRef.current;
      const correct = correctCharsNow(finalInput);
      const characters = finalInput.length;
      const wpm = calcWpm(correct, Math.max(elapsedFinal, 1));
      const accuracy = calcAccuracy(correct, typedRef.current);
      const consistency = calcConsistency(samples);

      /* stop everything */
      setPhase('finished');
      setElapsed(elapsedFinal);

      /* leave browser fullscreen so the result screen renders normally */
      try {
        if (document.fullscreenElement) {
          const p = document.exitFullscreen?.();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch {
        /* ignore */
      }

      /* discard empty timed tests (no characters typed) */
      if (characters === 0 && reason === 'time') {
        toast({
          title: 'Test discarded',
          description: 'No characters were typed before the timer ended.',
        });
        navigate('/practice', { replace: true });
        return;
      }

      playSound('complete', settings.soundEnabled, settings.volume, settings.soundProfile);

      /* previous personal best (before this test) for comparison */
      const { unlocked, id } = completeTest(
        {
          mode: session.config.mode,
          level: session.config.level ?? null,
          challengeId: session.config.challengeId,
          label: session.config.label,
          wpm,
          accuracy,
          errors: errorsRef.current,
          characters,
          correctChars: correct,
          time: Math.round(elapsedFinal),
          consistency,
        },
        keyStatsRef.current,
        keyMistakesRef.current,
        wordMistakesRef.current
      );

      /* level unlock feedback */
      const levelDone =
        session.config.mode === 'level' &&
        session.config.level != null &&
        accuracy >= 60;
      if (levelDone && session.config.level! < 10) {
        setTimeout(
          () => playSound('unlock', settings.soundEnabled, settings.volume, settings.soundProfile),
          450
        );
      }

      /* hand the live session report to the result screen via sessionStorage */
      try {
        const prevBest = Math.max(
          0,
          ...useAppStore
            .getState()
            .data.history.filter((h) => h.id !== id)
            .map((h) => h.wpm)
        );
        sessionStorage.setItem(
          `typemaster:report:${id}`,
          JSON.stringify({
            samples,
            keyMistakes: keyMistakesRef.current,
            wordMistakes: wordMistakesRef.current,
            keyStats: keyStatsRef.current,
            prevBest,
            unlocked,
            reason,
          })
        );
      } catch {
        /* non-critical */
      }

      navigate(`/result?id=${id}`, { replace: true });
      } catch (err) {
        console.error('[TypeMaster] finish() failed:', err);
        finishedRef.current = false;
      }
    },
    [completeTest, correctCharsNow, samples, session.config, settings.soundEnabled, settings.volume, toast]
  );

  /* timer + sampling loop */
  useEffect(() => {
    if (phase !== 'running') return;
    const interval = setInterval(() => {
      if (startedAtRef.current == null) return;
      const elapsedNow = (performance.now() - startedAtRef.current - pausedAccumRef.current) / 1000;
      setElapsed(elapsedNow);

      /* timed mode auto-finish */
      if (timed && session.config.duration && elapsedNow >= session.config.duration) {
        finish('time');
        return;
      }

      /* sample roughly every second for the live graph + consistency */
      setSamples((prev) => {
        const correct = correctCharsNow(inputStateRef.current);
        const wpm = calcWpm(correct, Math.max(elapsedNow, 1));
        const accuracy = calcAccuracy(correct, typedRef.current);
        const last = prev[prev.length - 1];
        if (last && elapsedNow - last.t < 0.9) return prev;
        return [...prev, { t: Math.round(elapsedNow * 10) / 10, wpm, accuracy }];
      });
    }, 250);
    return () => clearInterval(interval);
  }, [phase, timed, session.config.duration, finish, correctCharsNow]);

  /* ---- word error hint (non-blocking) ---- */
  const erroredWord = useMemo(() => {
    if (phase !== 'running' && phase !== 'ready') return null;
    if (!input || settings.showErrorMessage === false) return null;
    const current =
      words.find((w) => input.length >= w.start && input.length < w.end) ??
      (input.length >= text.length ? words[words.length - 1] : undefined);
    if (!current) return null;
    /* any incorrect char inside the typed portion of the current word? */
    let hasError = false;
    for (let i = current.start; i < Math.min(input.length, current.end); i++) {
      if (input[i] !== text[i]) {
        hasError = true;
        break;
      }
    }
    if (!hasError) return null;
    const typedPortion = input.slice(current.start, Math.min(input.length, current.end));
    return { expected: current.word, typed: typedPortion };
  }, [input, text, phase, settings.showErrorMessage, words]);

  /* ---- input handling ---- */
  const recordKeyStats = useCallback((ch: string, hit: boolean) => {
    const code = charToCode(ch);
    if (!code) return;
    const stat = keyStatsRef.current[code] ?? { hits: 0, errors: 0 };
    if (hit) stat.hits += 1;
    else stat.errors += 1;
    keyStatsRef.current[code] = stat;
  }, []);

  const processInput = useCallback(
    (next: string) => {
      if (phase === 'paused' || phase === 'finished' || phase === 'countdown') return;
      const prev = inputStateRef.current;

      if (next.length < prev.length) {
        /* backspace / deletion */
        inputStateRef.current = next;
        setInput(next);
        return;
      }
      if (next === prev) return;

      /* added characters (usually exactly one) */
      const added = next.slice(prev.length);
      if (next.startsWith(prev)) {
        let idx = prev.length;
        for (const ch of added) {
          if (idx >= text.length) break;
          const expected = text[idx];
          const hit = ch === expected;
          typedRef.current += 1;
          if (!hit) {
            errorsRef.current += 1;
            keyMistakesRef.current[expected] = (keyMistakesRef.current[expected] ?? 0) + 1;
            /* word mistake: which word does idx belong to? */
            const w = words.find((ww) => idx >= ww.start && idx < ww.end);
            if (w) wordMistakesRef.current[w.word] = (wordMistakesRef.current[w.word] ?? 0) + 1;
            if (settings.errorSound) playSound('error', settings.soundEnabled, settings.volume, settings.soundProfile);
          } else if (settings.correctSound) {
            /* spacebar gets its own deep "thock", other keys the profile keystroke */
            playSound(
              expected === ' ' ? 'space' : 'correct',
              settings.soundEnabled,
              settings.volume,
              settings.soundProfile
            );
          }
          recordKeyStats(expected, hit);

          /* flash the virtual key green / red */
          const code = charToCode(expected);
          if (code) {
            feedbackSeqRef.current += 1;
            setKeyFeedback({ code, state: hit ? 'correct' : 'wrong', seq: feedbackSeqRef.current });
          }

          idx++;
        }
        const clipped = next.slice(0, Math.min(next.length, text.length));
        inputStateRef.current = clipped;
        setInput(clipped);
        setTotalTyped(typedRef.current);
        setErrorCount(errorsRef.current);

        /* start timer on first keystroke */
        if (startedAtRef.current == null) {
          startedAtRef.current = performance.now();
          setPhase('running');
        }

        /* auto-finish when the final character is typed */
        if (inputStateRef.current.length >= text.length && !timed) {
          setTimeout(() => finish('completed'), 120);
        }
      } else {
        /* replaced text (unusual) — accept as-is if it is a prefix-compatible
           edit, otherwise reject to keep sync with target */
        return;
      }
    },
    [phase, text, words, timed, finish, recordKeyStats, settings.correctSound, settings.errorSound, settings.soundEnabled, settings.volume, settings.soundProfile]
  );

  /* ---- focus mode = true fullscreen (Fullscreen API + fixed overlay) ---- */
  const enterFocus = useCallback(() => {
    setFocusMode(true);
    const el = document.documentElement;
    /* best effort — overlay works even if the browser refuses fullscreen */
    try {
      const p = el.requestFullscreen?.();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      /* ignore */
    }
  }, []);

  const exitFocus = useCallback(() => {
    setFocusMode(false);
    try {
      if (document.fullscreenElement) {
        const p = document.exitFullscreen?.();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    } catch {
      /* ignore */
    }
  }, []);

  /* keep the overlay in sync when the browser leaves fullscreen (Esc) */
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setFocusMode(false);
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  /* track last key + keystroke count for the mini panel */
  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Escape') {
        if (focusMode) exitFocus();
        return;
      }
      if (['ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'CapsLock'].includes(e.code)) {
        return;
      }
      setLastKey(e.code);
      setKeystrokes((k) => k + 1);
    },
    [focusMode, exitFocus]
  );

  const onPaste = useCallback(
    (e: React.ClipboardEvent) => {
      e.preventDefault();
      toast({
        title: 'Paste blocked',
        description: 'Pasting is disabled during typing tests.',
        variant: 'destructive',
      });
    },
    [toast]
  );

  /* ---- controls ---- */
  const handlePauseResume = useCallback(() => {
    if (phase === 'running') {
      pauseStartRef.current = performance.now();
      setPhase('paused');
      inputRef.current?.blur();
    } else if (phase === 'paused') {
      if (pauseStartRef.current != null) {
        pausedAccumRef.current += performance.now() - pauseStartRef.current;
        pauseStartRef.current = null;
      }
      setPhase('ready');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [phase]);

  const restart = useCallback(() => {
    finishedRef.current = false;
    inputStateRef.current = '';
    typedRef.current = 0;
    errorsRef.current = 0;
    startedAtRef.current = null;
    pausedAccumRef.current = 0;
    pauseStartRef.current = null;
    keyStatsRef.current = {};
    keyMistakesRef.current = {};
    wordMistakesRef.current = {};
    setInput('');
    setTotalTyped(0);
    setErrorCount(0);
    setElapsed(0);
    setSamples([]);
    setLastKey('');
    setKeystrokes(0);
    setKeyFeedback(null);
    setConfirmRestart(false);
    setPhase(settings.countdown ? 'countdown' : 'ready');
    setCountdown(3);
    setTimeout(() => inputRef.current?.focus(), 80);
  }, [settings.countdown]);

  const showConfirmRestart = () => {
    if (input.length >= 12) setConfirmRestart(true);
    else restart();
  };

  /* ---- derived display ---- */
  const timerDisplay = timed && session.config.duration
    ? formatTime(Math.max(0, session.config.duration - elapsed))
    : formatTime(elapsed);

  const metaLine = session.config.sublabel ?? `${text.length} characters${timed ? ` · ${session.config.duration}s` : ''}`;

  const ModeIcon = modeIconOf(session.config);
  const modeTag = modeTagOf(session.config);

  /* compact inline stats strip */
  const statsStrip = (
    <div className="ss-stats flex items-center divide-x divide-border overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex min-w-0 flex-1 items-center justify-center gap-2 px-2 py-2 sm:px-3">
        <Gauge className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0 text-center">
          <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">WPM</p>
          <p className="truncate text-base font-bold tabular-nums leading-tight text-primary sm:text-lg">
            {settings.liveStats ? Math.round(liveWpm) : '—'}
          </p>
        </div>
      </div>
      <div className="flex min-w-0 flex-1 items-center justify-center gap-2 px-2 py-2 sm:px-3">
        <Target className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden />
        <div className="min-w-0 text-center">
          <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Accuracy</p>
          <p className="truncate text-base font-bold tabular-nums leading-tight sm:text-lg">
            {settings.liveStats ? `${Math.round(liveAccuracy)}%` : '—'}
          </p>
        </div>
      </div>
      <div className="hidden min-w-0 flex-1 items-center justify-center gap-2 px-2 py-2 sm:flex sm:px-3">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-destructive" aria-hidden />
        <div className="min-w-0 text-center">
          <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Errors</p>
          <p className="truncate text-base font-bold tabular-nums leading-tight sm:text-lg">{errorCount}</p>
        </div>
      </div>
      <div className="flex min-w-0 flex-1 items-center justify-center gap-2 px-2 py-2 sm:px-3">
        <TimerIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
        <div className="min-w-0 text-center">
          <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">{timed ? 'Left' : 'Time'}</p>
          <p className="truncate text-base font-bold tabular-nums leading-tight sm:text-lg">{timerDisplay}</p>
        </div>
      </div>
      {/* progress — desktop only inline segment */}
      <div className="hidden w-40 shrink-0 items-center gap-2 px-3 md:flex">
        <ProgressBar value={progressPct} className="flex-1" />
        <span className="w-9 text-right text-xs font-bold tabular-nums text-muted-foreground">
          {Math.round(progressPct)}%
        </span>
      </div>
    </div>
  );

  const typingArea = (
    <div
      className={cn(
        'ss-card relative flex min-h-0 flex-1 flex-col rounded-2xl border bg-card p-4 shadow-sm transition-[border-color,box-shadow] duration-300 sm:p-7',
        phase === 'running' && 'typing-card-live'
      )}
      onClick={() => inputRef.current?.focus()}
    >
      {/* soft indigo ambience behind the text */}
      <div aria-hidden className="typing-ambient pointer-events-none absolute inset-0 rounded-2xl" />
      <TypingText
        text={text}
        input={input}
        settings={settings}
        erroredWord={erroredWord}
        focused={phase !== 'paused'}
        fill
      />
      {!inputFocused && phase !== 'countdown' && phase !== 'finished' ? (
        /* in-flow hint BELOW the text — structurally cannot cover a single
           character of the target text; users can also just start typing */
        <div className="ss-slot flex h-9 shrink-0 items-center justify-center">
          <div className="focus-hint flex items-center gap-2 rounded-full border border-primary/30 bg-card px-4 py-1.5 text-[13px] font-semibold text-primary shadow-lg shadow-primary/20">
            <MousePointerClick className="h-4 w-4" />
            Click or press any key to focus
          </div>
        </div>
      ) : (
        /* the slot stays reserved when the hint hides — text never shifts */
        <div aria-hidden className="ss-slot h-9 shrink-0" />
      )}
      {phase === 'paused' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl bg-card/90 backdrop-blur-sm">
          <p className="text-lg font-semibold">Paused</p>
          <Button onClick={handlePauseResume} className="gap-2">
            <Play className="h-4 w-4" /> Resume
          </Button>
        </div>
      )}
      {phase === 'countdown' && (
        /* compact floating chip — target text stays fully readable behind it */
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="count-chip flex flex-col items-center gap-0.5 rounded-2xl border border-primary/30 bg-card/85 px-7 py-4 shadow-xl shadow-primary/20 backdrop-blur-md">
            <p
              key={countdown}
              className="count-pop text-5xl font-extrabold leading-none tracking-tight text-primary sm:text-6xl"
              aria-live="assertive"
            >
              {countdown > 0 ? countdown : 'GO!'}
            </p>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Get ready</p>
          </div>
        </div>
      )}
      <input
        ref={inputRef}
        type="text"
        value={input}
        onChange={(e) => processInput(e.target.value)}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onFocus={() => setInputFocused(true)}
        onBlur={() => setInputFocused(false)}
        disabled={phase === 'paused' || phase === 'finished' || phase === 'countdown'}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        aria-label="Typing input — type the text shown above"
        className="sr-only"
      />
    </div>
  );

  /* compact control bar */
  const controlBar = (
    <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="Typing controls">
      <Button variant="outline" size="sm" onClick={showConfirmRestart} className="h-8 gap-1.5 px-2.5 text-xs">
        <RotateCcw className="h-3.5 w-3.5" /> Restart
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={handlePauseResume}
        disabled={phase === 'finished' || startedAtRef.current == null}
        className="h-8 gap-1.5 px-2.5 text-xs"
      >
        {phase === 'paused' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
        {phase === 'paused' ? 'Resume' : 'Pause'}
      </Button>
      <span className="inline-flex h-8 items-center rounded-lg border border-border bg-card px-1">
        <SoundToggle className="h-6 w-6" />
      </span>
      {settings.liveStats && (
        <Button
          variant={showChart ? 'default' : 'outline'}
          size="sm"
          onClick={() => setShowChart((v) => !v)}
          aria-pressed={showChart}
          className="h-8 gap-1.5 px-2.5 text-xs"
        >
          <LineChartIcon className="h-3.5 w-3.5" /> Live Chart
        </Button>
      )}
      <Button
        onClick={enterFocus}
        className="ml-auto h-8 gap-1.5 bg-gradient-to-r from-primary to-violet-500 px-3 text-xs text-white shadow-[0_6px_16px_-6px] shadow-primary/70 hover:brightness-110"
      >
        <Maximize2 className="h-3.5 w-3.5" /> Focus Mode
      </Button>
    </div>
  );

  /* restart confirm dialog — shared between normal and focus mode */
  const restartDialog = (
    <Dialog open={confirmRestart} onOpenChange={setConfirmRestart}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Restart this test?</DialogTitle>
          <DialogDescription>
            You have already typed {input.length} characters. Restarting will reset the timer,
            WPM, accuracy and progress for this test.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setConfirmRestart(false)}>
            Continue typing
          </Button>
          <Button variant="destructive" onClick={restart}>
            Restart
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  /* keyboard + mini stats */
  const keyboardSection = settings.showKeyboard ? (
    <div className="grid gap-3 lg:grid-cols-[1fr_150px]">
      <Keyboard
        mode="visualizer"
        expectedCode={expectedCode}
        expectedShift={expectedShift}
        feedback={keyFeedback}
        className="ss-tight"
      />
      <div className="ss-side grid grid-cols-3 gap-2 lg:grid-cols-1 lg:gap-2">
        <div className="flex flex-col justify-center rounded-xl border border-border bg-card px-2 py-2 text-center">
          <p className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">Last key</p>
          <p className="text-base font-bold leading-tight">{lastKey ? lastKey.replace('Key', '').replace('Digit', '') : '—'}</p>
        </div>
        <div className="flex flex-col justify-center rounded-xl border border-border bg-card px-2 py-2 text-center">
          <p className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">Keystrokes</p>
          <p className="text-base font-bold tabular-nums leading-tight">{keystrokes}</p>
        </div>
        <div className="flex flex-col justify-center rounded-xl border border-border bg-card px-2 py-2 text-center">
          <p className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">Errors</p>
          <p className="text-base font-bold tabular-nums leading-tight text-destructive">{errorCount}</p>
        </div>
      </div>
    </div>
  ) : null;

  /* ---- FOCUS MODE — true fullscreen, everything fits the screen ---- */
  if (focusMode) {
    /* portal to <body> so no transformed ancestor can act as containing block */
    return createPortal(
      <div className="fixed inset-0 z-50 flex flex-col bg-background px-4 py-4 sm:px-8 sm:py-5">
        {/* slim top bar */}
        <div className="mx-auto flex w-full max-w-5xl shrink-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-violet-500 text-white shadow-sm">
              <ModeIcon className="h-3.5 w-3.5" />
            </span>
            <span className="truncate text-sm font-medium text-muted-foreground">{session.config.label}</span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button variant="ghost" size="sm" onClick={handlePauseResume} className="h-8 gap-1.5 text-xs">
              {phase === 'paused' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {phase === 'paused' ? 'Resume' : 'Pause'}
            </Button>
            <Button variant="ghost" size="sm" onClick={showConfirmRestart} className="h-8 gap-1.5 text-xs">
              <RotateCcw className="h-3.5 w-3.5" /> Restart
            </Button>
            <Button variant="outline" size="sm" onClick={exitFocus} className="h-8 gap-1.5 text-xs">
              <Minimize2 className="h-3.5 w-3.5" /> Exit
            </Button>
          </div>
        </div>

        {/* center — fills the screen exactly, typing area absorbs leftover space */}
        <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col justify-center gap-3.5 py-3">
          <div className="flex shrink-0 items-end gap-6 sm:gap-10">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">WPM</p>
              <p className="text-4xl font-extrabold leading-none tracking-tight text-primary tabular-nums sm:text-5xl">
                {settings.liveStats ? Math.round(liveWpm) : '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Accuracy</p>
              <p className="text-4xl font-extrabold leading-none tracking-tight tabular-nums sm:text-5xl">
                {settings.liveStats ? `${Math.round(liveAccuracy)}%` : '—'}
              </p>
            </div>
            <div className="hidden sm:block">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Errors</p>
              <p className="text-4xl font-extrabold leading-none tracking-tight text-destructive tabular-nums sm:text-5xl">{errorCount}</p>
            </div>
            <div className="ml-auto text-right">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{timed ? 'Remaining' : 'Time'}</p>
              <p className="text-4xl font-extrabold leading-none tracking-tight tabular-nums sm:text-5xl">{timerDisplay}</p>
            </div>
          </div>

          {typingArea}

          <ProgressBar value={progressPct} className="shrink-0" />
          {settings.showKeyboard && (
            <Keyboard
              mode="visualizer"
              expectedCode={expectedCode}
              expectedShift={expectedShift}
              feedback={keyFeedback}
              className="ss-tight hidden shrink-0 sm:block"
            />
          )}
        </div>
        {restartDialog}
      </div>,
      document.body
    );
  }

  /* ---- NORMAL MODE — whole test fits one screen (no page scroll ≥ md) ---- */
  return (
    <div className="single-screen mx-auto flex max-w-5xl flex-col gap-2.5 px-4 py-3 sm:px-6">
      {/* header — compact single row, brand-consistent gradient tile */}
      <div className="flex shrink-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={() => navigate(session.config.mode === 'level' ? '/levels' : '/practice')}
            aria-label="Go back"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </Button>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-violet-500 text-white shadow-[0_4px_12px_-4px] shadow-primary/60">
            <ModeIcon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight sm:text-lg">{session.config.label}</h1>
            <p className="ss-meta truncate text-[11px] text-muted-foreground">{metaLine}</p>
          </div>
        </div>
        <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary sm:inline-flex">
          <ModeIcon className="h-3 w-3" aria-hidden />
          {modeTag} · {Math.round(progressPct)}% done
        </span>
      </div>

      {/* compact stats strip */}
      <div className="shrink-0">{statsStrip}</div>

      {/* mobile progress bar (hidden ≥ md where it lives inside the strip) */}
      <div className="flex shrink-0 items-center gap-2 md:hidden">
        <ProgressBar value={progressPct} className="flex-1" />
        <span className="w-9 text-right text-xs font-bold tabular-nums text-muted-foreground">
          {Math.round(progressPct)}%
        </span>
      </div>

      {/* typing area — priority 1, absorbs all leftover height */}
      {typingArea}

      {/* control bar */}
      <div className="shrink-0">{controlBar}</div>

      {/* live chart — collapsible */}
      {settings.liveStats && showChart && samples.length > 1 && (
        <div className="shrink-0 rounded-xl border border-border bg-card p-3 shadow-sm">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="text-xs font-semibold">Live speed</h2>
            <span className="text-[11px] text-muted-foreground">
              Consistency {calcConsistency(samples)}%
            </span>
          </div>
          <WpmChart samples={samples} height={120} targetWpm={session.config.targetWpm} className="w-full" />
        </div>
      )}

      {/* keyboard visualizer */}
      {keyboardSection && <div className="shrink-0">{keyboardSection}</div>}

      {/* restart confirm dialog */}
      {restartDialog}
    </div>
  );
}
