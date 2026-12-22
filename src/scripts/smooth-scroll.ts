import Lenis from 'lenis';

const NAVBAR_CLEARANCE = 120; // The fixed navbar is ~76px tall; this safe margin ensures the passage clears it completely.

if ((window as any).__lenisCleanup) {
  (window as any).__lenisCleanup();
}

let lenis: Lenis | undefined;
let rafId: number | undefined;

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

function raf(time: number) {
  lenis?.raf(time);
  rafId = lenis?.isScrolling === 'smooth' ? requestAnimationFrame(raf) : undefined;
}

function releaseScroller() {
  if (rafId !== undefined) cancelAnimationFrame(rafId);
  rafId = undefined;
  lenis?.destroy();
  lenis = (window as any).__lenis = undefined;
}
reduced.addEventListener('change', releaseScroller);

function handleCTAClick(e: MouseEvent) {
  const testSection = document.getElementById('typing-test-container');
  if (testSection) {
    e.preventDefault();
    if (reduced.matches) {
      window.scrollBy({ top: testSection.getBoundingClientRect().top - NAVBAR_CLEARANCE, behavior: 'instant' });
      return;
    }
    lenis ??= new Lenis({ duration: 1.1, smoothWheel: false });
    (window as any).__lenis = lenis;
    lenis.scrollTo(testSection, { offset: -NAVBAR_CLEARANCE });
    if (rafId === undefined) rafId = requestAnimationFrame(raf);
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
  releaseScroller();
  reduced.removeEventListener('change', releaseScroller);
  document.removeEventListener('astro:page-load', attachCTA);
  
  const cta = document.querySelector('a[href="#typing-test-container"]');
  if (cta) {
    cta.removeEventListener('click', handleCTAClick as EventListener);
  }
  document.removeEventListener('astro:before-swap', cleanup);
}

(window as any).__lenisCleanup = cleanup;
document.addEventListener('astro:before-swap', cleanup, { once: true });
