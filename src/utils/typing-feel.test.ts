import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGhostLoop, deriveGoal, handsMode, hideHands, raceRematch, smoothPace, ghostCharacterX } from './typing-feel.ts';
import { getRandomWords, TOP_1000_WORDS } from '../data/wordbanks.ts';
import { practiceSentences } from '../data/practice-sentences.ts';

test('goal uses the most recent explicitly qualified comparable score', () => {
  const history = [
    { comparisonKey: 'time-60', netWpm: 999, qualified: false },
    { comparisonKey: 'time-60', netWpm: 450 },
    { comparisonKey: 'words-25', netWpm: 95, qualified: true },
    { comparisonKey: 'time-60', netWpm: 71, qualified: true },
    { comparisonKey: 'time-60', netWpm: 82, qualified: true },
  ];
  assert.equal(deriveGoal('time-60', history), 71);
  assert.equal(deriveGoal('time-15', history), 50);
});

test('ghost has one pending frame and stops on pause, reset and reduced motion', () => {
  let allowed = true;
  let frames = 0;
  let id = 0;
  const pending = new Map<number, FrameRequestCallback>();
  const tick = () => {
    for (const [handle, frame] of [...pending]) {
      pending.delete(handle);
      frame(50);
    }
  };
  const loop = createGhostLoop(frame => {
    pending.set(++id, frame);
    return id;
  }, handle => pending.delete(handle), () => frames++, () => allowed);
  loop.start();
  loop.start();
  assert.equal(pending.size, 1);
  tick();
  assert.equal(frames, 1);
  loop.stop();
  tick();
  assert.equal(pending.size, 0);
  loop.start();
  allowed = false;
  tick();
  loop.start();
  assert.equal(pending.size, 0);
  assert.equal(frames, 1);
});

test('stored Hands modes restore the intended focused state', () => {
  assert.equal(handsMode(null), 'on');
  assert.equal(handsMode('invalid'), 'on');
  for (const state of ['auto','on','off'] as const) {
    assert.equal(handsMode(state), state);
    assert.equal(hideHands(state, false), state === 'off');
    assert.equal(hideHands(state, true), state !== 'on');
  }
});

test('drills avoid immediate repeats across batches and sentences are complete', () => {
  assert.equal(new Set(TOP_1000_WORDS).size, TOP_1000_WORDS.length);
  assert.ok(!TOP_1000_WORDS.includes('copyright'));
  const words = getRandomWords(120, ['one', 'two'], 'two');
  assert.equal(words[0], 'one');
  assert.ok(words.slice(1).every((word, i) => word !== words[i]));
  assert.equal(new Set(practiceSentences).size, 48);
  assert.ok(practiceSentences.every(line => /^[A-Z].*\.$/.test(line)));
});

test('only faster, qualified runs with 90% accuracy advance an existing race target', () => {
  assert.deepEqual(raceRematch(58,56,99,true), {wpm:58,retry:true});
  assert.deepEqual(raceRematch(58,58,99,true), {wpm:58,retry:true});
  assert.deepEqual(raceRematch(58,70,89.9,true), {wpm:58,retry:true});
  assert.deepEqual(raceRematch(58,70,90,true), {wpm:70,retry:false});
  assert.deepEqual(raceRematch(58,70,99,false), {wpm:58,retry:true});
  assert.equal(raceRematch(undefined,70,89.9,true), undefined);
});

test('header pace smoothing damps a transient dip and follows a sustained change', () => {
  const oneSample = smoothPace(2, -4, .25);
  assert.ok(oneSample > 0);
  assert.ok(smoothPace(oneSample, -4, 3) < -3);
  assert.equal(smoothPace(undefined, 3, 0), 3);
});

test('ghost interpolates through the space between words without a pause', () => {
  const lefts = [0, 10, 20];
  assert.equal(ghostCharacterX(2.5, lefts, 30, 46), 25);
  assert.equal(ghostCharacterX(3, lefts, 30, 46), 30);
  assert.equal(ghostCharacterX(3.5, lefts, 30, 46), 38);
  assert.equal(ghostCharacterX(4, lefts, 30, 46), 46);
  assert.equal(ghostCharacterX(3.5, lefts, 30), 30);
});
