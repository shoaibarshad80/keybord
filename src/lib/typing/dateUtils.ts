/* ------------------------------------------------------------------ */
/* TypeMaster — Date & Streak Utilities                                */
/* ------------------------------------------------------------------ */

/** Get local date key in yyyy-mm-dd format. */
export function dateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Add n days to a date key string, returning a new key. */
export function addDaysKey(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + n);
  return dateKey(dt);
}

/** Day of year (1-based) — used for deterministic daily challenge selection. */
export function dayOfYear(d: Date = new Date()): number {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 86400000);
}

/** Update the streak inside a Progress object given a practice event "today". */
export function updateStreak(
  progress: { streak?: { current: number; longest: number; lastPracticeDate: string; days?: string[] } },
  todayKey: string = dateKey()
): typeof progress {
  const streak = progress.streak ?? { current: 0, longest: 0, lastPracticeDate: '', days: [] };
  const days = streak.days ?? [];
  if (streak.lastPracticeDate === todayKey) {
    return progress; // already counted today
  }
  const yesterday = addDaysKey(todayKey, -1);
  const isNewDay = !days.includes(todayKey);
  const nextDays = isNewDay ? [...days, todayKey].sort() : days;
  let current: number;
  if (streak.lastPracticeDate === yesterday) {
    current = streak.current + 1;
  } else {
    current = 1;
  }
  const longest = Math.max(streak.longest ?? 0, current);
  return {
    ...progress,
    streak: { current, longest, lastPracticeDate: todayKey, days: nextDays },
  };
}

export interface WeekDay {
  label: string;
  key: string;
  practiced: boolean;
  isToday: boolean;
  isFuture: boolean;
}

/** Build the current Monday → Sunday week for the streak display. */
export function currentWeek(today: Date = new Date()): WeekDay[] {
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const day = today.getDay(); // 0 = Sun
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(today);
  monday.setDate(today.getDate() + mondayOffset);
  return labels.map((label, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const key = dateKey(d);
    return {
      label,
      key,
      practiced: false, // filled by caller
      isToday: key === dateKey(today),
      isFuture: d.getTime() > today.getTime() && key !== dateKey(today),
    };
  });
}

/** Friendly greeting based on the hour. */
export function getGreeting(d: Date = new Date()): string {
  const h = d.getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

/** Format an ISO date as a readable display string. */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
    ' ' +
    d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}
