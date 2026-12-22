import { charsMatch } from '../scripts/keyboard-map.ts';

export interface Stroke {
  char: string;
  expectedChar: string;
  timestamp: number;
  isCorrect: boolean;
  prevChar: string;
  deltaMs: number;
}

// Attempts are permanent for coaching. Only committed positions contribute to net speed.
export function createSession() {
  const log: Stroke[] = [];
  const misses = new Set<string>();
  const keys: Record<string, { total: number; errors: number }> = Object.create(null);
  const committed: boolean[] = [];
  let retained = 0;
  let previous: Stroke | undefined;
  return {
    log, misses, keys,
    get retained() { return retained; },
    record(word: string, expected: string, char: string, timestamp: number, accepted = true, ignoreAccents = false) {
      const isCorrect = charsMatch(char, expected, ignoreAccents);
      const deltaMs = previous ? timestamp - previous.timestamp : 0;
      const prevChar = previous?.isCorrect && isCorrect && previous.char !== ' ' &&
        char !== ' ' && deltaMs > 0 && deltaMs < 5000 ? previous.char : '';
      previous = { expectedChar: expected, char, isCorrect, timestamp, prevChar, deltaMs };
      log.push(previous);
      if (!isCorrect) misses.add(word);
      if (expected && expected !== ' ') {
        const stat = keys[expected] ??= { total: 0, errors: 0 };
        stat.total++;
        if (!isCorrect) stat.errors++;
      }
      if (accepted) {
        committed.push(isCorrect);
        if (isCorrect) retained++;
      }
      return isCorrect;
    },
    erase(count: number) {
      previous = undefined;
      while (count-- > 0 && committed.length) if (committed.pop()) retained--;
    }
  };
}

// Include only pairs actually typed together. Corrections break the chain.
export function latencyStats(log: Stroke[]) {
  type Sample = { count: number; totalMs: number };
  const keys: Record<string, Sample> = Object.create(null);
  const pairs: Record<string, Sample> = Object.create(null);
  function add(bucket: Record<string, Sample>, label: string, ms: number) {
    const sample = bucket[label] ??= { totalMs: 0, count: 0 };
    sample.totalMs += ms;
    sample.count++;
  }
  for (const k of log) {
    if (!k.isCorrect || k.char === ' ' || k.deltaMs <= 0 || k.deltaMs >= 5000) continue;
    add(keys, k.expectedChar.toLowerCase(), k.deltaMs);
    if (k.prevChar) add(pairs, k.prevChar.toUpperCase() + '→' + k.char.toUpperCase(), k.deltaMs);
  }
  return { keys, pairs };
}

export function mistakeDrill(words: Set<string>, keys: ReturnType<typeof createSession>['keys']) {
  const priority = (word: string) => Array.from(word).reduce((sum, ch) => sum + (keys[ch]?.errors ?? 0), 0);
  return [...words].filter(word => word && !/\s/u.test(word))
    .sort((a, b) => priority(b) - priority(a));
}

// Preserve the user's actual words and adjacent pairs, including rare symbols and digits.
export function targetedDrill(words: string[], corpus: string[], targets: string[]) {
  const pool = [...new Set([...words, ...corpus])].filter(w => w && !/\s/u.test(w));
  const matches = targets.filter(Boolean).map(target =>
    pool.filter(word => word.toLowerCase().includes(target.toLowerCase())));
  const drill = new Set<string>();
  for (let i = 0; i < 30; i++) {
    for (const list of matches) if (list[i]) drill.add(list[i]);
    if (drill.size >= 30) break;
  }
  return [...drill].slice(0, 30);
}

// Count final output separately from attempts. A timed run may stop mid-word.
export function characterBreakdown(words: string[], inputs: string[], index: number, current: string, fold = false) {
  const result = { correct: 0, incorrect: 0, extra: 0, missed: 0 };
  for (let i = 0; i <= index && i < words.length; i++) {
    const typed = Array.from(i === index ? current : inputs[i] ?? '');
    const target = Array.from(words[i]);
    typed.forEach((char, j) => {
      if (j >= target.length) result.extra++;
      else if (charsMatch(char, target[j], fold)) result.correct++;
      else result.incorrect++;
    });
    if (i < index) {
      result.missed += Math.max(0, target.length - typed.length);
      if (typed.length >= target.length) result.correct++; // Accepted separator
    }
  }
  return result;
}

export function keyPractice(words: string[], corpus: string[], keys: string[]) {
  const matches = targetedDrill(words, corpus, keys);
  if (matches.length >= 8) return matches;
  const pairs = new Set<string>();
  for (const word of matches) {
    const chars = Array.from(word);
    chars.slice(1).forEach((ch, i) => {
      const pair = chars[i] + ch;
      if (keys.some(key => pair.toLowerCase().includes(key.toLowerCase()))) pairs.add(pair);
    });
  }
  return [...new Set([...matches, ...pairs, ...keys.filter(k => /^[^\s]+$/u.test(k))])];
}
