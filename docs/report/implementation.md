# T4 - Vibe-coded implementation (summary)

## First prompt and first usable output

- **Exact initial prompt:** `PROMPT.md` + `CLAUDE.md` (master brief), saved unchanged by `run.sh` as
  `evidence/ai_exchanges/01_initial_prompt.md` on 2026-12-03 17:38 (Almaty). Context engineering: the prompt
  pointed to the assignment text, the fact sheet `about/about_me.md`, the reference notes, the folder map,
  hard rules (truth, privacy, originality, no fake features, git), technical defaults and skills.
- **Tool:** Claude Code CLI 2.1.335 with Claude Opus 5.5, six phases (study → plan → build → compare → tests →
  self-review), about 70 minutes in total.
- **First usable output:** git tag **`first-ai-output`** = commit `7b54189` (2026-12-03 18:06): an English
  Astro site with every content section, privacy page, 404, `.htaccess` and docs, which built and rendered.

## What the code looks like at release

| Part | Files | Lines | Notes |
|---|---|---|---|
| Astro components, layout, pages | 24 `.astro` | 3,103 | one component per section; text only from dictionaries |
| TypeScript (i18n, config, scripts, lib) | 12 `.ts` | 1,794 | `en.ts`/`ru.ts`/`kk.ts` hold all visible text |
| CSS | 3 | 520 | tokens + global + fonts; component styles are scoped in `.astro` files |
| Tests | 21 `.ts` | 1,532 | 163 Playwright tests (T01-T23) |

Build output: 11 HTML pages, 4 JS bundles (the main one with GSAP + ScrollTrigger + Lenis + site scripts is
136 KB minified before HTTP compression; the others ≤ 3 KB), self-hosted fonts and WebP/JPEG images, 1.78 MB in total, all static.

- **Semantic HTML:** `header > nav` (dock), `main` with one `section` per topic and one `h1`, `footer`; lists for
  rows; real links and buttons; `lang` on language names.
- **Maintainable CSS:** design tokens as custom properties (`tokens.css`); no raw colours in components; layout
  with flex/grid and container-based type sizes (D19).
- **Appropriate JavaScript:** only progressive enhancement (motion, smooth scroll, project preview, KBTU theme,
  e-mail join + Copy). No framework at runtime; content works without JS (test T11/T13).
- **Content separate from presentation:** `src/i18n/*.ts` (text), `src/config/site.ts` (links, data).

## Cleaning generated code (slide 25)

| Check | Result |
|---|---|
| Unused code | unused export `isLocale` and two needless exports removed (`ccd1f08`) |
| Placeholder text | unfilled `[FILL]` markers, placeholder Latin text and to-do notes are blocked by `check:content` and T09 |
| Fabricated claims | template numbers blocked (T09); count-up "0 students" removed; IELTS score and GPA blocked |
| Exposed secrets | none; full-history scan (`security-scan.md`); the literal student ID used *inside* the privacy test was replaced by a generic pattern (`c390a81`) |
| Unnecessary packages | runtime dependencies are only `astro`, `gsap`, `lenis`; everything else is dev-only (tests, fonts, icons, docs tooling) |

## Repository

- GitHub: https://github.com/Yernazar-KBTU/portfolio-tsis1 (private at the time of writing), branch `main`.
- Commits in Conventional Commits style under the student's identity, without AI attribution lines;
  tags `first-ai-output`, `design-01-sawad` (v1 design) and `v1.0-submission` (this release).
- `README.md` (what, how to run, test, deploy) and `AGENTS.md` (scope, commands, conventions, acceptance criteria).
- Known history issue: commit `b788073` (made by ChatGPT) bundled prompts 08-13 into one commit (D21).
