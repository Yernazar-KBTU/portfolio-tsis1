// Smooth page scrolling and in-page section links (decision D14).
// - Lenis smooths wheel scrolling and section jumps; it moves the real window scroll, so `scroll`
//   events, position: sticky, ScrollTrigger and the projects preview hit-test keep working.
//   Touch scrolling stays native (syncTouch: false).
// - One loop: Lenis is driven by gsap.ticker and tells ScrollTrigger about every frame.
// - Reduced motion: Lenis never starts; section links jump instantly.
// - The dock offset has one source of truth: `scroll-padding-top` on <html> (global.css). Lenis
//   subtracts it itself for element targets, and scrollIntoView() honours it too.
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger); // idempotent; this module runs before motion.ts's body

let lenis: Lenis | null = null;
const tick = (time: number) => lenis?.raf(time * 1000);

gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  lenis = new Lenis({
    duration: 1.1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // expo-out
    smoothWheel: true,
    syncTouch: false,
    anchors: false // section links are handled below (history + focus)
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(tick);
    gsap.ticker.lagSmoothing(500, 33);
    lenis?.destroy();
    lenis = null;
  };
});

// Keyboard and screen-reader users land in the section: focus its heading without scrolling.
function focusSection(section: HTMLElement) {
  const heading = section.querySelector<HTMLElement>('h1, h2') ?? section;
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
  heading.focus({ preventScroll: true });
}

function goTo(section: HTMLElement) {
  if (lenis) {
    lenis.scrollTo(section, { duration: 1.2, onComplete: () => focusSection(section) });
  } else {
    section.scrollIntoView({ behavior: 'instant', block: 'start' });
    focusSection(section);
  }
}

// In-page links to a section of this page (dock, hero cards). Links to other pages, new-tab clicks
// and the skip link (#main is not a section) keep the browser's own behaviour.
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href*="#"]');
  if (!link || link.target === '_blank') return;
  const url = new URL(link.href, location.href);
  if (url.origin !== location.origin || url.pathname !== location.pathname || url.hash.length < 2) return;
  const section = document.getElementById(decodeURIComponent(url.hash.slice(1)));
  if (!section?.matches('main section[id]')) return;
  e.preventDefault();
  // pushState does not scroll: Back returns to the previous hash, the URL can be shared.
  if (url.hash !== location.hash) history.pushState(null, '', url.hash);
  goTo(section);
});
// Back / Forward: the browser restores the scroll position of each history entry by itself.
