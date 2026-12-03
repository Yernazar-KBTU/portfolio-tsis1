# Build plan - Yernazar Altynbekov portfolio (TSIS #01)

Inputs: `../CLAUDE.md` (brief and rules), `../research/SAWAD_NOTES.md` (reference study),
`../about/about_me.md` (only source of facts). Decisions with trade-offs: `decisions.md`.

## 1. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Generator | Astro 7 (`output: 'static'`) | builds plain HTML/CSS/JS for InfinityFree (no Node there); components + typed content; zero JS by default |
| Styling | Plain CSS with custom properties (`src/styles/tokens.css`, `global.css`) + scoped `<style>` per component | the reference is a small, fixed design system; Tailwind would add a build layer without a gain |
| Motion | GSAP 3 + ScrollTrigger (npm, bundled by Astro/Vite) | brief default; `gsap.matchMedia()` gives a clean reduced-motion split |
| Smooth scroll | none (native) | the reference uses native scrolling (no Lenis, no `scroll-behavior`), see SAWAD_NOTES §5 |
| Fonts | Poppins 400/500/600/700 latin + latin-ext (Fontsource woff2, self-hosted, OFL); Montserrat cyrillic + cyrillic-ext as a `unicode-range` companion (only downloaded when KZ/RU text appears) | Poppins has no Cyrillic; see decisions D4 |
| Icons | Lucide (ISC), path data inlined by our own `Icon.astro` | no icon font, no request, our own selection |
| Tests | `@playwright/test` + `@axe-core/playwright`, `BASE_URL` env | brief §4 |
| Hosting | InfinityFree, `public/.htaccess` | brief §1 |

## 2. File structure

```
site/
  astro.config.mjs        static output, trailingSlash 'always', site URL placeholder
  package.json            scripts: dev, build, preview, test, test:live, check:content
  public/
    .htaccess             HTTPS, 404, caching, security headers (CSP)
    fonts/                woff2 (copied from Fontsource at build time by scripts/copy-fonts.mjs)
    favicon.svg           own "YA" monogram
    robots.txt
  src/
    config/site.ts        name, base URL, social links (empty URL = not rendered), e-mail (empty now), project URLs
    i18n/
      config.ts           locales = ['en'], defaultLocale = 'en', labels for the switcher
      en.ts               ALL visible text, alt texts, meta, validation messages (typed `Dict`)
      index.ts            getDict(locale), localized path helpers
    styles/
      tokens.css          colours, type scale, spacing, radii, breakpoints (as comments), motion tokens
      global.css          reset, @font-face, base typography, utilities, focus, reduced motion
    components/
      Icon.astro          inline Lucide paths
      Dock.astro          icon dock (nav landmark), tooltips, active section, language switch
      LangSwitch.astro    renders enabled locales only
      ProfileCard.astro   sticky card: "YA" slot, name, "aka Kirishima", intro, socials
      SectionHeading.astro  two-tone h2 (white line + ghost line)
      Row.astro           list row (link or static) with arrow
      Hero.astro          h1 two-tone, intro, stats, two feature cards
      About.astro         short story
      Teaching.astro      24/0 proof block + prep-site rows
      Projects.astro      VoroniX family + other projects
      Education.astro     timeline
      Subjects.astro      3 highlighted cards + compact list
      Skills.astro        skill tiles + languages
      Beyond.astro        hobbies, gym stats strip, school sports
      Milestones.astro    achievements & activities + plans
      Contact.astro       links from config; mailto form only when an e-mail is configured
      Footer.astro
    layouts/Base.astro    <html lang>, meta, skip link, motion bootstrap, dock, footer
    lib/
      validate.ts         contact form validation (pure, unit-tested)
      flatten.ts          key flattening for the i18n parity test
    scripts/
      motion.ts           GSAP: load, section reveals, count-up, timeline draw, active dock
      contact.ts          form -> validation -> mailto: URL
    pages/
      index.astro         redirect to /en/ (meta refresh + link, no JS needed)
      [lang]/index.astro  one-page home, getStaticPaths from enabled locales
      [lang]/privacy.astro
      404.astro
  tests/                  Playwright specs + results/
  docs/                   plan.md, decisions.md, licenses.md, motion.md
  README.md, AGENTS.md
```

## 3. Components and sections (order on the page)

Left column: `ProfileCard` (sticky). Right column, in order:

| # | id | Component | Reference block it re-uses (layout) | Content (about_me §) |
|---|---|---|---|---|
| 0 | `top` | Hero | Hero (h1 + text + stats + 2 cards) | §1 intro, §4 numbers |
| 1 | `about` | About | (new) text block in the Info style | §1, §8, §16 |
| 2 | `teaching` | Teaching | Experience rows + own proof panel | §4 |
| 3 | `projects` | Projects | Recent projects rows | §5 |
| 4 | `education` | Education | Experience rows as a timeline | §2 |
| 5 | `subjects` | Subjects | Hero cards (3 highlighted) + Tools grid (compact list) | §3 |
| 6 | `skills` | Skills | Tools grid | §6, §7 |
| 7 | `beyond` | Beyond | Blog rows + stats strip | §8 |
| 8 | `milestones` | Milestones | Blog rows (meta left/right) | §9, §10, §11 |
| 9 | `contact` | Contact | Contact (links instead of a fake form) | §12 |

Dock items (6 + language): Home `#top`, Teaching, Projects, Education (covers subjects), Skills,
Contact. On every width (like the reference); fixed at the top (see decisions D5).

## 4. i18n structure

- `src/i18n/config.ts`: `export const locales = ['en'] as const; export const defaultLocale = 'en';`
  plus `localeLabels` (`en: 'EN'`, later `kk: 'KZ'`, `ru: 'RU'`) and `htmlLang`.
- `src/i18n/en.ts`: `export const en = { meta, skip, nav, profile, hero, about, teaching, projects,
  education, subjects, skills, beyond, milestones, contact, form, footer, privacy, notFound } ;
  export type Dict = DeepString<typeof en>` (same shape, any string values).
- A new language = `src/i18n/kk.ts` (`export const kk: Dict = {...}`) + one line in the registry in
  `src/i18n/index.ts` + add `'kk'` to `locales`. Components only call `t = getDict(lang)`.
- Language-independent data (URLs, numbers used in counters, repo links) lives in `src/config/site.ts`.
- Routes: `/en/`, `/en/privacy/`; `/` redirects to `/en/`; `404.html` (default locale).
- `<html lang>` from the locale; `<link rel="alternate" hreflang>` for every enabled locale.
- Test `i18n.spec.ts`: every locale file has exactly the keys of `en.ts`.

## 5. Content model (en.ts, abridged)

```ts
hero: { titleLine1: 'Student &', titleLine2: 'Builder', lead: '3rd-year Information Systems student at KBTU...',
        stats: [{ value: 24, label: 'Students prepared' }, { value: 0, label: 'Failed the Statistics final' },
                { value: 3, label: 'Exam-prep websites' }],
        cards: [{ title: 'Exam-prep websites & tutoring', href: '#teaching' }, { title: 'VoroniX: AI CRM family', href: '#projects' }] }
teaching: { title: ['Helping', 'Students'], proof: { big: '24 / 0', text: '...' }, rows: [{ title: 'Statistics', text, meta }] }
projects: { title: ['Selected', 'Projects'], items: [{ key: 'voronix', name, kind, text, stack }] }   // URLs in config
...
form: { errors: { nameRequired, emailInvalid, messageShort } }
```

Numbers shown come only from about_me: 24, 0, 4 hours, 3 sites, 25, 6, +12 kg x 12, 100, 2024-2028.

## 6. Motion plan

Mapping of the reference motion (SAWAD_NOTES §5) to our implementation. Ease token
`--ease-soft: cubic-bezier(.44,0,.56,1)`; in GSAP `power1.inOut` (cubic-bezier(.45,0,.55,1),
visually the same curve).

| Ref | Element | Trigger | Our implementation | Reduced motion |
|---|---|---|---|---|
| M1 | Profile card | load | `gsap.from(card, { y: -20, autoAlpha: 0, duration: .5, ease: 'power1.inOut' })` at ~0.1 s after DOMContentLoaded (we have no hydration delay, so we start sooner than the reference's 0.7 s) | shown at once |
| M2 | Hero column | load | same, delay .2 | shown at once |
| M3 | Each section | scroll in, half visible | `ScrollTrigger` per section, `start: () => 'top+=' + min(0.5*h, 0.5*vh) + ' bottom'`, `once: true`, from `y: -20, autoAlpha: 0`, .5 s | shown at once |
| M4 | Rows | hover | CSS transition .25 s `cubic-bezier(.2,.8,.2,1)` (critically damped spring look) on `background-color`; arrow `translate(2px,-2px)` | colour only, no translate |
| M5 | Dock icon | hover/focus | CSS: tooltip `opacity 0->1`, `translateY(-4px -> 0)` .2 s; also on `:focus-visible` | no translate |
| M6 | Card arrow button | hover | CSS bg + colour inversion .25 s | same (colour only) |
| M7/M8 | Social chip, buttons | hover | CSS bg .2 s | same |
| own | Hero stats | in view once | count-up 0 -> value, 1.2 s `power2.out`, `textContent` snap 1; final value is in the HTML (no-JS / reduced motion show it) | static |
| own | Education timeline line | scroll | `scaleY 0 -> 1` scrubbed (transform-origin top) between first and last item | full line |
| own | Dock active item | scroll | `ScrollTrigger` per section toggles `aria-current="true"`-like class (`is-active`) | same (not motion) |

No-JS / failure safety: an inline head script adds `html.motion` only when JS runs and
`prefers-reduced-motion` is not `reduce`; only `html.motion [data-load]` starts at opacity 0, and a
2.5 s failsafe removes `motion` if the GSAP bundle has not started. Scroll reveals are set by
GSAP itself (`gsap.from`), so without JS nothing is hidden. Only transform and opacity are animated.

## 7. Accessibility plan

- Landmarks: `header` (dock `nav`), `main#main`, `aside` (profile card is inside main? -> no: the
  card is an `aside` with `aria-label`), `footer`. One `h1` (hero), `h2` per section, `h3` per item.
- Skip link "Skip to content" first in tab order, visible on focus.
- Two-tone headings: the ghost line is real text inside the same `h2` (read as one heading).
  Contrast was computed (WCAG formula) for every pair before choosing tokens - decision D7:

  | Pair | Reference | Ours |
  |---|---|---|
  | ghost heading line on bg | `rgba(182,180,189,.2)` = 1.48:1 (fails even large-text 3:1) | `#666468` = 3.16:1 (large-text AA) |
  | muted text `#998F8F` on bg | 5.89:1 | same |
  | accent `#F46C38` on bg | 6.22:1 | same |
  | text on orange card / button | white = 2.98:1 (fails) | `#151312` = 6.22:1 |
  | orange icons on white card | `#F46C38` = 2.98:1 | `#D4501F` = 4.23:1 |
  | text on lime card | near-black 15.7:1 | same |
- Dock icons have visible tooltips + `aria-label`; tooltips also on `:focus-visible`.
- Focus ring: 2 px accent outline + 2 px offset on all interactive elements.
- `prefers-reduced-motion`: no movement (gsap.matchMedia + CSS).
- External links: `target="_blank" rel="noopener noreferrer"` + visually hidden "(opens in a new tab)".

## 8. Performance plan

- Static HTML; GSAP + ScrollTrigger is the only JS (~45 KB gzip), loaded as a module (deferred).
- Fonts: 4 Poppins latin woff2 (~8 KB each) preloaded: 700 and 400 only; `font-display: swap`;
  size-adjusted fallback (`Arial` with `size-adjust`) to cut CLS.
- No raster images in v1 (the photo slot is CSS); when a photo is chosen: AVIF/WebP via
  `astro:assets`, width/height set, EXIF stripped.
- Long cache for `/_astro/*` and `/fonts/*` (hashed or versioned) in `.htaccess`; HTML not cached.
- Target Lighthouse >= 90 in all four categories (mobile and desktop).

## 9. Test list (Playwright, `tests/`)

| # | Spec | Checks |
|---|---|---|
| T01 | home.spec | 200, title, meta description, `lang="en"`, UTF-8, exactly one h1, landmarks |
| T02 | redirect.spec | `/` has meta refresh + link to `/en/` and lands on `/en/` |
| T03 | nav.spec | every dock link points to an existing id; clicking scrolls the section into view |
| T04 | links.spec | every internal link in every page returns 200; every `target=_blank` has `rel=noopener` |
| T05 | responsive.spec | screenshots at 360, 390, 768, 1024, 1280, 1440 |
| T06 | overflow.spec | no horizontal scroll at 320..1440 |
| T07 | mobile-nav.spec | dock visible at 390, all items keyboard reachable, Enter navigates |
| T08 | i18n.spec | key parity of every locale file with en.ts; switcher shows only enabled locales |
| T09 | content.spec | built HTML contains no `[FILL]`, "lorem", "TODO", student ID, phone pattern |
| T10 | 404.spec | unknown URL returns 404 with our page and a link home |
| T11 | motion.spec | reduced motion: every section visible at opacity 1 without scrolling |
| T12 | a11y.spec | axe: no serious/critical on home, privacy, 404 |
| T13 | nojs.spec | JS disabled: every section and the card visible (opacity 1) |
| T14 | social.spec | only configured social links render; no empty href |
| T15 | form.spec | validation unit tests; the form is hidden while no e-mail is configured |
| T16 | privacy.spec | privacy page reachable from footer, has h1 and the contact method |
| T17 | headers.spec | `.htaccess` contains HTTPS redirect, ErrorDocument 404, CSP, nosniff |

All specs read `BASE_URL` (default `http://localhost:4321`), so `BASE_URL=https://<sub>.freedev.app npm run test:live`
works after deployment.
