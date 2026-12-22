export function setupReaction() {
  const button = document.querySelector<HTMLButtonElement>('#dash-reaction')!;
  const video = button.querySelector('video')!;
  const card = document.getElementById('roast-card')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active = false, visible = false, finished = false;
  let source = '', start = 0, end = 0;
  function sync() {
    const running = active && visible && !document.hidden && !reduced.matches;
    card.classList.toggle('dash-visible', running);
    button.disabled = reduced.matches;
    if (!running || finished) {
      video.pause();
      return;
    }
    if (video.getAttribute('src') !== source) {
      video.src = source;
      video.currentTime = start;
    }
    video.muted = true;
    video.play().catch(() => {
      if (video.error) button.classList.remove('ready');
    });
  }
  function reset() {
    active = false;
    finished = false;
    video.pause();
    card.classList.remove('dash-visible');
    button.classList.remove('ready', 'resting');
    video.removeAttribute('src');
    video.load();
  }
  video.onplaying = () => {
    if (active) button.classList.add('ready');
  };
  video.ontimeupdate = () => {
    if (active && !finished && video.currentTime >= end) {
      finished = true;
      video.pause();
      button.classList.add('resting');
    }
  };
  button.onclick = () => {
    finished = false;
    button.classList.remove('resting');
    video.currentTime = start;
    sync();
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= .35;
    sync();
  }, {threshold: [0,.35]}).observe(button);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  window.addEventListener('typing-reset', reset);
  window.addEventListener('typing-start', reset);

  return (hidden: boolean, record: boolean, accuracy: number, wpm: number) => {
    reset();
    button.hidden = hidden;
    if (hidden) return;
    const reaction: [string, number, number] =
      record ? ['shock', 0, 2.6] :
      accuracy === 100 ? ['sleepy', 0, 1.1] :
      accuracy < 92 ? ['roast', .05, 2.2] :
      wpm < 45 ? ['sleepy', .7, 3.65] :
      ['roast', 2.3, 3.85];
    const [name, from, to] = reaction;
    source = '/videos/mascot-' + name + '-cutout.webm';
    start = from;
    end = to;
    active = true;
    sync();
  };
}
