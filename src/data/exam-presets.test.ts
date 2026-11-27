import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXAM_PRESETS,
  isExamPreset,
  buildPresetWordStream,
  evaluatePresetResult,
} from './exam-presets.ts';

test('isExamPreset recognizes all SSC, UK, and Mobile presets', () => {
  for (const id of ['ssc-chsl', 'ssc-dest', 'ssc-deo', 'uk-admin', 'uk-data-entry', 'mobile-2m']) {
    assert.equal(isExamPreset(id), true);
  }
  assert.equal(isExamPreset('top1000'), false);
});

test('buildPresetWordStream supplies prose stream up to minWords', () => {
  const stream = buildPresetWordStream('ssc-chsl', 240);
  const deoStream = buildPresetWordStream('ssc-deo', 240);
  assert.ok(stream.length >= 240);
  assert.ok(stream.includes('administration'));
  assert.notEqual(stream.slice(0, 8).join(' '), deoStream.slice(0, 8).join(' '));
});

test('evaluatePresetResult scores SSC CHSL KDPH and pass status accurately', () => {
  // 1800 keystrokes in 600s = 10,800 KDPH >= 10,500 target
  const pass = evaluatePresetResult('ssc-chsl', {
    netWpm: 36,
    accuracy: 97,
    totalKeystrokes: 1800,
    elapsedSeconds: 600,
    missedWordsCount: 1,
    incorrectChars: 5,
  });
  assert.equal(pass.kdph, 10800);
  assert.equal(pass.fullMistakes, 1);
  assert.equal(pass.halfMistakes, 2);
  assert.equal(pass.passed, true);

  const failAcc = evaluatePresetResult('uk-admin', {
    netWpm: 52,
    accuracy: 92,
    totalKeystrokes: 800,
    elapsedSeconds: 180,
    missedWordsCount: 2,
    incorrectChars: 12,
  });
  assert.equal(failAcc.passed, false);
});

test('all exam presets configure valid positive durations and accuracy gates', () => {
  for (const preset of Object.values(EXAM_PRESETS)) {
    assert.ok(preset.durationSeconds >= 120);
    assert.ok(preset.minAccuracy >= 90);
    assert.ok(preset.passageWords.length > 20);
  }
});

