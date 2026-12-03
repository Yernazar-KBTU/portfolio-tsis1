// Site motion (plan.md §6). Reference feel: blocks drop in from 20 px above with a soft 0.5 s
// ease; hover states are CSS. Everything that moves lives inside the
// "(prefers-reduced-motion: no-preference)" branch, so reduced-motion visitors see a static page.
// Content is never hidden without JS: only html.motion (set by an inline script) hides the
// [data-load] blocks, and this script removes that class as soon as GSAP owns the elements.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
(window as unknown as { __motion?: boolean }).__motion = true;

const root = document.documentElement;
const EASE = 'power1.inOut'; // ~cubic-bezier(.44,0,.56,1) of the reference
const DROP = { y: -20, autoAlpha: 0 };

// ---------- Active section in the dock (not motion: always on) ----------
const dockLinks = new Map<string, HTMLElement>();
document.querySelectorAll<HTMLElement>('[data-dock-target]').forEach((a) => dockLinks.set(a.dataset.dockTarget!, a));
// Which dock item a section belongs to.
const sectionToDock: Record<string, string> = {
  top: 'top',
  about: 'top',
  teaching: 'teaching',
  projects: 'projects',
  education: 'education',
  subjects: 'education',
  skills: 'skills',
  contact: 'contact'
};
function setActive(id: string | null) {
  dockLinks.forEach((a, key) => {
    const on = key === id;
    a.classList.toggle('is-active', on);
    if (on) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
}
document.querySelectorAll<HTMLElement>('main section[id]').forEach((section) => {
  ScrollTrigger.create({
    trigger: section,
    // the first section counts from the very top of the page (the card sits above it on phones)
    start: section.id === 'top' ? 'top bottom' : 'top 45%',
    end: 'bottom 45%',
    onToggle: (self) => {
      if (self.isActive) setActive(sectionToDock[section.id] ?? null);
    }
  });
});

setActive('top');

// ---------- Motion ----------
const mm = gsap.matchMedia();
mm.add('(prefers-reduced-motion: no-preference)', () => {
  // M1/M2: load. Dock, card and hero drop in; the card first, the hero 0.2 s later.
  const dock = document.querySelector('.dock');
  const card = document.querySelector('[data-profile]');
  const hero = document.querySelector('.hero');
  const loadTargets = [dock, card, hero].filter(Boolean) as Element[];
  gsap.set(loadTargets, DROP);
  root.classList.remove('motion'); // GSAP now holds the hidden state inline
  const intro = gsap.timeline({ defaults: { duration: 0.5, ease: EASE } });
  if (dock) intro.to(dock, { y: 0, autoAlpha: 1 }, 0);
  if (card) intro.to(card, { y: 0, autoAlpha: 1 }, 0.1);
  if (hero) intro.to(hero, { y: 0, autoAlpha: 1 }, 0.3);
  // Other [data-load] blocks (privacy / 404 pages)
  document.querySelectorAll('[data-load]').forEach((el) => {
    if (!loadTargets.includes(el)) intro.fromTo(el, DROP, { y: 0, autoAlpha: 1 }, 0.2);
  });

  // Own detail: hero numbers count up once, after the hero has landed.
  document.querySelectorAll<HTMLElement>('.hero [data-count]').forEach((el, i) => {
    countUp(el, 0.65 + i * 0.08);
  });

  // M3: each section drops in once when half of it (max half a screen) is visible.
  gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((section) => {
    gsap.from(section, {
      ...DROP,
      duration: 0.5,
      ease: EASE,
      scrollTrigger: {
        trigger: section,
        start: () => `top+=${Math.min(section.offsetHeight * 0.5, window.innerHeight * 0.5)} bottom`,
        once: true,
        invalidateOnRefresh: true,
        onEnter: () => {
          section.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => countUp(el, 0.2));
        }
      }
    });
  });

  // Own detail: the education line draws with scroll.
  const timeline = document.querySelector('[data-timeline]');
  const fill = document.querySelector('[data-timeline-fill]');
  if (timeline && fill) {
    gsap.fromTo(
      fill,
      { scaleY: 0 },
      { scaleY: 1, ease: 'none', scrollTrigger: { trigger: timeline, start: 'top 75%', end: 'bottom 55%', scrub: 0.6 } }
    );
  }
});

function countUp(el: HTMLElement, delay: number) {
  const end = Number(el.dataset.count);
  if (!Number.isFinite(end) || end <= 0 || el.dataset.counted) return;
  el.dataset.counted = '1';
  const state = { v: 0 };
  el.textContent = '0';
  gsap.to(state, {
    v: end,
    duration: 1.2,
    delay,
    ease: 'power2.out',
    onUpdate: () => {
      el.textContent = String(Math.round(state.v));
    }
  });
}

// Fonts change line heights: recalculate trigger positions once they are in.
document.fonts?.ready.then(() => ScrollTrigger.refresh());
