// Site motion (plan.md §6). Hover states are CSS. Everything that moves lives inside the
// "(prefers-reduced-motion: no-preference)" branch, so reduced-motion visitors see a static page.
// Content is never hidden without JS: only html.motion (set by an inline script) hides the
// [data-load] blocks, and this script removes that class as soon as GSAP owns the elements.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './smooth-scroll'; // Lenis + in-page section links (D14)
import './kbtu-theme'; // contextual KBTU accent theme + photo (D22)

gsap.registerPlugin(ScrollTrigger);
(window as unknown as { __motion?: boolean }).__motion = true;

const root = document.documentElement;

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
// Reference feel: the card fades in first, then the hero items rise 24 px into place one by one;
// further down, every heading, paragraph and row rises in on its own when it scrolls into view.
const RISE = { y: 24, autoAlpha: 0 };
const OUT = 'power2.out';

// Leaf blocks of a section that animate one by one (list items, headings, paragraphs, forms...).
const LEAF = 'li, .heading, h3, p, form, .row, figure, dl, .group-label, .section__intro';
function leaves(el: Element, out: Element[] = []): Element[] {
  for (const child of Array.from(el.children)) {
    if (child.matches('.sr-only, script, style, [data-pp]')) continue; // [data-pp]: fixed hover preview
    if (child.matches(LEAF) || child.children.length === 0) out.push(child);
    else leaves(child, out);
  }
  return out;
}

const mm = gsap.matchMedia();
mm.add('(prefers-reduced-motion: no-preference)', () => {
  const dock = document.querySelector('.dock');
  const card = document.querySelector('[data-profile]');
  const hero = document.querySelector('.hero');
  const heroItems = hero
    ? (Array.from(hero.querySelectorAll('.heading, .hero__lead, .stat, .fcard')) as Element[])
    : [];
  const others = Array.from(document.querySelectorAll('[data-load]')).filter(
    (el) => el !== dock && el !== card && el !== hero
  );

  if (dock) gsap.set(dock, { autoAlpha: 0 });
  if (card) gsap.set(card, { autoAlpha: 0, y: 12 });
  gsap.set(heroItems, RISE);
  gsap.set(others, RISE);
  if (hero) gsap.set(hero, { autoAlpha: 1 });
  root.classList.remove('motion'); // GSAP now holds the hidden state inline

  const intro = gsap.timeline({ defaults: { duration: 0.6, ease: OUT } });
  if (card) intro.to(card, { autoAlpha: 1, y: 0 }, 0);
  if (dock) intro.to(dock, { autoAlpha: 1, duration: 0.5 }, 0.1);
  intro.to(heroItems, { y: 0, autoAlpha: 1, stagger: 0.09 }, 0.25);
  if (others.length) intro.to(others, { y: 0, autoAlpha: 1, stagger: 0.09 }, 0.2);

  // Count-up of the hero numbers (the final values are in the HTML for no-JS / reduced motion).
  document.querySelectorAll<HTMLElement>('.hero .stat__value').forEach((el, i) => {
    const target = Number(el.textContent);
    if (!Number.isFinite(target) || target === 0) return;
    const n = { v: 0 };
    el.textContent = '0';
    intro.to(n, {
      v: target,
      duration: 1.2,
      ease: 'power2.out',
      onUpdate: () => (el.textContent = String(Math.round(n.v)))
    }, 0.5 + i * 0.09);
  });

  // Per-element scroll reveal: rise from +24 px when ~15 % of the element is in view.
  const items = Array.from(document.querySelectorAll('[data-reveal]')).flatMap((s) => leaves(s));
  // opacity, not autoAlpha: visibility:hidden would take every link below the fold out of the
  // Tab order. Focusing one scrolls it into view, which fires its trigger and reveals it.
  gsap.set(items, { y: 24, opacity: 0 });
  ScrollTrigger.batch(items, {
    start: 'top 85%',
    once: true,
    onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, duration: 0.6, ease: OUT, stagger: 0.08 })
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

// Fonts change line heights: recalculate trigger positions once they are in.
document.fonts?.ready.then(() => ScrollTrigger.refresh());
