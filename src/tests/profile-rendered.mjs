// Run with Chrome, playwright-core on the Node module path and a local production preview.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const test = require('node:test');
const ranks = ['novice','apprentice','tactile','flow','precision','virtuoso','maestro','legend'];
const en = require('../i18n/en.json');

test('profile renders all ranks in each locale without an English fallback', async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const errors = [];
  try {
    for (const lang of ['en','de','es','fr','it','ja','ko','pt']) {
      const dict = require('../i18n/' + lang + '.json');
      const page = await browser.newPage();
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await page.addInitScript(l => { localStorage.instanttyping_lang = l; }, lang);
      await page.goto('http://localhost:4387/profile/');
      for (const [index, id] of ranks.entries()) {
        const rank = dict['rank.' + id];
        if (lang !== 'en') assert.notEqual(rank, en['rank.' + id]);
        const expected = dict['profile.level_with_rank'].replace('{level}', String(index+1)).replace('{rank}',rank);
        await page.evaluate(xp => {
          localStorage.it_profile_v1 = JSON.stringify({version:1, xp, stats:{testsCompleted:1}});
          window.dispatchEvent(new Event('it-profile-updated'));
        }, index ** 2 * 100);
        const badge = page.locator('#profile-level-badge');
        await badge.waitFor({state:'visible',timeout:4000});
        assert.equal(await badge.innerText(), expected, lang + ' / ' + id);
      }
      await page.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
