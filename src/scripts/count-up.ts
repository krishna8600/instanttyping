/**
 * src/scripts/count-up.ts
 * Vanilla JS/TS count-up for headline KPI numbers (WPM, Accuracy, XP).
 * Only the most recent animation for each result may write to it.
 * Resolves instantly when prefers-reduced-motion is active.
 * Zero external libraries, zero copied code.
 */

export interface CountUpOptions {
  /** Duration in milliseconds (default: 800) */
  duration?: number;
  /** Decimal places (default: 0) */
  decimals?: number;
  /** Prefix string e.g. "+" */
  prefix?: string;
  /** Suffix string e.g. "%" or " XP" */
  suffix?: string;
  /** Optional callback fired when count-up completes */
  onDone?: () => void;
}

const pending = new Map<HTMLElement, number>();

export function cancelCounters(panel: HTMLElement): void {
  for (const [el, id] of pending) {
    if (!panel.contains(el)) continue;
    cancelAnimationFrame(id);
    pending.delete(el);
  }
}

export function countUp(
  el: HTMLElement,
  target: number,
  options: CountUpOptions = {}
): void {
  const {
    duration = 800,
    decimals = 0,
    prefix = "",
    suffix = "",
    onDone,
  } = options;

  const previous = pending.get(el);
  if (previous !== undefined) {
    cancelAnimationFrame(previous);
    pending.delete(el);
  }
  const isReduced = typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const format = (v: number): string => `${prefix}${v.toFixed(decimals)}${suffix}`;

  // Instant resolution under reduced motion or non-positive duration
  if (isReduced || duration <= 0 || isNaN(target)) {
    el.textContent = format(isNaN(target) ? 0 : target);
    onDone?.();
    return;
  }

  const start = performance.now();
  el.textContent = format(0);
  function step(now: number) {
    const progress = Math.max(0, Math.min(1, (now - start) / duration));
    el.textContent = format(target * (1 - (1 - progress) ** 3));
    if (progress < 1) pending.set(el, requestAnimationFrame(step));
    else {
      pending.delete(el);
      onDone?.();
    }
  }
  pending.set(el, requestAnimationFrame(step));
}
