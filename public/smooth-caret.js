// The browser retargets a running transform from its current visual position.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let caret, previousX, previousRow, lastMove = 0;
  window.__smoothCaretTo = (left, top) => {
    if (!Number.isFinite(left) || !Number.isFinite(top)) return;
    if (!caret?.isConnected) {
      caret = document.getElementById('typing-caret');
      previousRow = undefined;
    }
    if (!caret) return;
    // Snap on line wraps and restarts so the caret never crosses the passage.
    const glide = caret.dataset.mode === 'smooth' && !reduced.matches &&
      previousRow === top && Math.abs(left - previousX) <= 130 && caret.style.opacity !== '0';
    const now = performance.now();
    // Leave room for a gentle landing, shortening the glide during bursts.
    const duration = left < previousX ? 65 : Math.min(105, Math.max(48, (now - lastMove) * 0.9));
    if (previousX !== left || previousRow !== top) lastMove = now;
    caret.style.transition = glide
      ? `transform ${duration}ms cubic-bezier(.22,.42,.36,1)`
      : 'none';
    caret.style.transform = `translate3d(${left}px,${top}px,0)`;
    previousX = left;
    previousRow = top;
  };
})();
