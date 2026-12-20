import Lenis from 'lenis';

const NAVBAR_CLEARANCE = 120; // The fixed navbar is ~76px tall; this safe margin ensures the passage clears it completely.

if ((window as any).__lenisCleanup) {
  (window as any).__lenisCleanup();
}

let lenis: Lenis | undefined;
let rafId: number | undefined;

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  lenis = new Lenis({ duration: 1.1, smoothWheel: true, prevent: node => node.id === "settings-panel" });
  (window as any).__lenis = lenis;

  function raf(time: number) {
    if (lenis) lenis.raf(time);
    rafId = requestAnimationFrame(raf);
  }
  rafId = requestAnimationFrame(raf);
} else {
  (window as any).__lenis = undefined;
}

function handleCTAClick(e: MouseEvent) {
  const testSection = document.getElementById('typing-test-container');
  if (testSection) {
    e.preventDefault();
    if (lenis) {
      lenis.scrollTo(testSection, { offset: -NAVBAR_CLEARANCE });
    } else {
      testSection.scrollIntoView({ behavior: 'smooth' });
    }
  }
}

function attachCTA() {
  const cta = document.querySelector('a[href="#typing-test-container"]');
  if (cta) {
    cta.addEventListener('click', handleCTAClick as EventListener);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', attachCTA);
} else {
  attachCTA();
}
document.addEventListener('astro:page-load', attachCTA);

function cleanup() {
  if (rafId !== undefined) {
    cancelAnimationFrame(rafId);
  }
  if (lenis) {
    lenis.destroy();
  }
  (window as any).__lenis = undefined;
  
  const cta = document.querySelector('a[href="#typing-test-container"]');
  if (cta) {
    cta.removeEventListener('click', handleCTAClick as EventListener);
  }
  document.removeEventListener('astro:before-swap', cleanup);
}

(window as any).__lenisCleanup = cleanup;
document.addEventListener('astro:before-swap', cleanup, { once: true });
