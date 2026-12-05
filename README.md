<p align="center">
  <img src="docs/readme/banner.png" width="100%" alt="Yernazar Altynbekov - 'Sleep? Not found (404)' - yernazar.freedev.app, with a screenshot of the home page">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Astro-7-151312?logo=astro&logoColor=white" alt="Astro 7">
  <img src="https://img.shields.io/badge/TypeScript-strict-1F8A91?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Playwright-163_tests_passing-1F8A91?logo=playwright&logoColor=white" alt="Playwright: 163 tests, 162 passed, 1 skipped by design">
  <img src="https://img.shields.io/badge/Lighthouse-100%20%C2%B7%20100%20%C2%B7%20100%20%C2%B7%20100-1F8A91?logo=lighthouse&logoColor=white" alt="Lighthouse 100 in all four categories (local preview)">
  <img src="https://img.shields.io/badge/languages-EN%20%C2%B7%20RU%20%C2%B7%20KZ-E9DCC0" alt="Languages EN, RU, KZ">
  <a href="https://yernazar.freedev.app"><img src="https://img.shields.io/badge/live-yernazar.freedev.app-3FC1C9" alt="Live site"></a>
</p>

# Yernazar Altynbekov - personal website

Personal portfolio of **Yernazar Altynbekov** ("Kirishima"), 3rd-year Information Systems student at KBTU,
Almaty. Built for the KBTU Software Engineering assignment **TSIS #01** ("Vibe-coded personal website")
with an AI-assisted, test-driven workflow.

**Live demo:** https://yernazar.freedev.app (English `/en/`, Russian `/ru/`, Kazakh `/kk/`)

## Screenshots

| | English | Русский | Қазақша |
|---|---|---|---|
| Desktop 1440 | ![EN desktop](docs/readme/home-en-1440.png) | ![RU desktop](docs/readme/home-ru-1440.png) | ![KZ desktop](docs/readme/home-kk-1440.png) |
| Phone 390 | <img src="docs/readme/home-en-390.png" width="220" alt="EN phone"> | <img src="docs/readme/home-ru-390.png" width="220" alt="RU phone"> | <img src="docs/readme/home-kk-390.png" width="220" alt="KZ phone"> |

| Projects: cursor-following preview | KBTU theme while reading Education |
|---|---|
| ![Projects hover preview](docs/readme/projects-hover-1440.png) | ![KBTU theme on](docs/readme/kbtu-theme-on-1440.png) |

## Features

- **Three full languages** (EN, RU, KZ) from one template; the switcher keeps the page and the section.
- **Real content only:** every fact traced to the student's own fact sheet (`docs/content-sources.md`);
  the strongest proof is real: 24 students prepared for the Statistics final, 0 failed.
- **Projects** with product screenshots and a cursor-following preview (inline images on touch screens).
- **Motion that respects people:** GSAP reveals and Lenis smooth section jumps, all off with reduced motion;
  everything readable without JavaScript.
- **Contextual KBTU theme:** the accent turns gold and the photo changes while Education and Subjects are in view.
- **Privacy by design:** no cookies, no analytics, e-mail never whole in the HTML, no private identifiers.
- **Security headers:** HTTPS + HSTS, strict CSP with script hashes, custom 404, cache rules (`.htaccess`).
- **Accessible:** landmarks, one h1, skip link, visible focus, alt texts, WCAG AA contrast, axe-clean.

## Tech stack

| Layer | Tools |
|---|---|
| Site | Astro 7 (static output), TypeScript, plain CSS with custom properties |
| Motion | GSAP 3 + ScrollTrigger, Lenis |
| Fonts and icons | Poppins + Montserrat (self-hosted, OFL), Lucide, Simple Icons |
| Tests | Playwright (Chromium, WebKit desktop, iPhone), @axe-core/playwright, Lighthouse |
| Docs | Markdown, own SVG diagram renderer (`scripts/diagram-style.js` + `scripts/uml-draw.js`), Mermaid models (`*.mmd`) |
| Hosting | InfinityFree free plan, `yernazar.freedev.app` |

## Architecture

```mermaid
flowchart LR
  subgraph content[Content]
    dict["i18n/en.ts · ru.ts · kk.ts<br/>all visible text"]
    cfg["config/site.ts<br/>links, e-mail parts, images"]
  end
  subgraph pages[Pages - one per locale]
    home["[lang]/index.astro"]
    priv["[lang]/privacy.astro"]
    nf["[lang]/404.astro"]
  end
  base["layouts/Base.astro<br/>head, skip link, Dock + LangSwitch, Footer"]
  comps["components/*.astro<br/>one per section"]
  js["scripts/*.ts<br/>motion, smooth-scroll, projects-preview, kbtu-theme, contact"]
  dist["dist/ static HTML + .htaccess"]
  home --> base
  priv --> base
  nf --> base
  home --> comps
  comps --> dict
  comps --> cfg
  base --> js
  base -->|astro build + postbuild CSP| dist
```

More diagrams (sitemap, sequence, component, deployment) are in [`docs/report/design.md`](docs/report/design.md).

## Getting started

Requirements: Node.js 20+ and npm.

```bash
npm ci                      # install exact dependencies
npm run dev                 # http://localhost:4321/en/
npm run build               # dist/ (+ CSP hashes in dist/.htaccess)
npx playwright install chromium webkit
npm test                    # Playwright + axe (builds a form-test copy on :4323 by itself)
```

| Command | What it does |
|---|---|
| `npm run preview` | serve `dist/` on :4321 |
| `npm run check:content` | scan `dist/` for `[FILL]`, lorem, TODO, student IDs, phone numbers, plain e-mail |
| `npm run test:live` | run the suite against `BASE_URL` (e.g. `BASE_URL=https://yernazar.freedev.app`) |
| `node scripts/test-local.mjs` | run the suite against previews on :4322 / :4323 (when `astro dev` occupies :4321) |
| `node scripts/render-diagrams.mjs` | draw the UML figures and wireframes in one style; fails on an overlapping label or crossing lines |
| `node scripts/readme-assets.mjs` | screenshots and banner for this README (needs a preview on :4322) |
| `node scripts/scan-secrets.mjs` | scan the full git history for tokens, keys, passwords and private data |
| `node scripts/build-submission.mjs` | build the TSIS #01 PDFs into `../submission/` |

## Testing and quality

- **163 Playwright tests** in 20 spec files (T01-T23): navigation, three-language switching, responsive layouts
  (320-1920 px, 200 % text), links, forms, accessibility (axe), browser compatibility (WebKit + iPhone),
  error handling (404, redirect, form failure), security headers and CSP, privacy and truth checks.
  Last run 2026-12-05: **162 passed, 1 skipped by design** (`tests/results/last_run.txt`).
- **Lighthouse 13.7.0** (local preview, `/en/`, mobile and desktop): 100 / 100 / 100 / 100.
- **Traceability:** every acceptance criterion → test → result in [`docs/report/traceability.md`](docs/report/traceability.md).
- Manual user test with another person: [`docs/report/manual-test-form.md`](docs/report/manual-test-form.md).

## Deployment (InfinityFree)

1. **Install the free SSL certificate first** and wait until `https://yernazar.freedev.app` opens: `.htaccess`
   forces HTTPS and sends HSTS, so uploading it before SSL works would lock visitors out.
2. `npm run build`.
3. Upload the **contents** of `dist/` (including the hidden `.htaccess`) into `htdocs/`:
   File Manager (upload `release/portfolio-tsis1-v1.0.zip`, then *Extract* into `htdocs`) or FTP with
   `bash scripts/deploy-ftp.sh` (host and user in `.env.deploy`, the password is asked, never stored).
4. `BASE_URL=https://yernazar.freedev.app npm run test:live` (or `node scripts/test-local.mjs --live`), then
   `node scripts/live-shots.mjs` for the eleven framed report screenshots of the live site in `docs/report/launch/shots/` (`launch-shots.mjs`: the first launch set).

Live check of v1.0 (2026-12-05): release files identical on the server, HTTPS + security headers + 404 OK,
123 live tests passed, 8 skipped by design (rerun 17:55); the image-size check notes that the host re-encodes uploaded
JPEGs, so two images are slightly above the 150 KB budget on the live site (the release files are within budget);
details in [`docs/report/launch/README.md`](docs/report/launch/README.md).

Hosting limits: no SSH or server-side Node, daily hit and file-count limits, a JavaScript cookie check on the
first visit (live test runs pass it once in `tests/live-setup.ts`), uploaded images may be re-encoded, possible
InfinityFree interstitial/ads on free subdomains, SSL activation can take minutes to hours, manual uploads (the
live site can lag behind `main`).

## Project structure

```
src/i18n/          config.ts (enabled locales), en.ts / ru.ts / kk.ts (all text), index.ts
src/config/site.ts siteUrl, social links, e-mail parts, Web3Forms key, project links and images
src/components/    one component per section + Dock, LangSwitch, ProfileCard, Row, Icon, SectionHeading
src/layouts/       Base.astro
src/pages/         [lang]/index, [lang]/privacy, [lang]/404, index (redirect), 404
src/scripts/       motion, smooth-scroll, projects-preview, kbtu-theme, contact
src/styles/        tokens.css, global.css, fonts.css
public/            .htaccess, favicon, images (fonts are copied in at build time)
scripts/           build helpers, diagram/README/PDF generators, secret scan, deploy
tests/             Playwright specs (T01-T23) and results/
docs/              plan, decisions (D1-D22), licences, content sources, report/ (T1-T3, T6), readme/
```

## AI-assisted workflow

The site was built with **Claude Code** (Claude Opus 5.5) from a written brief, a repository map, rules and
skills (context engineering), with **ChatGPT + Codex CLI** (`gpt-6.2-sol`) as planner and coder while Claude was
rate-limited, and a **Codex** design review. Every exchange (exact prompt, response, problems, changes,
verification) is logged outside this repository in `evidence/ai_exchanges/` and submitted as `03_AI_Evidence.pdf`.
The first usable AI output is tagged `first-ai-output`; the submitted release is tagged `v1.0-submission`.
Instructions for coding agents: [`AGENTS.md`](AGENTS.md).

## Decisions

22 design decisions with options and trade-offs (D1 Astro static … D22 contextual KBTU theme):
[`docs/decisions.md`](docs/decisions.md). Summary table in [`docs/report/design.md`](docs/report/design.md#10-design-decisions-and-trade-offs).

## Licences and credits

Code and texts © 2026 Yernazar Altynbekov. Third-party libraries, fonts and icons with their licences:
[`docs/licenses.md`](docs/licenses.md) (Astro MIT, GSAP standard licence, Lenis MIT, Poppins/Montserrat OFL 1.1,
Lucide ISC, Simple Icons CC0 - brand marks remain trademarks). Layout inspired by the Framer template "Sawad";
no code, images or text of it are used.

## Author

**Yernazar Altynbekov** - KBTU, School of Information Systems ·
[GitHub](https://github.com/Yernazar-KBTU) · [LinkedIn](https://www.linkedin.com/in/yernazar-altynbekov-20b71b3a1) ·
[yernazar.freedev.app](https://yernazar.freedev.app)
