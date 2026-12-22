const desktop = matchMedia('(min-width: 960px) and (min-height: 620px) and (pointer: fine)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const seen = new WeakSet<Element>();
let dispose = () => {};

function configure() {
  dispose();
  if (reduced.matches || !desktop.matches) return;
  const animations = new Set<Animation>();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const el = entry.target;
      if (entry.isIntersecting) {
        observer.unobserve(el);
        seen.add(el);
        if (el.getBoundingClientRect().top < 0 || el.matches(':focus-within, :target')) continue;
        const animation = el.animate([
          { opacity: 0, transform: 'translateY(16px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ], { duration: 240, easing: 'ease-out' });
        animations.add(animation);
        animation.onfinish = () => animations.delete(animation);
      }
    }
  });
  document.querySelectorAll('#daily-quote-card, .home-guide .home-section-heading, .home-editorial, section[aria-labelledby="faq-heading"]').forEach(el => {
    if (el.getBoundingClientRect().top < innerHeight) seen.add(el);
    if (!seen.has(el)) observer.observe(el);
  });
  dispose = () => {
    observer.disconnect();
    animations.forEach(animation => animation.cancel());
  };
}

desktop.addEventListener('change', configure);
reduced.addEventListener('change', configure);
configure();
