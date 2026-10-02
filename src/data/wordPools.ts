/* ------------------------------------------------------------------ */
/* TypeMaster — Word Pools for generated / timed modes                 */
/* ------------------------------------------------------------------ */

export const COMMON_WORDS = [
  'the', 'of', 'and', 'to', 'in', 'is', 'you', 'that', 'it', 'he',
  'was', 'for', 'on', 'are', 'as', 'with', 'his', 'they', 'at', 'be',
  'this', 'have', 'from', 'one', 'had', 'by', 'word', 'but', 'not', 'what',
  'all', 'were', 'we', 'when', 'your', 'can', 'said', 'there', 'use', 'each',
  'which', 'she', 'do', 'how', 'their', 'if', 'will', 'up', 'other', 'about',
  'out', 'many', 'then', 'them', 'these', 'so', 'some', 'her', 'would', 'make',
  'like', 'him', 'into', 'time', 'has', 'look', 'two', 'more', 'write', 'go',
  'see', 'number', 'no', 'way', 'could', 'people', 'my', 'than', 'first', 'water',
  'been', 'call', 'who', 'oil', 'its', 'now', 'find', 'long', 'down', 'day',
  'did', 'get', 'come', 'made', 'may', 'part', 'over', 'new', 'sound', 'take',
  'only', 'little', 'work', 'know', 'place', 'year', 'live', 'me', 'back', 'give',
  'most', 'very', 'after', 'thing', 'our', 'just', 'name', 'good', 'sentence', 'man',
  'think', 'say', 'great', 'where', 'help', 'through', 'much', 'before', 'line', 'right',
  'too', 'mean', 'old', 'any', 'same', 'tell', 'boy', 'follow', 'came', 'want',
  'show', 'also', 'around', 'form', 'three', 'small', 'set', 'put', 'end', 'does',
  'another', 'well', 'large', 'must', 'big', 'even', 'such', 'because', 'turn', 'here',
  'why', 'ask', 'went', 'light', 'kind', 'off', 'need', 'house', 'picture', 'try',
  'us', 'again', 'animal', 'point', 'mother', 'world', 'near', 'build', 'self', 'earth',
  'father', 'head', 'stand', 'own', 'page', 'should', 'country', 'found', 'answer', 'school',
  'grow', 'study', 'still', 'learn', 'plant', 'cover', 'food', 'sun', 'four', 'between',
  'state', 'keep', 'eye', 'never', 'last', 'let', 'thought', 'city', 'tree', 'cross',
];

export const SIMILAR_WORDS = [
  'form', 'from', 'quiet', 'quite', 'though', 'through', 'thought', 'tough',
  'accept', 'except', 'affect', 'effect', 'their', 'there', 'these', 'those',
  'weather', 'whether', 'loose', 'lose', 'advice', 'advise', 'practice', 'practise',
  'believe', 'receive', 'achieve', 'relieve', 'perceive', 'deceive',
  'desert', 'dessert', 'personal', 'personnel', 'site', 'sight', 'cite',
  'principal', 'principle', 'stationary', 'stationery', 'complement', 'compliment',
  'board', 'bored', 'brake', 'break', 'peace', 'piece', 'plain', 'plane',
  'write', 'right', 'rite', 'weak', 'week', 'wait', 'weight', 'wear', 'where',
];

export const DIFFICULT_WORDS = [
  'rhythm', 'conscience', 'occasionally', 'necessary', 'embarrass', 'millennium',
  'pronunciation', 'acknowledge', 'bureaucracy', 'conscientious', 'questionnaire',
  'maintenance', 'noticeable', 'separate', 'definitely', 'surprisingly',
  'extraordinary', 'latitude', 'particular', 'phenomenon', 'simultaneously',
  'sophisticated', 'straightforward', 'unprecedented', 'vulnerable', 'widespread',
  'juxtaposition', 'serendipity', 'quintessential', 'idiosyncrasy', 'acquaintance',
];

export const TECH_WORDS = [
  'function', 'variable', 'constant', 'array', 'object', 'string', 'boolean',
  'async', 'await', 'promise', 'callback', 'component', 'render', 'state',
  'props', 'hook', 'router', 'browser', 'server', 'client', 'request',
  'response', 'database', 'schema', 'query', 'index', 'cache', 'token',
  'encrypt', 'deploy', 'commit', 'branch', 'merge', 'debug', 'compile',
  'runtime', 'framework', 'library', 'repository', 'endpoint', 'latency',
  'throughput', 'scalable', 'interface', 'abstract', 'inherit', 'polymorphism',
];

export const NUMBER_WORDS = [
  '2024', '1999', '2025', '1987', '15', '30', '42', '87', '105', '256',
  '50%', '75%', '12.5', '3.14', '0.99', '1,000', '2,500', '84,213',
  '10:30', '09:45', '21:00', '07:15', '05/12', '12/25', '#4821', '$129.99',
  '180cm', '42kg', '-7', '+23', '6:40', '3:33', '77', '90210', '100',
];

export const PUNCTUATION_WORDS = [
  "don't", "isn't", "won't", "can't", "it's", "I'm", "we're", "they're",
  "you've", "shouldn't", "wouldn't", "couldn't", "that's", "there's",
  'hello,', 'yes;', 'wait:', 'stop!', 'really?', '"quote"', "(parenthesis)",
  'well...', 'okay —', 'first,', 'second;', 'third:', 'great!', 'why?',
];

export const CAPITAL_WORDS = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
  'January', 'February', 'August', 'September', 'October', 'November', 'December',
  'London', 'Paris', 'Tokyo', 'Berlin', 'Madrid', 'Toronto', 'Sydney',
  'Alice', 'Robert', 'Charlotte', 'Benjamin', 'Amazon', 'Google', 'TypeMaster',
];

/* Category pools for challenge mode */
export const CHALLENGE_POOLS: Record<string, string[]> = {
  numbers: NUMBER_WORDS,
  capitals: CAPITAL_WORDS,
  punctuation: PUNCTUATION_WORDS,
  difficult: DIFFICULT_WORDS,
  technical: TECH_WORDS,
  similar: SIMILAR_WORDS,
  common: COMMON_WORDS,
};

/** Pick n random items from an array (Fisher–Yates). */
export function sampleWords(pool: string[], n: number): string[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  // repeat pool if not enough items
  const out: string[] = [];
  while (out.length < n) {
    for (const w of copy) {
      if (out.length >= n) break;
      out.push(w);
    }
  }
  return out.slice(0, n);
}

/** Generate a word sequence as typing text. */
export function generateWordText(pool: string[], count: number): string {
  return sampleWords(pool, count).join(' ');
}
