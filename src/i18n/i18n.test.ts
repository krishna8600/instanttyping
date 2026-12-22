import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { t, DICTIONARIES } from './index.ts';

test.before(() => {
  const enPath = resolve(process.cwd(), 'src/i18n/en.json');
  DICTIONARIES.en = JSON.parse(readFileSync(enPath, 'utf8'));
});

test('t() interpolates params with explicit language', () => {
  const result = t('results.chart_peak', 'en', { wpm: 85 });
  assert.equal(result, 'peak 85');
});

test('t() interpolates params when language is omitted (2-argument form)', () => {
  const result = t('results.chart_peak', { wpm: 85 });
  assert.equal(result, 'peak 85');
});

test('t() interpolates params when language is undefined (3-argument form with undefined lang)', () => {
  const result = t('results.chart_peak', undefined, { wpm: 85 });
  assert.equal(result, 'peak 85');
});

test('t() interpolates coaching breakdown placeholders', () => {
  const result = t('results.coach_breakdown', 'en', {
    keys: 'E, T',
    hesitations: 2,
    wrong: 1,
    tax: 4,
    raw: 60,
    net: 56,
  });
  assert.equal(
    result,
    'Slowest keys: E, T · Hesitations: 2 · Wrong keys: 1 · Accuracy tax: 4 WPM (Raw 60 → Net 56)'
  );
});

test('t() interpolates coaching breakdown when language argument is undefined', () => {
  const result = t('results.coach_breakdown', undefined, {
    keys: 'E, T',
    hesitations: 2,
    wrong: 1,
    tax: 4,
    raw: 60,
    net: 56,
  });
  assert.equal(
    result,
    'Slowest keys: E, T · Hesitations: 2 · Wrong keys: 1 · Accuracy tax: 4 WPM (Raw 60 → Net 56)'
  );
});

const readLocale = (lang: string): Record<string,string> =>
  JSON.parse(readFileSync(resolve(process.cwd(), 'src/i18n', lang + '.json'), 'utf8'));
const base = readLocale('en');
const placeholders = (value: string) => (value.match(/\{[\w.-]+\}/g) ?? []).sort();
for (const lang of ['en','de','es','fr','it','ja','ko','pt']) {
  test(lang + ' has complete nonempty translations and matching interpolation variables', () => {
    const messages = readLocale(lang);
    assert.deepEqual(Object.keys(messages).sort(), Object.keys(base).sort());
    for (const [key,value] of Object.entries(messages)) {
      assert.ok(typeof value === 'string' && value.trim(), key);
      assert.deepEqual(placeholders(value), placeholders(base[key]), key);
      if (lang !== 'en' && /^(dash\.|faq\.(1|3|typing|numbers)\.|engine\.(1|3|typing|numbers)\.)/.test(key)) {
        assert.notEqual(value, base[key], key);
      }
    }
  });

  test(lang + ' includes every Dash category, trigger and Easter egg', () => {
    const messages = readLocale(lang);
    for (const [group,count] of Object.entries({kind:5,dash:8,savage:8,family:6,dating:6})) {
      for(let i=1;i<=count;i++) assert.ok(messages['dash.'+group+i]?.trim(), group+i);
    }
    for (const key of ['secret','restarts','slow','almost','perfect','fast','key','night','record']) {
      assert.ok(messages['dash.'+key]?.trim(), key);
    }
  });
}

test('the most recent language request wins even for cached dictionaries', async () => {
  const { setLanguage, getLanguage } = await import('./index.ts');
  const previous = getLanguage();
  const saved = DICTIONARIES.fr;
  DICTIONARIES.fr = { sample: 'test' };
  try {
    await Promise.all([setLanguage('fr'), setLanguage('en')]);
    assert.equal(getLanguage(), 'en');
  } finally {
    DICTIONARIES.fr = saved;
    await setLanguage(previous);
  }
});
