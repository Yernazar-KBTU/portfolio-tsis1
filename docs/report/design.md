# T3 - Software design and UML

All diagrams are editable Mermaid sources in `uml/*.mmd`, rendered to `uml/out/*.svg` (and 2× PNG) with
`node scripts/render-diagrams.mjs` (Mermaid 12 running locally in Playwright Chromium, theme `uml/theme.json`
built from the site tokens). Wireframes are hand-drawn SVG files in `wireframes/`.

## 1. Sitemap

Source: [`uml/sitemap.mmd`](uml/sitemap.mmd)

![Sitemap](uml/out/sitemap.svg)

Every language has the same three pages: home (one page with ten sections), privacy and 404.
`/` is a static redirect to `/en/`; any unknown URL gets `/404.html` through `ErrorDocument` in `.htaccess`.

## 2. Low-fidelity wireframes

| Desktop (1440 px) | Phone (390 px) |
|---|---|
| ![Desktop wireframe](wireframes/wireframe-desktop.svg) | ![Phone wireframe](wireframes/wireframe-mobile.svg) |

Desktop: two columns, a sticky profile card on the left (only when the window is at least 780 px tall), the
content column on the right and a fixed dock with the language selector at the top. Phone: one column, the
card first, the same dock (icons + EN/RU/KZ), project screenshots inline instead of the hover preview.
These wireframes were drawn after the build to document the layout; the original plan with measured
reference values is `../plan.md` (2026-12-03).

## 3. Behaviour: sequence diagrams

**Language switch** (required diagram) - source [`uml/seq-language-switch.mmd`](uml/seq-language-switch.mmd)

![Language switch sequence](uml/out/seq-language-switch.svg)

**Contact flow** - source [`uml/seq-contact.mmd`](uml/seq-contact.mmd)

![Contact sequence](uml/out/seq-contact.svg)

## 4. Structure: component / class diagram

Source: [`uml/components.mmd`](uml/components.mmd) (required diagram)

![Component diagram](uml/out/components.svg)

## 5. Deployment

Source: [`uml/deployment.mmd`](uml/deployment.mmd)

![Deployment](uml/out/deployment.svg)

## 6. Architecture

- **Static site generator:** Astro 7 with `output: 'static'` (D1). At build time every page is rendered once per
  locale into plain HTML; the browser receives no framework. 11 HTML files: `/`, `/404.html`, and home,
  privacy and 404 for `en`, `ru`, `kk`.
- **Layers:**
  1. *Content*: `src/i18n/{en,ru,kk}.ts` (all text, typed by `en.ts`), `src/config/site.ts` (URLs, e-mail parts,
     image paths, numbers). Components never contain text (NFR-07).
  2. *Presentation*: `src/layouts/Base.astro` (document head, skip link, dock, footer), one component per section
     in `src/components/`, tokens and global styles in `src/styles/` (plain CSS with custom properties).
  3. *Behaviour* (progressive enhancement, bundled by Vite): `motion.ts` (GSAP + ScrollTrigger reveals, dock
     state), `smooth-scroll.ts` (Lenis), `projects-preview.ts`, `kbtu-theme.ts`, `contact.ts`. Without JS every
     element is visible and every link works.
  4. *Server configuration*: `public/.htaccess` (HTTPS redirect, HSTS, 404, cache headers, security headers);
     `scripts/postbuild.mjs` writes the CSP with SHA-256 hashes of the inline scripts.
- **Quality gates:** `scripts/check-content.mjs` scans `dist/`; Playwright + axe tests in `tests/`.

## 7. Navigation

A fixed dock (D5, D6) holds icon links to the sections and the language selector; it is the same on every
width and page (on privacy and 404 the icons lead back to the home sections). Section jumps glide with Lenis,
update the URL with `pushState` and move focus to the section heading; with reduced motion they are instant
(D14). The active section is marked in the dock. A skip link is the first focusable element. Hero cards link
to Helping students and Projects. The footer links to the privacy page.

## 8. Language-switching mechanism

- Locales are listed once in `src/i18n/config.ts` (`['en', 'ru', 'kk']`, label "KZ" for `kk`).
- `getStaticPaths()` in each `src/pages/[lang]/*.astro` creates one page per locale; `getDict(locale)` gives the
  dictionary; `localePath(locale, page)` builds `/kk/privacy/` etc.
- `LangSwitch.astro` renders a real link for every other locale to the **same page**, so switching works
  without JavaScript. With JS, on the home page it also appends the current section hash (`/kk/#projects`).
- Each page declares `lang`, UTF-8, `hreflang` alternates (absolute URLs) and a canonical URL.
- Fonts: Poppins for Latin, Montserrat for Cyrillic and Kazakh letters, same family name with `unicode-range`
  (D4), so English pages never download the Cyrillic files.
- Adding a language = one dictionary file + one entry in `config.ts` and `index.ts`; test T08 fails if a key is
  missing.

## 9. Storage approach

There is no database, no server code, no cookies and no `localStorage`. The language lives in the URL path,
content lives in TypeScript dictionaries compiled into HTML, images are static files in `public/`. Source is
stored in Git (local + GitHub), the deployable output is `dist/` (also archived as
`release/portfolio-tsis1-v1.0.zip`). The only data that would ever leave the visitor's browser is a contact
form message, and only after the student enables the form (sent to Web3Forms, which forwards it by e-mail).

## 10. Design decisions and trade-offs

Full text with options and trade-offs: [`../decisions.md`](../decisions.md).

| ID | Decision | Main trade-off |
|---|---|---|
| D1 | Astro static build | build step vs. three languages from one template, no client framework |
| D2 | No login | no restricted area vs. no password storage or fake security |
| D3 | `mailto:` form (superseded by D13) | - |
| D4 | Poppins + Montserrat with `unicode-range` | two typefaces in RU/KZ vs. correct Kazakh letters |
| D5 | Fixed dock | differs from the reference vs. always-visible navigation and language switch |
| D6 | Dock also on phones, no hamburger | icon-only nav vs. one consistent navigation |
| D7 | Accessible colours | slightly brighter ghost text vs. WCAG AA |
| D8 | Own typographic tiles / brand marks | less imagery vs. no licensing risk |
| D9 | Teal accent palette | moves away from the reference look on purpose |
| D10 | Headline "Sleep? / Not found (404)" | says little about the person vs. memorable; name in the h1 for screen readers |
| D11 | MBTI as a text badge | small text vs. no icon licensing |
| D12 | Cursor-following project preview | JS + 200 KB images on desktop vs. strong project presentation; touch gets inline images |
| D13 | Web3Forms form only with a key | third party sees messages vs. no mailbox password on the server |
| D14 | Lenis smooth scroll | 5 KB gzipped JS, inertia vs. consistent glide and focus handling |
| D15 | Monochrome favicon | plain vs. readable at 16 px |
| D16 | Three full languages, label KZ | three dictionaries to maintain |
| D17 | VoroniX as a burgundy row | less detail vs. consistent list, less code |
| D18 | What I Use section | trademarks and an AI illustration vs. personal, concrete content |
| D19 | Container-based heading sizes | smaller RU/KZ headings vs. no broken words |
| D20 | CSS flag strips | simplified flags vs. no images or emoji |
| D21 | GitHub repo + InfinityFree | manual deploy vs. required free hosting |
| D22 | Contextual KBTU theme | page restyles for 0.6 s vs. a memorable signature detail |

## 11. Reuse and licences

Reused components and their licences are listed in [`../licenses.md`](../licenses.md): Astro (MIT), GSAP (standard
"no charge" licence), Lenis (MIT), Poppins and Montserrat (OFL 1.1), Lucide (ISC), Simple Icons (CC0, marks
are trademarks), Playwright (Apache-2.0), axe-core (MPL-2.0), Mermaid and marked (MIT, docs tooling only).
