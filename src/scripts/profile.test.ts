import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CRAFT_RANKS,
  getCraftRankForLevel,
  getLevelForXp,
  getXpProgressForLevel,
} from './profile.ts';

test('getLevelForXp clamps invalid and negative XP safely to Level 1', () => {
  assert.equal(getLevelForXp(0), 1);
  assert.equal(getLevelForXp(-500), 1);
  assert.equal(getLevelForXp(Number.NaN), 1);
  assert.equal(getLevelForXp(99), 1);
  assert.equal(getLevelForXp(100), 2);
  assert.equal(getLevelForXp(309), 2);
  assert.equal(getLevelForXp(400), 3);
  assert.equal(getLevelForXp(4900), 8);
});

test('getCraftRankForLevel maps L1-L8+ to the Typist Craft Ladder', () => {
  assert.equal(CRAFT_RANKS.length, 8);
  assert.equal(getCraftRankForLevel(0).id, 'novice');
  assert.equal(getCraftRankForLevel(1).name, 'Novice');
  assert.equal(getCraftRankForLevel(2).name, 'Apprentice');
  assert.equal(getCraftRankForLevel(3).name, 'Tactile');
  assert.equal(getCraftRankForLevel(4).name, 'Flow');
  assert.equal(getCraftRankForLevel(5).name, 'Precision');
  assert.equal(getCraftRankForLevel(6).name, 'Virtuoso');
  assert.equal(getCraftRankForLevel(7).name, 'Maestro');
  assert.equal(getCraftRankForLevel(8).name, 'Legend');
  assert.equal(getCraftRankForLevel(12).name, 'Legend');
  assert.equal(getCraftRankForLevel(Number.NaN).id, 'novice');
});

test('getXpProgressForLevel returns matching level, rank, and progress math', () => {
  const p = getXpProgressForLevel(309);
  assert.equal(p.level, 2);
  assert.equal(p.rank.id, 'apprentice');
  assert.equal(p.currentLevelThreshold, 100);
  assert.equal(p.nextLevelThreshold, 400);
  assert.equal(p.xpNeededForNext, 91);
  assert.equal(Math.round(p.progressPercent), 70);

  const invalid = getXpProgressForLevel(Number.NaN);
  assert.equal(invalid.level, 1);
  assert.equal(invalid.rank.id, 'novice');
  assert.equal(invalid.progressPercent, 0);
});
