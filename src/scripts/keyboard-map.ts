export type FingerId =
  | 'left_pinky'
  | 'left_ring'
  | 'left_middle'
  | 'left_index'
  | 'right_index'
  | 'right_middle'
  | 'right_ring'
  | 'right_pinky'
  | 'thumb';

export type Hand = 'left' | 'right';

export type KeyboardLayoutId = 'ansi' | 'de' | 'es' | 'fr' | 'pt' | 'it';

export interface KeyResult {
  code: string;
  shift: boolean;
  finger: FingerId;
  hand: Hand;
}

export interface KeycapLabel {
  p: string;
  s?: string;
}

export interface AccentHint {
  char: string;
  layoutKey?: string;
  win: string;
  mac: string;
  mobile: string;
}

export const HOME_ROW_CODES = ['KeyF', 'KeyJ'];

type KeyDef = { code: string; shift: boolean };

const keyMap = new Map<string, KeyDef>();

function mapChar(char: string, code: string, shift: boolean) {
  keyMap.set(char, { code, shift });
}

// Top row (digits and symbols)
mapChar('`', 'Backquote', false); mapChar('~', 'Backquote', true);
mapChar('1', 'Digit1', false); mapChar('!', 'Digit1', true);
mapChar('2', 'Digit2', false); mapChar('@', 'Digit2', true);
mapChar('3', 'Digit3', false); mapChar('#', 'Digit3', true);
mapChar('4', 'Digit4', false); mapChar('$', 'Digit4', true);
mapChar('5', 'Digit5', false); mapChar('%', 'Digit5', true);
mapChar('6', 'Digit6', false); mapChar('^', 'Digit6', true);
mapChar('7', 'Digit7', false); mapChar('&', 'Digit7', true);
mapChar('8', 'Digit8', false); mapChar('*', 'Digit8', true);
mapChar('9', 'Digit9', false); mapChar('(', 'Digit9', true);
mapChar('0', 'Digit0', false); mapChar(')', 'Digit0', true);
mapChar('-', 'Minus', false); mapChar('_', 'Minus', true);
mapChar('=', 'Equal', false); mapChar('+', 'Equal', true);

// Letters
const letters = [
  ['q', 'KeyQ'], ['w', 'KeyW'], ['e', 'KeyE'], ['r', 'KeyR'], ['t', 'KeyT'], ['y', 'KeyY'], ['u', 'KeyU'], ['i', 'KeyI'], ['o', 'KeyO'], ['p', 'KeyP'],
  ['a', 'KeyA'], ['s', 'KeyS'], ['d', 'KeyD'], ['f', 'KeyF'], ['g', 'KeyG'], ['h', 'KeyH'], ['j', 'KeyJ'], ['k', 'KeyK'], ['l', 'KeyL'],
  ['z', 'KeyZ'], ['x', 'KeyX'], ['c', 'KeyC'], ['v', 'KeyV'], ['b', 'KeyB'], ['n', 'KeyN'], ['m', 'KeyM']
];

for (const [lower, code] of letters) {
  mapChar(lower, code, false);
  mapChar(lower.toUpperCase(), code, true);
}

// Punctuation
mapChar('[', 'BracketLeft', false); mapChar('{', 'BracketLeft', true);
mapChar(']', 'BracketRight', false); mapChar('}', 'BracketRight', true);
mapChar('\\', 'Backslash', false); mapChar('|', 'Backslash', true);
mapChar(';', 'Semicolon', false); mapChar(':', 'Semicolon', true);
mapChar('\'', 'Quote', false); mapChar('"', 'Quote', true);
mapChar(',', 'Comma', false); mapChar('<', 'Comma', true);
mapChar('.', 'Period', false); mapChar('>', 'Period', true);
mapChar('/', 'Slash', false); mapChar('?', 'Slash', true);
mapChar(' ', 'Space', false);

export const BASE_ANSI_LABELS: Record<string, KeycapLabel> = {
  Backquote: { p: '`', s: '~' },
  Digit1: { p: '1', s: '!' },
  Digit2: { p: '2', s: '@' },
  Digit3: { p: '3', s: '#' },
  Digit4: { p: '4', s: '$' },
  Digit5: { p: '5', s: '%' },
  Digit6: { p: '6', s: '^' },
  Digit7: { p: '7', s: '&' },
  Digit8: { p: '8', s: '*' },
  Digit9: { p: '9', s: '(' },
  Digit0: { p: '0', s: ')' },
  Minus: { p: '-', s: '_' },
  Equal: { p: '=', s: '+' },
  KeyQ: { p: 'Q' }, KeyW: { p: 'W' }, KeyE: { p: 'E' }, KeyR: { p: 'R' }, KeyT: { p: 'T' },
  KeyY: { p: 'Y' }, KeyU: { p: 'U' }, KeyI: { p: 'I' }, KeyO: { p: 'O' }, KeyP: { p: 'P' },
  BracketLeft: { p: '[', s: '{' },
  BracketRight: { p: ']', s: '}' },
  Backslash: { p: '\\', s: '|' },
  KeyA: { p: 'A' }, KeyS: { p: 'S' }, KeyD: { p: 'D' }, KeyF: { p: 'F' }, KeyG: { p: 'G' },
  KeyH: { p: 'H' }, KeyJ: { p: 'J' }, KeyK: { p: 'K' }, KeyL: { p: 'L' },
  Semicolon: { p: ';', s: ':' },
  Quote: { p: "'", s: '"' },
  KeyZ: { p: 'Z' }, KeyX: { p: 'X' }, KeyC: { p: 'C' }, KeyV: { p: 'V' }, KeyB: { p: 'B' },
  KeyN: { p: 'N' }, KeyM: { p: 'M' },
  Comma: { p: ',', s: '<' },
  Period: { p: '.', s: '>' },
  Slash: { p: '/', s: '?' },
};

export const KEYBOARD_LAYOUT_LABELS: Record<KeyboardLayoutId, Record<string, KeycapLabel>> = {
  ansi: {},
  de: {
    Backquote: { p: '^', s: '°' },
    Digit2: { p: '2', s: '"' },
    Digit3: { p: '3', s: '§' },
    Digit6: { p: '6', s: '&' },
    Digit7: { p: '7', s: '/' },
    Digit8: { p: '8', s: '(' },
    Digit9: { p: '9', s: ')' },
    Digit0: { p: '0', s: '=' },
    Minus: { p: 'ß', s: '?' },
    Equal: { p: '´', s: '`' },
    KeyY: { p: 'Z' },
    KeyZ: { p: 'Y' },
    BracketLeft: { p: 'Ü' },
    BracketRight: { p: '+', s: '*' },
    Backslash: { p: '#', s: "'" },
    Semicolon: { p: 'Ö' },
    Quote: { p: 'Ä' },
    Comma: { p: ',', s: ';' },
    Period: { p: '.', s: ':' },
    Slash: { p: '-', s: '_' },
  },
  es: {
    Backquote: { p: 'º', s: 'ª' },
    Digit2: { p: '2', s: '"' },
    Digit3: { p: '3', s: '·' },
    Digit6: { p: '6', s: '&' },
    Digit7: { p: '7', s: '/' },
    Digit8: { p: '8', s: '(' },
    Digit9: { p: '9', s: ')' },
    Digit0: { p: '0', s: '=' },
    Minus: { p: "'", s: '?' },
    Equal: { p: '¡', s: '¿' },
    BracketLeft: { p: '`', s: '^' },
    BracketRight: { p: '+', s: '*' },
    Backslash: { p: 'ç', s: 'Ç' },
    Semicolon: { p: 'Ñ' },
    Quote: { p: '´', s: '¨' },
    Comma: { p: ',', s: ';' },
    Period: { p: '.', s: ':' },
    Slash: { p: '-', s: '_' },
  },
  fr: {
    Backquote: { p: '²' },
    Digit1: { p: '&', s: '1' },
    Digit2: { p: 'é', s: '2' },
    Digit3: { p: '"', s: '3' },
    Digit4: { p: "'", s: '4' },
    Digit5: { p: '(', s: '5' },
    Digit6: { p: '-', s: '6' },
    Digit7: { p: 'è', s: '7' },
    Digit8: { p: '_', s: '8' },
    Digit9: { p: 'ç', s: '9' },
    Digit0: { p: 'à', s: '0' },
    Minus: { p: ')', s: '°' },
    Equal: { p: '=', s: '+' },
    KeyQ: { p: 'A' },
    KeyW: { p: 'Z' },
    KeyA: { p: 'Q' },
    KeyZ: { p: 'W' },
    Semicolon: { p: 'M' },
    KeyM: { p: ',', s: '?' },
    BracketLeft: { p: '^', s: '¨' },
    BracketRight: { p: '$', s: '£' },
    Backslash: { p: '*', s: 'µ' },
    Quote: { p: 'ù', s: '%' },
    Comma: { p: ';', s: '.' },
    Period: { p: ':', s: '/' },
    Slash: { p: '!', s: '§' },
  },
  pt: {
    Backquote: { p: "'", s: '"' },
    Digit2: { p: '2', s: '@' },
    Digit6: { p: '6', s: '¨' },
    Digit7: { p: '7', s: '&' },
    Digit8: { p: '8', s: '*' },
    Digit9: { p: '9', s: '(' },
    Digit0: { p: '0', s: ')' },
    Minus: { p: '-', s: '_' },
    Equal: { p: '=', s: '+' },
    BracketLeft: { p: '´', s: '`' },
    BracketRight: { p: '[', s: '{' },
    Backslash: { p: ']', s: '}' },
    Semicolon: { p: 'Ç' },
    Quote: { p: '~', s: '^' },
    Comma: { p: ',', s: '<' },
    Period: { p: '.', s: '>' },
    Slash: { p: ';', s: ':' },
  },
  it: {
    Backquote: { p: '\\', s: '|' },
    Digit2: { p: '2', s: '"' },
    Digit3: { p: '3', s: '£' },
    Digit6: { p: '6', s: '&' },
    Digit7: { p: '7', s: '/' },
    Digit8: { p: '8', s: '(' },
    Digit9: { p: '9', s: ')' },
    Digit0: { p: '0', s: '=' },
    Minus: { p: "'", s: '?' },
    Equal: { p: 'ì', s: '^' },
    BracketLeft: { p: 'è', s: 'é' },
    BracketRight: { p: '+', s: '*' },
    Backslash: { p: 'ù', s: '§' },
    Semicolon: { p: 'ò', s: 'ç' },
    Quote: { p: 'à', s: '°' },
    Comma: { p: ',', s: ';' },
    Period: { p: '.', s: ':' },
    Slash: { p: '-', s: '_' },
  },
};

// Layout-specific character → physical key overrides (dedicated keys and dead-key leads)
const LAYOUT_CHAR_MAPS: Record<Exclude<KeyboardLayoutId, 'ansi'>, Record<string, KeyDef>> = {
  de: {
    y: { code: 'KeyZ', shift: false }, Y: { code: 'KeyZ', shift: true },
    z: { code: 'KeyY', shift: false }, Z: { code: 'KeyY', shift: true },
    ü: { code: 'BracketLeft', shift: false }, Ü: { code: 'BracketLeft', shift: true },
    ö: { code: 'Semicolon', shift: false }, Ö: { code: 'Semicolon', shift: true },
    ä: { code: 'Quote', shift: false }, Ä: { code: 'Quote', shift: true },
    ß: { code: 'Minus', shift: false }, '?': { code: 'Minus', shift: true },
    '-': { code: 'Slash', shift: false }, '_': { code: 'Slash', shift: true },
    ';': { code: 'Comma', shift: true }, ':': { code: 'Period', shift: true },
    '+': { code: 'BracketRight', shift: false }, '*': { code: 'BracketRight', shift: true },
    '#': { code: 'Backslash', shift: false }, "'": { code: 'Backslash', shift: true },
  },
  es: {
    ñ: { code: 'Semicolon', shift: false }, Ñ: { code: 'Semicolon', shift: true },
    ç: { code: 'Backslash', shift: false }, Ç: { code: 'Backslash', shift: true },
    á: { code: 'Quote', shift: false }, Á: { code: 'Quote', shift: false },
    é: { code: 'Quote', shift: false }, É: { code: 'Quote', shift: false },
    í: { code: 'Quote', shift: false }, Í: { code: 'Quote', shift: false },
    ó: { code: 'Quote', shift: false }, Ó: { code: 'Quote', shift: false },
    ú: { code: 'Quote', shift: false }, Ú: { code: 'Quote', shift: false },
    '-': { code: 'Slash', shift: false }, '_': { code: 'Slash', shift: true },
    ';': { code: 'Comma', shift: true }, ':': { code: 'Period', shift: true },
    "'": { code: 'Minus', shift: false }, '?': { code: 'Minus', shift: true },
    '¡': { code: 'Equal', shift: false }, '¿': { code: 'Equal', shift: true },
  },
  fr: {
    a: { code: 'KeyQ', shift: false }, A: { code: 'KeyQ', shift: true },
    z: { code: 'KeyW', shift: false }, Z: { code: 'KeyW', shift: true },
    q: { code: 'KeyA', shift: false }, Q: { code: 'KeyA', shift: true },
    w: { code: 'KeyZ', shift: false }, W: { code: 'KeyZ', shift: true },
    m: { code: 'Semicolon', shift: false }, M: { code: 'Semicolon', shift: true },
    é: { code: 'Digit2', shift: false }, É: { code: 'Digit2', shift: false },
    è: { code: 'Digit7', shift: false }, È: { code: 'Digit7', shift: false },
    ç: { code: 'Digit9', shift: false }, Ç: { code: 'Digit9', shift: false },
    à: { code: 'Digit0', shift: false }, À: { code: 'Digit0', shift: false },
    ù: { code: 'Quote', shift: false }, Ù: { code: 'Quote', shift: false },
    ê: { code: 'BracketLeft', shift: false }, Ê: { code: 'BracketLeft', shift: false },
    ô: { code: 'BracketLeft', shift: false }, Ô: { code: 'BracketLeft', shift: false },
    û: { code: 'BracketLeft', shift: false }, Û: { code: 'BracketLeft', shift: false },
    '-': { code: 'Digit6', shift: false }, '_': { code: 'Digit8', shift: false },
    ',': { code: 'KeyM', shift: false }, '?': { code: 'KeyM', shift: true },
    ';': { code: 'Comma', shift: false }, '.': { code: 'Comma', shift: true },
    ':': { code: 'Period', shift: false }, '/': { code: 'Period', shift: true },
    '!': { code: 'Slash', shift: false },
  },
  pt: {
    ç: { code: 'Semicolon', shift: false }, Ç: { code: 'Semicolon', shift: true },
    ã: { code: 'Quote', shift: false }, Ã: { code: 'Quote', shift: false },
    õ: { code: 'Quote', shift: false }, Õ: { code: 'Quote', shift: false },
    ê: { code: 'Quote', shift: true }, Ê: { code: 'Quote', shift: true },
    ô: { code: 'Quote', shift: true }, Ô: { code: 'Quote', shift: true },
    á: { code: 'BracketLeft', shift: false }, Á: { code: 'BracketLeft', shift: false },
    é: { code: 'BracketLeft', shift: false }, É: { code: 'BracketLeft', shift: false },
    í: { code: 'BracketLeft', shift: false }, Í: { code: 'BracketLeft', shift: false },
    ó: { code: 'BracketLeft', shift: false }, Ó: { code: 'BracketLeft', shift: false },
    ú: { code: 'BracketLeft', shift: false }, Ú: { code: 'BracketLeft', shift: false },
    à: { code: 'BracketLeft', shift: true }, À: { code: 'BracketLeft', shift: true },
    ';': { code: 'Slash', shift: false }, ':': { code: 'Slash', shift: true },
  },
  it: {
    ò: { code: 'Semicolon', shift: false }, Ò: { code: 'Semicolon', shift: false },
    ç: { code: 'Semicolon', shift: true }, Ç: { code: 'Semicolon', shift: true },
    à: { code: 'Quote', shift: false }, À: { code: 'Quote', shift: false },
    è: { code: 'BracketLeft', shift: false }, È: { code: 'BracketLeft', shift: false },
    é: { code: 'BracketLeft', shift: true }, É: { code: 'BracketLeft', shift: true },
    ì: { code: 'Equal', shift: false }, Ì: { code: 'Equal', shift: false },
    ù: { code: 'Backslash', shift: false }, Ù: { code: 'Backslash', shift: false },
    '-': { code: 'Slash', shift: false }, '_': { code: 'Slash', shift: true },
    ';': { code: 'Comma', shift: true }, ':': { code: 'Period', shift: true },
    "'": { code: 'Minus', shift: false }, '?': { code: 'Minus', shift: true },
  },
};

export const ACCENT_HINTS: Record<string, AccentHint> = {
  ä: { char: 'ä', layoutKey: 'DE: Ä', win: 'Alt+0228', mac: 'Opt+U, A', mobile: 'Hold a' },
  ö: { char: 'ö', layoutKey: 'DE: Ö', win: 'Alt+0246', mac: 'Opt+U, O', mobile: 'Hold o' },
  ü: { char: 'ü', layoutKey: 'DE: Ü', win: 'Alt+0252', mac: 'Opt+U, U', mobile: 'Hold u' },
  ß: { char: 'ß', layoutKey: 'DE: ß', win: 'Alt+0223', mac: 'Opt+S', mobile: 'Hold s' },
  á: { char: 'á', layoutKey: '´ + a', win: 'Alt+0225', mac: 'Opt+E, A', mobile: 'Hold a' },
  à: { char: 'à', layoutKey: '` + a', win: 'Alt+0224', mac: 'Opt+`, A', mobile: 'Hold a' },
  ã: { char: 'ã', layoutKey: '~ + a', win: 'Alt+0227', mac: 'Opt+N, A', mobile: 'Hold a' },
  ç: { char: 'ç', layoutKey: 'Ç', win: 'Alt+0231', mac: 'Opt+C', mobile: 'Hold c' },
  é: { char: 'é', layoutKey: '´ + e', win: 'Alt+0233', mac: 'Opt+E, E', mobile: 'Hold e' },
  è: { char: 'è', layoutKey: '` + e', win: 'Alt+0232', mac: 'Opt+`, E', mobile: 'Hold e' },
  ê: { char: 'ê', layoutKey: '^ + e', win: 'Alt+0234', mac: 'Opt+I, E', mobile: 'Hold e' },
  í: { char: 'í', layoutKey: '´ + i', win: 'Alt+0237', mac: 'Opt+E, I', mobile: 'Hold i' },
  ì: { char: 'ì', layoutKey: '` + i', win: 'Alt+0236', mac: 'Opt+`, I', mobile: 'Hold i' },
  ñ: { char: 'ñ', layoutKey: 'ES: Ñ', win: 'Alt+0241', mac: 'Opt+N, N', mobile: 'Hold n' },
  ó: { char: 'ó', layoutKey: '´ + o', win: 'Alt+0243', mac: 'Opt+E, O', mobile: 'Hold o' },
  ò: { char: 'ò', layoutKey: 'IT: ò', win: 'Alt+0242', mac: 'Opt+`, O', mobile: 'Hold o' },
  ô: { char: 'ô', layoutKey: '^ + o', win: 'Alt+0244', mac: 'Opt+I, O', mobile: 'Hold o' },
  õ: { char: 'õ', layoutKey: '~ + o', win: 'Alt+0245', mac: 'Opt+N, O', mobile: 'Hold o' },
  ú: { char: 'ú', layoutKey: '´ + u', win: 'Alt+0250', mac: 'Opt+E, U', mobile: 'Hold u' },
  ù: { char: 'ù', layoutKey: '` + u', win: 'Alt+0249', mac: 'Opt+`, U', mobile: 'Hold u' },
  û: { char: 'û', layoutKey: '^ + u', win: 'Alt+0251', mac: 'Opt+I, U', mobile: 'Hold u' },
};

const LAYOUT_SPECIFIC_HINT_KEY: Partial<Record<KeyboardLayoutId, Record<string, string>>> = {
  de: { ä: 'DE: Ä', ö: 'DE: Ö', ü: 'DE: Ü', ß: 'DE: ß' },
  es: { ñ: 'ES: Ñ', ç: 'ES: ç', á: 'ES: ´+a', é: 'ES: ´+e', í: 'ES: ´+i', ó: 'ES: ´+o', ú: 'ES: ´+u' },
  fr: { é: 'FR: 2 (é)', è: 'FR: 7 (è)', ç: 'FR: 9 (ç)', à: 'FR: 0 (à)', ù: 'FR: ù', ê: 'FR: ^+e', ô: 'FR: ^+o', û: 'FR: ^+u' },
  pt: { ç: 'PT: Ç', ã: 'PT: ~+a', õ: 'PT: ~+o', á: 'PT: ´+a', é: 'PT: ´+e', í: 'PT: ´+i', ó: 'PT: ´+o', ú: 'PT: ´+u', à: 'PT: `+a', ê: 'PT: ^+e', ô: 'PT: ^+o' },
  it: { à: 'IT: à', è: 'IT: è', é: 'IT: Shift+è', ì: 'IT: ì', ò: 'IT: ò', ç: 'IT: Shift+ò', ù: 'IT: ù' },
};

export function resolveKeyboardLayout(wordbank: string | null | undefined): KeyboardLayoutId {
  if (wordbank === 'de' || wordbank === 'es' || wordbank === 'fr' || wordbank === 'pt' || wordbank === 'it') {
    return wordbank;
  }
  return 'ansi';
}

export function getLayoutKeyLabel(code: string, layout: KeyboardLayoutId): KeycapLabel | undefined {
  return KEYBOARD_LAYOUT_LABELS[layout]?.[code] ?? BASE_ANSI_LABELS[code];
}

export function getAccentHint(char: string, layout: KeyboardLayoutId = 'ansi'): AccentHint | null {
  if (!char || char.charCodeAt(0) <= 127) return null;
  const lower = char.normalize('NFC').toLowerCase();
  const base = ACCENT_HINTS[lower];
  if (!base) return null;
  const overrideKey = LAYOUT_SPECIFIC_HINT_KEY[layout]?.[lower];
  return overrideKey ? { ...base, char, layoutKey: overrideKey } : { ...base, char };
}

/** 1:1 accent folding: strips diacritics and maps ß -> single s (never ss). */
export function foldAccents(text: string): string {
  return text
    .normalize('NFC')
    .replace(/ß/g, 's')
    .replace(/ẞ/g, 'S')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .normalize('NFC');
}

export function charsMatch(typed: string, expected: string, ignoreAccents = false): boolean {
  if (!ignoreAccents) return typed.normalize('NFC') === expected.normalize('NFC');
  return foldAccents(typed) === foldAccents(expected);
}

export function wordsMatch(typed: string, expected: string, ignoreAccents = false): boolean {
  return charsMatch(typed, expected, ignoreAccents);
}

/** Reverse the same ANSI layout used by the hand guide. */
export function characterForKey(code: string, shift = false, caps = false): string | undefined {
  const upper = code.startsWith('Key') && caps ? !shift : shift;
  for (const [char, key] of keyMap) {
    if (code === key.code && (code === 'Space' || key.shift === upper)) return char;
  }
}

const codeToFinger = new Map<string, FingerId>([
  ['Backquote', 'left_pinky'], ['Digit1', 'left_pinky'], ['KeyQ', 'left_pinky'], ['KeyA', 'left_pinky'], ['KeyZ', 'left_pinky'],
  ['Digit2', 'left_ring'], ['KeyW', 'left_ring'], ['KeyS', 'left_ring'], ['KeyX', 'left_ring'],
  ['Digit3', 'left_middle'], ['KeyE', 'left_middle'], ['KeyD', 'left_middle'], ['KeyC', 'left_middle'],
  ['Digit4', 'left_index'], ['KeyR', 'left_index'], ['KeyF', 'left_index'], ['KeyV', 'left_index'], ['Digit5', 'left_index'], ['KeyT', 'left_index'], ['KeyG', 'left_index'], ['KeyB', 'left_index'],
  ['Digit6', 'right_index'], ['KeyY', 'right_index'], ['KeyH', 'right_index'], ['KeyN', 'right_index'], ['Digit7', 'right_index'], ['KeyU', 'right_index'], ['KeyJ', 'right_index'], ['KeyM', 'right_index'],
  ['Digit8', 'right_middle'], ['KeyI', 'right_middle'], ['KeyK', 'right_middle'], ['Comma', 'right_middle'],
  ['Digit9', 'right_ring'], ['KeyO', 'right_ring'], ['KeyL', 'right_ring'], ['Period', 'right_ring'],
  ['Digit0', 'right_pinky'], ['KeyP', 'right_pinky'], ['Semicolon', 'right_pinky'], ['Slash', 'right_pinky'], ['Minus', 'right_pinky'], ['Equal', 'right_pinky'], ['BracketLeft', 'right_pinky'], ['BracketRight', 'right_pinky'], ['Backslash', 'right_pinky'], ['Quote', 'right_pinky'],
  ['Space', 'thumb']
]);

export function getKeyForChar(char: string, layout: KeyboardLayoutId = 'ansi'): KeyResult | null {
  const normalized = char.normalize('NFC');
  const def = (layout !== 'ansi' ? LAYOUT_CHAR_MAPS[layout]?.[normalized] : undefined) ?? keyMap.get(normalized);
  if (!def) return null;

  const finger = codeToFinger.get(def.code);
  if (!finger) return null;

  const hand: Hand = finger.startsWith('left_') ? 'left' : 'right';

  return {
    code: def.code,
    shift: def.shift,
    finger,
    hand
  };
}

export function getShiftKeyFor(hand: Hand): string {
  return hand === 'left' ? 'ShiftRight' : 'ShiftLeft';
}
