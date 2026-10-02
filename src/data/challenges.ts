import type { DailyChallenge } from '@/lib/typing/types';

/* ------------------------------------------------------------------ */
/* TypeMaster — Daily Challenges (selected deterministically by date)  */
/* ------------------------------------------------------------------ */

export const DAILY_CHALLENGES: DailyChallenge[] = [
  {
    id: 'tech-innovation',
    category: 'Technical Terms',
    title: 'Technology & Innovation',
    description: 'Type a passage about modern technology and innovation trends.',
    difficulty: 4,
    targetWpm: 60,
    targetAccuracy: 95,
    text: 'Technology moves fast: artificial intelligence, cloud computing, and edge devices are reshaping industries at 3.5x the pace of the previous decade. Teams that adapt quickly — testing ideas, shipping updates weekly — consistently outperform slower rivals by 40% or more.',
  },
  {
    id: 'numbers-financial',
    category: 'Numbers',
    title: 'Quarterly Report Rush',
    description: 'Dense with figures, percentages, and currency values.',
    difficulty: 4,
    targetWpm: 45,
    targetAccuracy: 94,
    text: 'Revenue reached $2,480,500 in Q3 2025, up 18.6% year over year; operating costs fell 7.2% to $912,300, and net margin improved to 31.4% from 24.8% one year earlier.',
  },
  {
    id: 'capitals-geography',
    category: 'Capital Letters',
    title: 'World Tour',
    description: 'Proper nouns, cities, and capitals demand precise shift control.',
    difficulty: 3,
    targetWpm: 50,
    targetAccuracy: 94,
    text: 'María flew from Madrid to Tokyo via Istanbul, stopping briefly in Prague, Vienna, and Copenhagen; her favorite stop was Lisbon, where the streets of Alfama glow at sunset.',
  },
  {
    id: 'punctuation-editor',
    category: 'Punctuation',
    title: 'Editor\'s Desk',
    description: 'Commas, quotes, semicolons, and dashes everywhere.',
    difficulty: 3,
    targetWpm: 50,
    targetAccuracy: 95,
    text: '"Revise it," the editor insisted; "cut the fluff, keep the facts, and — for once — answer the reader\'s real question: why should anyone care about this story?"',
  },
  {
    id: 'difficult-words',
    category: 'Difficult Words',
    title: 'Tongue-Twister Typing',
    description: 'Tricky spellings that punish rushing.',
    difficulty: 5,
    targetWpm: 40,
    targetAccuracy: 93,
    text: 'Conscientious typists occasionally question whether the necessary rhythm of accurate keystrokes — particularly through notoriously difficult vocabulary — can genuinely become second nature; surprisingly, it definitely can.',
  },
  {
    id: 'speed-marathon',
    category: 'Speed Challenge',
    title: 'Sprint Marathon',
    description: 'A long passage built for raw speed. Don\'t look down!',
    difficulty: 4,
    targetWpm: 65,
    targetAccuracy: 92,
    text: 'Speed is a skill built from thousands of small repetitions, and every keystroke teaches your fingers something your conscious mind will never notice; trust the practice, keep your eyes forward, and let momentum carry the words across the screen like water finding its way downhill.',
  },
  {
    id: 'accuracy-laser',
    category: 'Accuracy Challenge',
    title: 'Laser Focus',
    description: 'High accuracy target. Slow is smooth; smooth is fast.',
    difficulty: 3,
    targetWpm: 45,
    targetAccuracy: 98,
    text: 'The master archer releases fewer arrows than the eager student, yet lands nearly every shot; typing rewards the same patient precision, where each deliberate press builds the calm accuracy that speed eventually follows.',
  },
  {
    id: 'mixed-chaos',
    category: 'Mixed Challenge',
    title: 'Kitchen Sink',
    description: 'Numbers, symbols, capitals, and punctuation all at once.',
    difficulty: 5,
    targetWpm: 45,
    targetAccuracy: 93,
    text: 'On 14 March 2026, build v4.2.1 shipped with 27 fixes: latency fell 38ms, uptime hit 99.97%, and support tickets dropped from 1,840 to 612 — "a record quarter," said CEO Dana Whitfield.',
  },
  {
    id: 'code-review',
    category: 'Technical Terms',
    title: 'Late Night Code Review',
    description: 'Symbols and syntax straight from a pull request.',
    difficulty: 4,
    targetWpm: 45,
    targetAccuracy: 93,
    text: 'if (user.isActive && attempts < 3) { await session.refresh(); return { status: 200, body: "ok" }; } // TODO: log failed auth events after 5 tries',
  },
  {
    id: 'common-flow',
    category: 'Common Words',
    title: 'Easy Flow',
    description: 'A relaxed challenge with everyday vocabulary.',
    difficulty: 2,
    targetWpm: 55,
    targetAccuracy: 95,
    text: 'A good morning starts with a warm cup of tea, a quiet room, and a few pages of a book that makes you think; there is no rush, no noise, and nothing to prove to anyone at all.',
  },
  {
    id: 'similar-traps',
    category: 'Difficult Words',
    title: 'Trap Words',
    description: 'Similar-looking words designed to trip careless fingers.',
    difficulty: 4,
    targetWpm: 45,
    targetAccuracy: 94,
    text: 'Whether the weather permits or not, we will walk through the quiet, quite beautiful forest; we accept everyone except those who confuse their map with ours, though we forgive them quickly.',
  },
  {
    id: 'history-dates',
    category: 'Numbers',
    title: 'Timeline of Invention',
    description: 'A passage full of years, quantities, and milestones.',
    difficulty: 3,
    targetWpm: 48,
    targetAccuracy: 94,
    text: 'In 1440 Gutenberg built his press; by 1876 Bell transmitted speech over wire; in 1947 the transistor arrived; and on 29 October 1969, the first ARPANET message traveled from UCLA to Stanford — only 2 letters survived the crash.',
  },
];

/**
 * Deterministically pick today's challenge based on the day of the year.
 * All users / all days get a stable rotation without any backend.
 */
export function getChallengeForDate(dayOfYear: number): DailyChallenge {
  return DAILY_CHALLENGES[dayOfYear % DAILY_CHALLENGES.length];
}
