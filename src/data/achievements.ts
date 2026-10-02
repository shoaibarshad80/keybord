import type { Achievement } from '@/lib/typing/types';

/* ------------------------------------------------------------------ */
/* TypeMaster — Achievements (real conditions checked after each test) */
/* ------------------------------------------------------------------ */

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-step',
    name: 'First Step',
    description: 'Complete your first typing test.',
    icon: 'Footprints',
    condition: (p) => p.totalTests >= 1,
  },
  {
    id: 'speedster',
    name: 'Speedster',
    description: 'Reach 60 WPM in any test.',
    icon: 'Zap',
    condition: (p) => p.bestWpm >= 60,
  },
  {
    id: 'fast-fingers',
    name: 'Fast Fingers',
    description: 'Reach 80 WPM in any test.',
    icon: 'Rocket',
    condition: (p) => p.bestWpm >= 80,
  },
  {
    id: 'perfect',
    name: 'Perfect',
    description: 'Achieve 100% accuracy in a test.',
    icon: 'Target',
    condition: (p) => p.bestAccuracy >= 100,
  },
  {
    id: 'on-fire',
    name: 'On Fire',
    description: 'Complete 5 typing tests.',
    icon: 'Flame',
    condition: (p) => p.totalTests >= 5,
  },
  {
    id: 'student',
    name: 'Student',
    description: 'Complete 10 typing tests.',
    icon: 'GraduationCap',
    condition: (p) => p.totalTests >= 10,
  },
  {
    id: 'consistent',
    name: 'Consistent',
    description: 'Achieve a 90% consistency score.',
    icon: 'Activity',
    condition: (p) => p.bestConsistency >= 90,
  },
  {
    id: 'challenger',
    name: 'Challenger',
    description: 'Complete 5 daily challenges.',
    icon: 'Trophy',
    condition: (p) => Object.values(p.dailyChallenges).filter((c) => c.completed).length >= 5,
  },
  {
    id: 'master',
    name: 'Master',
    description: 'Complete all 10 levels.',
    icon: 'Crown',
    condition: (p) => {
      const ids = Object.keys(p.levelStats).map(Number);
      return ids.filter((id) => p.levelStats[id]?.completed).length >= 10;
    },
  },
];

/** Given fresh progress, return newly-satisfied achievements not yet unlocked. */
export function checkAchievements(progress: Achievement['condition'] extends never ? never : Parameters<Achievement['condition']>[0]): Achievement[] {
  return ACHIEVEMENTS.filter((a) => !progress.unlockedAchievements[a.id] && a.condition(progress));
}
