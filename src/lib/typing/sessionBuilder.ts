/* ------------------------------------------------------------------ */
/* TypeMaster — Test Session Builder                                   */
/* Builds target text + config for every practice/level mode           */
/* ------------------------------------------------------------------ */

import type { TestMode } from '@/lib/typing/types';
import { LEVELS, getLevel } from '@/data/levels';
import { getChallengeForDate, DAILY_CHALLENGES } from '@/data/challenges';
import {
  COMMON_WORDS,
  SIMILAR_WORDS,
  DIFFICULT_WORDS,
  TECH_WORDS,
  NUMBER_WORDS,
  PUNCTUATION_WORDS,
  CAPITAL_WORDS,
  CHALLENGE_POOLS,
  generateWordText,
} from '@/data/wordPools';
import { dayOfYear } from '@/lib/typing/dateUtils';

export interface TestConfig {
  mode: TestMode;
  level?: number;
  duration?: number; // timed mode length in seconds
  challengeId?: string;
  category?: string;
  label: string;
  sublabel?: string;
  targetWpm?: number;
  targetAccuracy?: number;
}

export interface BuiltTest {
  config: TestConfig;
  text: string;
}

function pickFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Pick a paragraph pool string for paragraph-style modes. */
function randomParagraph(): string {
  const all = LEVELS.flatMap((l) => l.paragraphs);
  return pickFrom(all);
}

/** Adaptive difficulty from prior performance. */
function adaptivePool(bestWpm: number, bestAccuracy: number): string[] {
  if (bestWpm === 0) return COMMON_WORDS;
  if (bestWpm < 30) return COMMON_WORDS;
  if (bestWpm < 45) return bestAccuracy >= 90 ? SIMILAR_WORDS : COMMON_WORDS;
  if (bestWpm < 60) return bestAccuracy >= 90 ? TECH_WORDS : SIMILAR_WORDS;
  return bestAccuracy >= 90 ? DIFFICULT_WORDS : TECH_WORDS;
}

export function buildTest(config: TestConfig): BuiltTest {
  switch (config.mode) {
    case 'level': {
      const level = getLevel(config.level ?? 1) ?? LEVELS[0];
      return { config: { ...config, label: `Level ${level.id} · ${level.name}` }, text: pickFrom(level.paragraphs) };
    }
    case 'quick': {
      const words = config.duration && config.duration <= 15 ? 60 : config.duration && config.duration <= 30 ? 110 : 220;
      return { config: { ...config, label: `Quick Test · ${config.duration}s` }, text: generateWordText(COMMON_WORDS, words) };
    }
    case 'paragraph':
      return { config: { ...config, label: 'Paragraph Mode' }, text: randomParagraph() };
    case 'words':
      return { config: { ...config, label: 'Words Mode · 50 words' }, text: generateWordText(COMMON_WORDS, 50) };
    case 'accuracy':
      return {
        config: { ...config, label: 'Accuracy Mode', sublabel: 'Precision first — every error counts' },
        text: `${generateWordText(SIMILAR_WORDS, 22)} ${generateWordText(DIFFICULT_WORDS, 10)}`,
      };
    case 'speed':
      return {
        config: { ...config, label: 'Speed Mode', sublabel: 'Go fast — flow over perfection' },
        text: generateWordText(COMMON_WORDS, 90),
      };
    case 'challenge': {
      const pool = CHALLENGE_POOLS[config.category ?? 'mixed'] ?? [...NUMBER_WORDS, ...PUNCTUATION_WORDS, ...CAPITAL_WORDS, ...TECH_WORDS, ...DIFFICULT_WORDS];
      return {
        config: { ...config, label: `Challenge · ${config.category ?? 'mixed'}` },
        text: generateWordText(pool, 35),
      };
    }
    case 'adaptive': {
      return {
        config: { ...config, label: 'Adaptive Mode', sublabel: 'Tuned to your recent performance' },
        text: generateWordText(adaptivePool(config.targetWpm ?? 0, config.targetAccuracy ?? 0), 60),
      };
    }
    case 'daily': {
      const challenge =
        (config.challengeId && DAILY_CHALLENGES.find((c) => c.id === config.challengeId)) ||
        getChallengeForDate(dayOfYear());
      return {
        config: {
          ...config,
          challengeId: challenge.id,
          label: `Daily Challenge · ${challenge.title}`,
          targetWpm: challenge.targetWpm,
          targetAccuracy: challenge.targetAccuracy,
        },
        text: challenge.text,
      };
    }
    default:
      return { config: { ...config, label: 'Practice' }, text: randomParagraph() };
  }
}

/** True when the mode is governed by a countdown timer rather than text length. */
export function isTimedMode(config: TestConfig): boolean {
  return config.mode === 'quick' && typeof config.duration === 'number' && config.duration > 0;
}
