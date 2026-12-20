// A critically damped spring retains velocity between rapid keypresses.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let caret, x, row, goal, last, frame, velocity = 0;
  function paint() {
    caret.style.transform = `translate3d(${x}px,${row}px,0)`;
  }
  function advance(time) {
    frame = 0;
    const dt = Math.min(64, Math.max(0, time - last));
    last = time;
    const delta = x - goal;
    const rate = .062;
    const decay = Math.exp(-rate * dt);
    const impulse = velocity + rate * delta;
    x = goal + (delta + impulse * dt) * decay;
    velocity = (velocity - rate * impulse * dt) * decay;
    if (Math.abs(x - goal) < .08 || reduced.matches) {
      velocity = 0;
      x = goal;
    } else frame = requestAnimationFrame(advance);
    paint();
  }
  window.__smoothCaretTo = (left, top) => {
    if (!Number.isFinite(left) || !Number.isFinite(top)) return;
    if (!caret?.isConnected) caret = document.getElementById('typing-caret');
    if (!caret) return;
    goal = left;
    if (row !== top || reduced.matches || Math.abs(x - left) > 130 || caret.style.opacity === '0') {
      cancelAnimationFrame(frame);
      frame = velocity = 0;
      row = top;
      x = left;
      paint();
    } else if (!frame && x !== goal) {
      last = performance.now();
      frame = requestAnimationFrame(advance);
    }
  };
})();
