import type { TestHistoryEntry } from './metrics.ts';

export function lastComparableScore(key: string | undefined, history: readonly Pick<TestHistoryEntry,
  'comparisonKey' | 'netWpm' | 'qualified'>[]) {
  if (!key) return undefined;
  const last = history.find(run => run.comparisonKey === key && run.qualified === true &&
    Number.isFinite(run.netWpm) && run.netWpm > 0);
  return last ? Math.round(last.netWpm) : undefined;
}

export function deriveGoal(...args: Parameters<typeof lastComparableScore>) {
  return lastComparableScore(...args) ?? 50;
}

export type HandsMode = 'auto' | 'on' | 'off';

export function handsMode(saved: string | null): HandsMode {
  return saved === 'auto' || saved === 'off' ? saved : 'on';
}

export function hideHands(mode: HandsMode, focused: boolean) {
  return mode === 'off' || (mode === 'auto' && focused);
}

export function createGhostLoop(
  request: (frame: FrameRequestCallback) => number,
  cancel: (id: number) => void,
  draw: FrameRequestCallback,
  allowed: () => boolean
) {
  let pending: number | null = null;
  const start = () => {
    if (pending !== null || !allowed()) return;
    pending = request(time => {
      pending = null;
      if (!allowed()) return;
      draw(time);
      start();
    });
  };
  const stop = () => {
    if (pending === null) return;
    cancel(pending);
    pending = null;
  };
  return { start, stop };
}

export function raceRematch(goal: number | undefined, score: number, accuracy: number, qualified: boolean) {
  if (goal !== undefined && (score <= goal || accuracy < 90 || !qualified)) {
    return { wpm: goal, retry: true };
  }
  return qualified && accuracy >= 90 && score > 0 ? { wpm: score, retry: false } : undefined;
}

export function smoothPace(previous: number | undefined, sample: number, seconds: number) {
  if (previous === undefined) return sample;
  return previous + (sample - previous) * (1 - Math.exp(-Math.max(0, seconds) / .9));
}

/** Interpolate the space before the next word on the same visual line. */
export function ghostCharacterX(position: number, lefts: readonly number[], end: number, spaceEnd = end) {
  const bounded = Math.max(0, Math.min(position, lefts.length + 1));
  const index = Math.floor(bounded);
  const x = index > lefts.length ? spaceEnd : lefts[index] ?? end;
  const next = index >= lefts.length ? spaceEnd : lefts[index + 1] ?? end;
  return x + (next - x) * (bounded - index);
}
