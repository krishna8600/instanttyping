export type Personality = 'off' | 'friendly' | 'savage' | 'mixed';

export function personality(saved: string | null, exam: boolean): Personality {
  if (saved === 'off' || saved === 'friendly' || saved === 'savage' || saved === 'mixed') return saved;
  if (saved === 'on' && !exam) return 'mixed';
  return exam ? 'off' : 'savage';
}

type Run = {
  netWpm: number; incorrectChars: number; accuracy: number;
  keyMistakes: Record<string, { errors: number }>;
};

const group = (name: string, count: number) => Array.from({length: count}, (_, i) => name + (i + 1));
const friendly = group('kind', 5);
const savage = [...group('dash', 8), ...group('savage', 8)];
const mixed = [...savage, ...group('family', 6), ...group('dating', 6)];

// The engine weights eligible categories. Direct trigger selection stays deterministic.
export function chooseRunRoast(...args: Parameters<typeof chooseRoast>) {
  return selectRoast(true, ...args);
}

export function chooseRoast(mode: Personality, run: Run, record: boolean, restarts: number,
  hour: number, recent: string[], random = Math.random) {
  return selectRoast(false, mode, run, record, restarts, hour, recent, random);
}

function selectRoast(weighted: boolean, mode: Personality, run: Run, record: boolean, restarts: number,
  hour: number, recent: string[], random = Math.random) {
  if (mode === 'off') return null;
  const { netWpm: wpm, incorrectChars: errors, accuracy } = run;
  const key = Object.entries(run.keyMistakes ?? {})
    .filter(([char, stat]) => /^\S$/u.test(char) && stat.errors >= 3)
    .sort((a,b) => b[1].errors - a[1].errors)[0]?.[0].toUpperCase() ?? '';
  const triggers = [
    restarts >= 3 && 'restarts',
    record && 'record',
    accuracy === 100 && !errors && 'perfect',
    accuracy === 99 && 'almost',
    wpm >= 120 && 'fast',
    wpm < 45 && errors >= 10 && 'slow',
    key && 'key',
    hour >= 0 && hour < 4 && 'night',
  ].filter((id): id is string => !!id);
  const base = mode === 'friendly' ? friendly : mode === 'mixed' ? mixed : savage;
  // Reserve jokes that mention a specific achievement for runs that earned it.
  const pool = base.filter(id => {
    if (id === 'dating6') return accuracy === 100 && !errors;
    if (id === 'family4') return record;
    if (id === 'savage7' || id === 'dating3') return accuracy < 95;
    if (id === 'savage8') return errors > 0;
    if (id === 'dash2') return wpm < 45;
    return true;
  });
  const special = mode !== 'friendly' && triggers.find(id => !recent.includes(id));
  const fresh = pool.filter(id => !recent.includes(id));
  function pickMixed() {
    const categories: [number, string[]][] = [
      [35, special ? [special] : []],
      [30, fresh.filter(id => id.startsWith('dash'))],
      [15, fresh.filter(id => id.startsWith('savage'))],
      [10, fresh.filter(id => id.startsWith('family'))],
      [10, fresh.filter(id => id.startsWith('dating'))],
    ];
    const available = categories.filter(([,ids]) => ids.length);
    let roll = random() * available.reduce((sum, [weight]) => sum + weight, 0);
    for (const [weight, ids] of available) {
      roll -= weight;
      if (roll < 0) return ids[Math.floor(random() * ids.length)];
    }
  }
  const id = (weighted && mode === 'mixed' ? pickMixed() : special) || fresh[Math.floor(random() * fresh.length)] ||
    recent.find(old => pool.includes(old))!;
  return { id, params: { wpm, errors, key }, history: [...recent.filter(old => old !== id), id].slice(-8) };
}
