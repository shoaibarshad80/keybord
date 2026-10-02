/* ------------------------------------------------------------------ */
/* TypeMaster — Core Data Models                                       */
/* ------------------------------------------------------------------ */

export type TestMode =
  | 'level'
  | 'quick'
  | 'paragraph'
  | 'words'
  | 'accuracy'
  | 'speed'
  | 'challenge'
  | 'adaptive'
  | 'daily';

export interface Settings {
  /* General */
  countdown: boolean;
  autoFocus: boolean;
  liveStats: boolean;
  /* Appearance */
  theme: 'light' | 'dark' | 'system';
  fontFamily: 'mono' | 'sans' | 'serif';
  fontSize: 'sm' | 'md' | 'lg';
  spacing: 'compact' | 'comfortable';
  /* Sound */
  soundEnabled: boolean;
  volume: number; // 0 - 1
  correctSound: boolean;
  errorSound: boolean;
  soundProfile: 'mechanical' | 'typewriter' | 'soft' | 'digital';
  /* Typing */
  showKeyboard: boolean;
  showErrorMessage: boolean;
  charHighlight: 'underline' | 'box' | 'bg';
  caretStyle: 'line' | 'block' | 'underline';
  /* Accessibility */
  highContrast: boolean;
  reducedMotion: boolean;
  largeText: boolean;
}

export interface LevelStat {
  bestWpm: number;
  bestAccuracy: number;
  completed: boolean;
  attempts: number;
  lastPlayed?: string;
}

export interface StreakData {
  current: number;
  longest: number;
  lastPracticeDate: string; // yyyy-mm-dd
  days: string[]; // sorted list of practiced yyyy-mm-dd
}

export interface Progress {
  currentLevel: number; // highest unlocked level (1-10)
  levelStats: Record<number, LevelStat>;
  bestWpm: number;
  bestAccuracy: number;
  bestConsistency: number;
  totalTests: number;
  totalTime: number; // seconds of practice
  totalCharacters: number;
  unlockedAchievements: Record<string, string>; // id -> unlocked date
  streak: StreakData;
  dailyChallenges: Record<string, { completed: boolean; wpm: number; accuracy: number }>;
  keyMistakes: Record<string, number>; // expected key -> mistake count
  wordMistakes: Record<string, number>; // word -> mistake count
  keyHeatmap: Record<string, { hits: number; errors: number }>;
  masterCompleted?: boolean;
}

export interface TestResult {
  id: string;
  date: string; // ISO timestamp
  mode: TestMode;
  level: number | null;
  challengeId?: string;
  label?: string;
  wpm: number;
  accuracy: number;
  errors: number;
  characters: number;
  correctChars: number;
  time: number; // seconds
  consistency: number;
}

export interface AppData {
  version: number;
  settings: Settings;
  progress: Progress;
  history: TestResult[];
}

/* Typing session (live state, not persisted) */
export interface SpeedSample {
  t: number; // seconds elapsed
  wpm: number;
  accuracy: number;
}

/* ------------------------------------------------------------------ */
/* Levels & Challenges                                                 */
/* ------------------------------------------------------------------ */

export interface Level {
  id: number;
  name: string;
  difficulty: 'Beginner' | 'Easy' | 'Medium' | 'Hard' | 'Expert' | 'Master';
  stars: number; // 1-5
  description: string;
  focus: string[];
  paragraphs: string[];
}

export interface DailyChallenge {
  id: string;
  category: string;
  title: string;
  description: string;
  difficulty: number; // 1-5
  targetWpm: number;
  targetAccuracy: number;
  text: string;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  condition: (p: Progress) => boolean;
}
