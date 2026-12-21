import test from 'node:test';
import assert from 'node:assert/strict';
import {
  characterForKey,
  charsMatch,
  foldAccents,
  getAccentHint,
  getKeyForChar,
  getLayoutKeyLabel,
  getShiftKeyFor,
  HOME_ROW_CODES,
  resolveKeyboardLayout,
  wordsMatch,
} from './keyboard-map.ts';

test('HOME_ROW_CODES are defined correctly', () => {
  assert.deepEqual(HOME_ROW_CODES, ['KeyF', 'KeyJ']);
});

test('a -> KeyA/left_pinky/no-shift', () => {
  const result = getKeyForChar('a');
  assert.notEqual(result, null);
  assert.equal(result!.code, 'KeyA');
  assert.equal(result!.shift, false);
  assert.equal(result!.finger, 'left_pinky');
  assert.equal(result!.hand, 'left');
});

test('A -> KeyA/shift', () => {
  const result = getKeyForChar('A');
  assert.notEqual(result, null);
  assert.equal(result!.code, 'KeyA');
  assert.equal(result!.shift, true);
  assert.equal(result!.finger, 'left_pinky');
  assert.equal(result!.hand, 'left');
});

test('! -> Digit1/shift', () => {
  const result = getKeyForChar('!');
  assert.notEqual(result, null);
  assert.equal(result!.code, 'Digit1');
  assert.equal(result!.shift, true);
  assert.equal(result!.finger, 'left_pinky');
  assert.equal(result!.hand, 'left');
});

test('space -> Space/thumb', () => {
  const result = getKeyForChar(' ');
  assert.notEqual(result, null);
  assert.equal(result!.code, 'Space');
  assert.equal(result!.shift, false);
  assert.equal(result!.finger, 'thumb');
});

test('é -> null', () => {
  const result = getKeyForChar('é');
  assert.equal(result, null);
});

test('getShiftKeyFor returns correct shift key', () => {
  assert.equal(getShiftKeyFor('left'), 'ShiftRight');
  assert.equal(getShiftKeyFor('right'), 'ShiftLeft');
});

test('every printable ASCII character round-trips through the on-screen keyboard', () => {
  for (let i = 32; i <= 126; i++) {
    const char = String.fromCharCode(i);
    const key = getKeyForChar(char);
    assert.ok(key);
    assert.equal(characterForKey(key.code, key.shift), char);
  }
});

test('caps lock, shift and nonprinting keys', () => {
  assert.equal(characterForKey('KeyA', false, true), 'A');
  assert.equal(characterForKey('KeyA', true, true), 'a');
  assert.equal(characterForKey('Digit1', true, true), '!');
  assert.equal(characterForKey('Space', true), ' ');
  assert.equal(characterForKey('ControlLeft'), undefined);
});

test('resolveKeyboardLayout maps supported language wordbanks and falls back to ansi', () => {
  assert.equal(resolveKeyboardLayout('de'), 'de');
  assert.equal(resolveKeyboardLayout('es'), 'es');
  assert.equal(resolveKeyboardLayout('fr'), 'fr');
  assert.equal(resolveKeyboardLayout('pt'), 'pt');
  assert.equal(resolveKeyboardLayout('it'), 'it');
  assert.equal(resolveKeyboardLayout('top1000'), 'ansi');
  assert.equal(resolveKeyboardLayout(undefined), 'ansi');
});

test('language layouts map accented keys and swapped alphas accurately', () => {
  // German QWERTZ
  assert.equal(getKeyForChar('ö', 'de')?.code, 'Semicolon');
  assert.equal(getKeyForChar('ö', 'de')?.finger, 'right_pinky');
  assert.equal(getKeyForChar('ä', 'de')?.code, 'Quote');
  assert.equal(getKeyForChar('ü', 'de')?.code, 'BracketLeft');
  assert.equal(getKeyForChar('ß', 'de')?.code, 'Minus');
  assert.equal(getKeyForChar('z', 'de')?.code, 'KeyY');
  assert.equal(getKeyForChar('y', 'de')?.code, 'KeyZ');
  assert.equal(getLayoutKeyLabel('KeyY', 'de')?.p, 'Z');
  assert.equal(getLayoutKeyLabel('Semicolon', 'de')?.p, 'Ö');

  // Spanish
  assert.equal(getKeyForChar('ñ', 'es')?.code, 'Semicolon');
  assert.equal(getKeyForChar('ñ', 'es')?.finger, 'right_pinky');
  assert.equal(getKeyForChar('á', 'es')?.code, 'Quote');
  assert.equal(getLayoutKeyLabel('Semicolon', 'es')?.p, 'Ñ');

  // French AZERTY
  assert.equal(getKeyForChar('a', 'fr')?.code, 'KeyQ');
  assert.equal(getKeyForChar('q', 'fr')?.code, 'KeyA');
  assert.equal(getKeyForChar('m', 'fr')?.code, 'Semicolon');
  assert.equal(getKeyForChar('é', 'fr')?.code, 'Digit2');
  assert.equal(getKeyForChar('è', 'fr')?.code, 'Digit7');
  assert.equal(getKeyForChar('ç', 'fr')?.code, 'Digit9');
  assert.equal(getKeyForChar('à', 'fr')?.code, 'Digit0');
  assert.equal(getKeyForChar('ê', 'fr')?.code, 'BracketLeft');

  // Portuguese
  assert.equal(getKeyForChar('ç', 'pt')?.code, 'Semicolon');
  assert.equal(getKeyForChar('ã', 'pt')?.code, 'Quote');
  assert.equal(getKeyForChar('á', 'pt')?.code, 'BracketLeft');
  assert.equal(getLayoutKeyLabel('Semicolon', 'pt')?.p, 'Ç');

  // Italian
  assert.equal(getKeyForChar('à', 'it')?.code, 'Quote');
  assert.equal(getKeyForChar('è', 'it')?.code, 'BracketLeft');
  assert.equal(getKeyForChar('ì', 'it')?.code, 'Equal');
  assert.equal(getKeyForChar('ù', 'it')?.code, 'Backslash');
  assert.equal(getKeyForChar('ò', 'it')?.code, 'Semicolon');
});

test('accent hints cover all non-ASCII wordbank characters', () => {
  for (const ch of ['à', 'á', 'ã', 'ä', 'ç', 'è', 'é', 'ê', 'ì', 'í', 'ñ', 'ò', 'ó', 'ô', 'õ', 'ö', 'ù', 'ú', 'û', 'ü', 'ß']) {
    const hint = getAccentHint(ch, 'de');
    assert.ok(hint, `missing hint for ${ch}`);
    assert.ok(hint.win && hint.mac && hint.mobile);
  }
  assert.equal(getAccentHint('o', 'de'), null);
});

test('foldAccents, charsMatch, and wordsMatch enforce 1:1 ß -> s rule', () => {
  assert.equal(foldAccents('schön'), 'schon');
  assert.equal(foldAccents('straße'), 'strase');
  assert.equal(foldAccents('mañana'), 'manana');
  assert.equal(foldAccents('coração'), 'coracao');
  assert.equal(charsMatch('o', 'ö', false), false);
  assert.equal(charsMatch('o', 'ö', true), true);
  assert.equal(charsMatch('s', 'ß', false), false);
  assert.equal(charsMatch('s', 'ß', true), true);
  assert.equal(wordsMatch('strase', 'straße', true), true);
  assert.equal(wordsMatch('strasse', 'straße', true), false);
  assert.equal(wordsMatch('strasse', 'straße', false), false);
  assert.equal(wordsMatch('straße', 'straße', false), true);
});
