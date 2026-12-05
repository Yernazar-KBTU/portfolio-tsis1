# T3 - Software design and UML

All figures are SVG files drawn by `scripts/render-diagrams.mjs` in one style (`scripts/diagram-style.js`): rounded
nodes in charcoal or the site teal (`#1f8a91`) with white text and number badges, and one design width, so all print
at the same scale. The run fails if a label overlaps a line, box or label, or if two connectors cross. The Mermaid
models are in `uml/*.mmd`.

## 1. Sitemap

Figure source: [`uml/sitemap.svg`](uml/sitemap.svg), Mermaid version [`uml/sitemap.mmd`](uml/sitemap.mmd)

![Sitemap of yernazar.freedev.app](uml/sitemap.svg)

Level 1 has the three page types: the home page (01), the privacy page (02) and the 404 page (03). One home node
stands for the three language homes `/en/`, `/ru/` and `/kk/`, because all three have the same ten sections
(level 2, 01.1-01.10 in scroll order). The small charcoal nodes are the real URLs of the privacy and 404 pages.
`/` is a static redirect to `/en/`; any unknown URL gets `/404.html` through `ErrorDocument` in `.htaccess`.

## 2. Low-fidelity wireframes

Figure source: [`wireframes/wireframes.svg`](wireframes/wireframes.svg)

![Low-fidelity wireframes, desktop 1440 px and phone 390 px](wireframes/wireframes.svg)

Desktop: two columns, a sticky profile card on the left (only when the window is at least 780 px tall), the
content column on the right and a fixed dock with the language selector at the top. Phone: one column, the
card first, the same dock (icons + EN/RU/KZ), project screenshots inline instead of the hover preview.
These wireframes were drawn after the build to document the layout; the original plan with measured
reference values is `../plan.md` (2026-12-03).

## 3. Behaviour: sequence diagrams

### 3.1 Language switch

Figure source: [`uml/seq-language-switch.svg`](uml/seq-language-switch.svg), Mermaid version
[`uml/seq-language-switch.mmd`](uml/seq-language-switch.mmd) (required diagram)

![Sequence diagram of the language switch](uml/seq-language-switch.svg)

Notes to the numbered steps:

- **Step 1.** The visitor reads `/en/` at the Projects section and clicks "KZ". At build time Astro has rendered every page once per locale from `getDict(locale)` (`en.ts`, `ru.ts`, `kk.ts`), so
   each LangSwitch link already points to the same page in the other locale.
- **Step 2.** With JavaScript, LangSwitch adds the current section hash, so the visitor stays at the same section.
- **Step 3.** Without JavaScript, and on the privacy and 404 pages, the pre-rendered link is used as it is (`/kk/`,
   `/kk/privacy/`, `/kk/404/`).
- **Steps 4-6.** The browser loads the static page over HTTPS; the host answers with UTF-8 HTML and `lang="kk"`.
- **Step 7.** The page renders with Poppins (Latin) and Montserrat (Cyrillic and Kazakh letters); "KZ" is marked
   `aria-current`. No cookie and no localStorage are used: the language lives only in the URL path.

### 3.2 Contact flow

Figure source: [`uml/seq-contact.svg`](uml/seq-contact.svg), Mermaid version [`uml/seq-contact.mmd`](uml/seq-contact.mmd)

![Sequence diagram of the contact flow](uml/seq-contact.svg)

Notes to the numbered steps:

- **Step 1.** Without JavaScript the address is shown as "y_altynbekov [at] kbtu.kz" text, next to the links to LinkedIn,
   GitHub and Instagram. `site.ts` holds the address as user and domain, so the HTML never contains it whole.
- **Step 2.** With JavaScript, `contact.ts` joins user, "@" and domain into the visible text.
- **Steps 3-4.** The `mailto:` link is set on the first hover, focus or tap only.
- **Steps 5-6.** A click opens the visitor's own mail app.
- **Steps 7-9.** "Copy" calls `navigator.clipboard.writeText` and announces "Copied" in an `aria-live` region for 2 s.

A Web3Forms form is rendered only when `contactForm.accessKey` is set; it is empty now (decision D13).

## 4. Structure: component diagram

The component diagram is split into two figures so that no connector crosses another. Mermaid version of both:
[`uml/components.mmd`](uml/components.mmd) (required diagram).

Part 1, pages, layout and components: [`uml/components-structure.svg`](uml/components-structure.svg)

![Component diagram, part 1: pages, layout and components](uml/components-structure.svg)

Part 2, content, configuration, scripts and styles: [`uml/components-data.svg`](uml/components-data.svg)

![Component diagram, part 2: content, configuration, scripts and styles](uml/components-data.svg)

## 5. Deployment

Figure source: [`uml/deployment.svg`](uml/deployment.svg), Mermaid version [`uml/deployment.mmd`](uml/deployment.mmd)

![Deployment and release flow](uml/deployment.svg)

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
are trademarks), Playwright (Apache-2.0), axe-core (MPL-2.0), marked (MIT, docs tooling only).
