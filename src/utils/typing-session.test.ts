import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateMetrics } from './metrics.ts';
import { characterBreakdown, keyPractice, createSession, targetedDrill, mistakeDrill, latencyStats } from './typing-session.ts';
import { NUMBERS_PUNCTUATION_WORDS } from '../data/wordbanks.ts';

test('unified sample and live metrics use character units and round once', () => {
  const sample = calculateMetrics(290, 10, 60, [58, 58, 58]);
  assert.deepEqual([sample.rawWpm, sample.netWpm, sample.accuracy, sample.consistency, sample.accuracyTax],
    [60, 58, 96.7, 100, 2]);
  assert.equal(calculateMetrics(995, 5, 180).netWpm, 66);
  assert.equal(calculateMetrics(0, 3, 30).accuracy, 0);
});

test('deleted correct characters never inflate net speed across words or whole-word deletion', () => {
  const s = createSession();
  for (const char of 'cat cat') s.record('cat', char, char, 1);
  s.erase(3);
  s.erase(1);
  s.erase(1);
  s.record('cat', 't', 't', 2);
  assert.equal(s.retained, 3);
  const score = calculateMetrics(s.log.length, 0, 12, [], s.retained);
  assert.deepEqual([score.netWpm, score.rawWpm, score.accuracy], [3, 8, 100]);
});

test('backspacing keeps first-stroke mistakes and blames the expected key', () => {
  const s = createSession();
  s.record('red', 'r', 't', 0);
  s.erase(1);
  s.record('red', 'r', 'r', 100);
  assert.equal(s.keys.t, undefined);
  assert.deepEqual(s.keys.r, { total: 2, errors: 1 });
  assert.deepEqual([...s.misses], ['red']);
  assert.equal(s.retained, 1);
  assert.equal(s.log[0].char, 't');
});

test('blocked attempts do not consume committed positions', () => {
  const s = createSession();
  s.record('abc', 'a', 'a', 0);
  s.record('abc', 'b', 'x', 110, false);
  s.erase(1);
  assert.equal(s.retained, 0);
  assert.equal(s.keys.b.errors, 1);
});

test('valid bigrams retain latency and never bridge corrections, words or pauses', () => {
  const s = createSession();
  s.record('the', 't', 't', 0);
  s.record('the', 'h', 'h', 173);
  assert.equal(s.log[1].deltaMs, 173);
  assert.equal(s.log[1].prevChar, 't');
  s.erase(1);
  s.record('the', 'h', 'h', 350);
  s.record('the', 'e', 'e', 7000);
  s.record('the', ' ', ' ', 7200);
  s.record('a', 'a', 'a', 7400);
  assert.ok(s.log.slice(2).every(k => !k.prevChar));
  const { keys, pairs } = latencyStats(s.log);
  assert.deepEqual(Object.keys(pairs), ['T→H']);
  assert.equal(pairs['T→H'].totalMs, 173);
  assert.equal(keys.h.count, 1);
});

test('rare pairs and numeric targets never trigger generic fallback', () => {
  assert.deepEqual(targetedDrill(['quiz', '12.40'], ['the', 'and'], ['qu', '.4']), ['quiz', '12.40']);
  assert.deepEqual(targetedDrill([], ['and'], ['zx']), []);
});

test('every punctuation target is directly typeable on an ASCII keyboard', () => {
  assert.ok(NUMBERS_PUNCTUATION_WORDS.length >= 141);
  for (const word of NUMBERS_PUNCTUATION_WORDS) assert.match(word, /^[!-~]+$/);
});

test('mistake drills prioritise the most frequently missed expected keys', () => {
  const s = createSession();
  s.record('cat', 'a', 'x', 0);
  s.record('quiz', 'q', 'w', 110);
  s.erase(1);
  s.record('quiz', 'q', 'x', 330);
  assert.deepEqual(mistakeDrill(s.misses, s.keys), ['quiz', 'cat']);
});

test('session record respects ignoreAccents default OFF and 1:1 ß -> s when ON', () => {
  const strictSession = createSession();
  assert.equal(strictSession.record('schön', 'ö', 'o', 100), false);
  assert.equal(strictSession.record('straße', 'ß', 's', 200), false);
  assert.equal(strictSession.record('straße', 'ß', 'ß', 300), true);
  assert.equal(strictSession.retained, 1);

  const foldedSession = createSession();
  assert.equal(foldedSession.record('schön', 'ö', 'o', 100, true, true), true);
  assert.equal(foldedSession.record('mañana', 'ñ', 'n', 200, true, true), true);
  assert.equal(foldedSession.record('café', 'é', 'e', 300, true, true), true);
  assert.equal(foldedSession.record('açúcar', 'ç', 'c', 400, true, true), true);
  assert.equal(foldedSession.record('straße', 'ß', 's', 500, true, true), true);
  assert.equal(foldedSession.retained, 5);
});

test('committed output separates incorrect, overflow and skipped characters', () => {
  assert.deepEqual(characterBreakdown(['cat','dog','word'], ['cx','dogz'], 2, 'wo'),
    { correct: 7, incorrect: 1, extra: 1, missed: 1 });
});

test('rare targets expand into relevant pairs even with one match', () => {
  assert.deepEqual(keyPractice(['quiz'], ['the','and'], ['q']), ['quiz','qu','q']);
  assert.deepEqual(keyPractice([], ['the'], ['zx']), ['zx']);
});

test('repeated corrections preserve expected-key history and calculator parity', () => {
  const session = createSession();
  for (let i = 0; i < 500; i++) {
    session.record('red', 'r', 'x', i * 3);
    session.erase(1);
    session.record('red', 'r', 'r', i * 3 + 1);
    session.erase(1);
  }
  for (const c of 'red') session.record('red', c, c, 2000);
  assert.equal(session.keys.r.errors, 500);
  assert.deepEqual([...session.misses], ['red']);
  assert.equal(session.retained, 3);
  assert.equal(calculateMetrics(503,500,12,[],session.retained).netWpm, calculateMetrics(3,0,12).netWpm);
});

test('numeric practice preserves printable ASCII tokens through drills', () => {
  const drill = keyPractice([], NUMBERS_PUNCTUATION_WORDS, ['1','%']);
  assert.ok(drill.length > 0);
  for (const token of drill) assert.match(token, /^[!-~]+$/);
});
