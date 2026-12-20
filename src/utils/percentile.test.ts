import test from 'node:test';
import assert from 'node:assert/strict';
import { estimatedShare, shareLabel } from './percentile.ts';

test('estimated share increases with WPM and avoids extreme precision', () => {
  let previous = 0;
  for (let speed=0; speed<=300; speed++) {
    const share = estimatedShare(speed);
    assert.ok(share >= previous && share <= 100);
    previous = share;
  }
  assert.equal(shareLabel(135), '>99%');
  assert.equal(shareLabel(1), '<1%');
  assert.ok(Math.abs(estimatedShare(50)-50) < 2);
});
