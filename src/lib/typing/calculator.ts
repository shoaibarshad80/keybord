/* ------------------------------------------------------------------ */
/* TypeMaster — Typing Calculations                                    */
/* Standard formulas: WPM = chars / 5 / minutes                        */
/* Accuracy = correct / total typed × 100                              */
/* ------------------------------------------------------------------ */

import type { SpeedSample } from './types';

/** Net WPM based on correctly typed characters. Returns 0 while invalid. */
export function calcWpm(correctChars: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0 || correctChars <= 0) return 0;
  const minutes = elapsedSeconds / 60;
  const wpm = correctChars / 5 / minutes;
  if (!Number.isFinite(wpm) || wpm < 0) return 0;
  return Math.round(Math.min(wpm, 350) * 10) / 10; /* sanity cap */
}

/** Accuracy percentage from correct vs total keystrokes landed. */
export function calcAccuracy(correctChars: number, totalTyped: number): number {
  if (totalTyped <= 0) return 100;
  const acc = (correctChars / totalTyped) * 100;
  if (!Number.isFinite(acc)) return 100;
  return Math.round(Math.max(0, Math.min(100, acc)) * 10) / 10;
}

/**
 * Consistency score from periodic speed samples (per-second WPM).
 * Based on the coefficient of variation — the steadier the speed,
 * the higher the score (100 = perfectly stable).
 */
export function calcConsistency(samples: SpeedSample[]): number {
  const speeds = samples.map((s) => s.wpm).filter((w) => w > 0);
  if (speeds.length < 2) return 100;
  const mean = speeds.reduce((a, b) => a + b, 0) / speeds.length;
  if (mean <= 0) return 100;
  const variance = speeds.reduce((a, b) => a + (b - mean) ** 2, 0) / speeds.length;
  const cv = Math.sqrt(variance) / mean;
  const consistency = Math.round(Math.max(0, Math.min(100, 100 - cv * 100)));
  return Number.isFinite(consistency) ? consistency : 100;
}

/** Format seconds as mm:ss (or hh:mm:ss beyond an hour). */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  const m = Math.floor((seconds / 60) % 60).toString().padStart(2, '0');
  const h = Math.floor(seconds / 3600);
  if (h > 0) return `${h}:${m}:${s}`;
  return `${m}:${s}`;
}

/** Format raw seconds into a human practice-time label. */
export function formatPracticeTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0m';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${Math.floor(seconds)}s`;
}

/** Split text into words while keeping the trailing space attached. */
export function splitWords(text: string): Array<{ word: string; start: number; end: number }> {
  const words: Array<{ word: string; start: number; end: number }> = [];
  const regex = /\S+\s*/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    words.push({
      word: match[0].trimEnd(),
      start: match.index,
      end: match.index + match[0].length,
    });
  }
  return words;
}
