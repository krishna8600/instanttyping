// The browser retargets a running transform from its current visual position.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let caret, previousX, previousRow;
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

    caret.style.transition = glide
      ? 'transform 68ms cubic-bezier(.2,.9,.25,1)'
      : 'none';
    caret.style.transform = `translate3d(${left}px,${top}px,0)`;
    previousX = left;
    previousRow = top;
  };
})();
