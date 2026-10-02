/* ------------------------------------------------------------------ */
/* TypeMaster — Global Store (Zustand) + LocalStorage persistence      */
/* ------------------------------------------------------------------ */

'use client';

import { create } from 'zustand';
import type { AppData, Progress, Settings, TestResult } from '@/lib/typing/types';
import {
  getData,
  saveData,
  addHistory,
  mergeKeyHeatmap,
  resetProgress as resetStorage,
  DEFAULT_SETTINGS,
} from '@/lib/typing/storage';
import { checkAchievements } from '@/data/achievements';
import { updateStreak, dateKey } from '@/lib/typing/dateUtils';
import { playSound } from '@/lib/typing/sound';

interface AppState {
  data: AppData;
  hydrated: boolean;
  /** hydrate from localStorage once on mount */
  hydrate: () => void;
  /** persist current data */
  persist: () => void;
  updateSettings: (patch: Partial<Settings>) => void;
  /** record a finished test; returns newly unlocked achievement ids */
  completeTest: (
    result: Omit<TestResult, 'id' | 'date'>,
    keyStats: Record<string, { hits: number; errors: number }>,
    keyMistakes: Record<string, number>,
    wordMistakes: Record<string, number>
  ) => { unlocked: string[]; id: string };
  recordDailyChallenge: (challengeId: string, wpm: number, accuracy: number) => void;
  resetProgress: () => void;
}

function buildUpdatedProgress(
  p: Progress,
  result: Omit<TestResult, 'id' | 'date'>,
  keyStats: Record<string, { hits: number; errors: number }>,
  keyMistakes: Record<string, number>,
  wordMistakes: Record<string, number>
): Progress {
  let next: Progress = { ...p };

  /* global bests */
  next.bestWpm = Math.max(next.bestWpm, result.wpm);
  next.bestAccuracy = Math.max(next.bestAccuracy, result.accuracy);
  next.bestConsistency = Math.max(next.bestConsistency, result.consistency);

  /* level stats + unlocking */
  if (result.mode === 'level' && result.level != null) {
    const id = result.level;
    const stat = next.levelStats[id] ?? {
      bestWpm: 0,
      bestAccuracy: 0,
      completed: false,
      attempts: 0,
    };
    const completed = stat.completed || result.accuracy >= 60; // finishing the passage counts
    next.levelStats = {
      ...next.levelStats,
      [id]: {
        bestWpm: Math.max(stat.bestWpm, result.wpm),
        bestAccuracy: Math.max(stat.bestAccuracy, result.accuracy),
        completed,
        attempts: stat.attempts + 1,
        lastPlayed: result.date ?? new Date().toISOString(),
      },
    };
    if (completed && id >= next.currentLevel && id < 10) {
      next.currentLevel = id + 1;
    }
    if (completed && id === 10) {
      next.masterCompleted = true;
    }
  }

  /* daily challenge record */
  if (result.mode === 'daily' && result.challengeId) {
    const prev = next.dailyChallenges[result.challengeId];
    next.dailyChallenges = {
      ...next.dailyChallenges,
      [result.challengeId]: {
        completed: true,
        wpm: Math.max(prev?.wpm ?? 0, result.wpm),
        accuracy: Math.max(prev?.accuracy ?? 0, result.accuracy),
      },
    };
  }

  /* mistake analysis aggregation */
  const keyMistakesNext = { ...next.keyMistakes };
  for (const [k, v] of Object.entries(keyMistakes)) {
    keyMistakesNext[k] = (keyMistakesNext[k] ?? 0) + v;
  }
  const wordMistakesNext = { ...next.wordMistakes };
  for (const [w, v] of Object.entries(wordMistakes)) {
    wordMistakesNext[w] = (wordMistakesNext[w] ?? 0) + v;
  }
  next = { ...next, keyMistakes: keyMistakesNext, wordMistakes: wordMistakesNext };

  /* heatmap */
  next = mergeKeyHeatmap(next, keyStats);

  /* streak update */
  next = updateStreak(next);

  return next;
}

export const useAppStore = create<AppState>((set, get) => ({
  data: {
    version: 1,
    settings: { ...DEFAULT_SETTINGS },
    progress: {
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
    },
    history: [],
  },
  hydrated: false,

  hydrate: () => {
    const data = getData();
    set({ data, hydrated: true });
  },

  persist: () => {
    saveData(get().data);
  },

  updateSettings: (patch) => {
    set((s) => {
      const data = { ...s.data, settings: { ...s.data.settings, ...patch } };
      saveData(data);
      return { data };
    });
  },

  completeTest: (result, keyStats, keyMistakes, wordMistakes) => {
    const { data } = get();
    const full: TestResult = {
      ...result,
      id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      date: new Date().toISOString(),
    };
    const progress = buildUpdatedProgress(data.progress, result, keyStats, keyMistakes, wordMistakes);

    /* achievements check against fresh progress */
    const unlocked = checkAchievements(progress).map((a) => a.id);
    const finalProgress: Progress = {
      ...progress,
      unlockedAchievements: { ...progress.unlockedAchievements },
    };
    for (const id of unlocked) {
      finalProgress.unlockedAchievements[id] = new Date().toISOString();
    }

    const nextData = addHistory({ ...data, progress: finalProgress }, full);
    saveData(nextData);
    set({ data: nextData });

    /* achievement sound */
    if (unlocked.length > 0) {
      playSound('achievement', nextData.settings.soundEnabled, nextData.settings.volume, nextData.settings.soundProfile);
    }
    return { unlocked, id: full.id };
  },

  recordDailyChallenge: (challengeId, wpm, accuracy) => {
    set((s) => {
      const progress: Progress = {
        ...s.data.progress,
        dailyChallenges: {
          ...s.data.progress.dailyChallenges,
          [challengeId]: { completed: true, wpm, accuracy },
        },
      };
      const data = { ...s.data, progress };
      saveData(data);
      return { data };
    });
  },

  resetProgress: () => {
    const fresh = resetStorage(true);
    set({ data: fresh });
    saveData(fresh);
    playSound('click', fresh.settings.soundEnabled, fresh.settings.volume, fresh.settings.soundProfile);
  },
}));

/** Convenience: current streak week with practiced flags (for Home). */
export function getStreakDays(progress: Progress) {
  const week = [
    { label: 'Mon' }, { label: 'Tue' }, { label: 'Wed' },
    { label: 'Thu' }, { label: 'Fri' }, { label: 'Sat' }, { label: 'Sun' },
  ];
  const today = new Date();
  const day = today.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  return week.map((w, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + mondayOffset + i);
    const y = d.getFullYear();
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    const dd = d.getDate().toString().padStart(2, '0');
    const key = `${y}-${m}-${dd}`;
    return {
      label: w.label,
      key,
      practiced: progress.streak.days.includes(key),
      isToday: key === dateKey(),
      isFuture: d.getTime() > today.getTime(),
    };
  });
}
