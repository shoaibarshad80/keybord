/* ------------------------------------------------------------------ */
/* TypeMaster — LocalStorage Layer                                     */
/* Clean helpers: getData / saveData / updateProgress / addHistory /   */
/* resetProgress                                                       */
/* ------------------------------------------------------------------ */

'use client';

import type { AppData, Progress, Settings, TestResult } from './types';
import { updateStreak } from './dateUtils';

const STORAGE_KEY = 'typemaster:data:v1';
const DATA_VERSION = 1;

export const DEFAULT_SETTINGS: Settings = {
  countdown: true,
  autoFocus: true,
  liveStats: true,
  theme: 'light',
  fontFamily: 'mono',
  fontSize: 'md',
  spacing: 'comfortable',
  soundEnabled: true,
  volume: 0.5,
  correctSound: true,
  errorSound: true,
  soundProfile: 'mechanical',
  showKeyboard: true,
  showErrorMessage: true,
  charHighlight: 'underline',
  caretStyle: 'line',
  highContrast: false,
  reducedMotion: false,
  largeText: false,
};

export const DEFAULT_PROGRESS: Progress = {
  currentLevel: 1,
  levelStats: {},
  bestWpm: 0,
  bestAccuracy: 0,
  bestConsistency: 0,
  totalTests: 0,
  totalTime: 0,
  totalCharacters: 0,
  unlockedAchievements: {},
  streak: { current: 0, longest: 0, lastPracticeDate: '', days: [] },
  dailyChallenges: {},
  keyMistakes: {},
  wordMistakes: {},
  keyHeatmap: {},
};

function defaultData(): AppData {
  return {
    version: DATA_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    progress: {
      ...DEFAULT_PROGRESS,
      levelStats: {},
      unlockedAchievements: {},
      streak: { current: 0, longest: 0, lastPracticeDate: '', days: [] },
      dailyChallenges: {},
      keyMistakes: {},
      wordMistakes: {},
      keyHeatmap: {},
    },
    history: [],
  };
}

/** Migrate / patch partial data so the app never crashes on old or corrupt data. */
function normalize(raw: unknown): AppData {
  const base = defaultData();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<AppData>;
  return {
    version: DATA_VERSION,
    settings: { ...base.settings, ...(r.settings ?? {}) },
    progress: {
      ...base.progress,
      ...(r.progress ?? {}),
      streak: { ...base.progress.streak, ...(r.progress?.streak ?? {}) },
      levelStats: { ...(r.progress?.levelStats ?? {}) },
      unlockedAchievements: { ...(r.progress?.unlockedAchievements ?? {}) },
      dailyChallenges: { ...(r.progress?.dailyChallenges ?? {}) },
      keyMistakes: { ...(r.progress?.keyMistakes ?? {}) },
      wordMistakes: { ...(r.progress?.wordMistakes ?? {}) },
      keyHeatmap: { ...(r.progress?.keyHeatmap ?? {}) },
    },
    history: Array.isArray(r.history) ? r.history.slice(-500) : [],
  };
}

/** Read the full app data from LocalStorage (safe on missing/corrupt data). */
export function getData(): AppData {
  if (typeof window === 'undefined') return defaultData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultData();
    return normalize(JSON.parse(raw));
  } catch {
    return defaultData();
  }
}

/** Persist the full app data to LocalStorage. */
export function saveData(data: AppData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* storage full or unavailable — fail silently */
  }
}

/** Immutable progress update helper. */
export function updateProgress(data: AppData, patch: (p: Progress) => Progress): AppData {
  return { ...data, progress: patch(data.progress) };
}

/** Append a test result to history (newest first, capped) + bump counters + streak. */
export function addHistory(data: AppData, result: TestResult): AppData {
  const history = [result, ...data.history].slice(0, 500);
  const progress = updateStreak({
    ...data.progress,
    totalTests: data.progress.totalTests + 1,
    totalTime: data.progress.totalTime + result.time,
    totalCharacters: data.progress.totalCharacters + result.characters,
  });
  return { ...data, history, progress };
}

/** Merge per-key heatmap statistics gathered during a test. */
export function mergeKeyHeatmap(
  progress: Progress,
  stats: Record<string, { hits: number; errors: number }>
): Progress {
  const heatmap = { ...progress.keyHeatmap };
  for (const [key, s] of Object.entries(stats)) {
    const prev = heatmap[key] ?? { hits: 0, errors: 0 };
    heatmap[key] = { hits: prev.hits + s.hits, errors: prev.errors + s.errors };
  }
  return { ...progress, keyHeatmap: heatmap };
}

/** Complete wipe of all progress (keeps settings unless requested). */
export function resetProgress(keepSettings = true): AppData {
  const current = getData();
  const fresh = defaultData();
  return keepSettings ? { ...fresh, settings: current.settings } : fresh;
}
