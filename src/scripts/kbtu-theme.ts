// Contextual KBTU theme (decision D22). While the visitor reads the KBTU story (Education + Subjects),
// <html> gets data-theme-accent="kbtu": tokens.css swaps the accent tokens (gold / red / snow) and the
// profile card crossfades to the KBTU photo. Everything visual is CSS; this file only flips the attribute.
// - One ScrollTrigger decides the state from the scroll position on every update, so fast scrolling,
//   dock jumps (Lenis), Back/Forward and reloads mid-page all end in the right state.
// - A second, one-shot trigger loads the KBTU photo one screen before Education (not on page load, LCP).
// - Not inside the reduced-motion branch: reduced-motion visitors get the same switch, only without
//   transitions (CSS). Without JS nothing changes.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const education = document.getElementById('education');
const subjects = document.getElementById('subjects');
const photo = document.querySelector<HTMLPictureElement>('[data-kbtu-photo]');

let loaded = false;
function loadPhoto() {
  if (loaded || !photo) return;
  loaded = true;
  photo.querySelectorAll<HTMLSourceElement>('source[data-srcset]').forEach((s) => (s.srcset = s.dataset.srcset!));
  const img = photo.querySelector<HTMLImageElement>('img[data-src]');
  if (img) img.src = img.dataset.src!;
}

function setKbtu(on: boolean) {
  if (on) {
    loadPhoto();
    root.dataset.themeAccent = 'kbtu';
  } else if (root.dataset.themeAccent) {
    delete root.dataset.themeAccent;
  }
}

if (education) {
  ScrollTrigger.create({
    trigger: education,
    start: 'top bottom+=100%', // one screen before Education reaches the viewport
    once: true,
    onEnter: loadPhoto
  });
  ScrollTrigger.create({
    trigger: education,
    start: 'top 45%', // same line where the dock moves to Education (motion.ts)
    endTrigger: subjects ?? education, // Subjects are KBTU subjects: same story
    end: 'bottom 40%',
    onToggle: (self) => setKbtu(self.isActive),
    onRefresh: (self) => setKbtu(self.isActive)
  });
}
