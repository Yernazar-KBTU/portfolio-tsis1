# T1 - Requirements baseline and Agile plan

Project: personal website of Yernazar Altynbekov (KBTU, Information Systems, 3rd year), TSIS #01.
Live: https://yernazar.freedev.app · Repository: https://github.com/Yernazar-KBTU/portfolio-tsis1

This document was written after the build (2026-12-05) from the real history: the brief (`CLAUDE.md`,
`PROMPT.md`), `docs/plan.md` (written before any code, 2026-12-03 18:00), `docs/decisions.md`, git history
and the AI evidence. The requirement IDs are stable; the tests that check them are in `traceability.md`.

## 1. Audience and goals

| Audience | What they want | How the site answers |
|---|---|---|
| Teacher and teaching assistants (primary) | check TSIS #01 content, three languages, quality and evidence | required sections, EN/RU/KZ, privacy page, tests, docs |
| KBTU students | know who "Kirishima" is, find the exam-prep work | "Helping students" block with the real 24 / 0 result |
| Recruiters, admissions, collaborators | projects, skills, a way to get in touch | projects with GitHub links, What I Use, contact links |
| Kazakh- and Russian-speaking visitors | read everything in their language | full RU and KZ versions, switch on every page |

Goals: (G1) present the student truthfully and attractively, (G2) meet every TSIS #01 content and quality
requirement, (G3) be a top-3 site among about 70 student sites, (G4) leave verifiable engineering evidence.

## 2. Scope, constraints, risks, exclusions

- **In scope:** one-page home in three languages (hero, helping students, projects, about, education,
  subjects, What I Use, beyond code, milestones and plans, contact), privacy page, custom 404 pages, tests,
  docs, deployment on InfinityFree.
- **Constraints:** InfinityFree free plan (static files + `.htaccess`, no Node, no SSH); free tools only;
  facts only from `about/about_me.md`; no copying of the design reference (Sawad Framer template);
  deadline 2026-12-06 23:59:59 Almaty.
- **Exclusions (decided):** no login or restricted area (D2: a cosmetic login gets no credit, and nothing
  private is published); no analytics, cookies or tracking; no blog or CMS; no grades, student ID, phone,
  address or date of birth; no `[FILL]` items until the student fills them.
- **Risks and mitigations:**

  | ID | Risk | Mitigation |
  |---|---|---|
  | R1 | AI invents facts (template numbers like "+12 years") | truth rule, `check:content`, test T09 |
  | R2 | private data leaks (student ID, e-mail scraping) | privacy test T09, e-mail joined in the browser (T20) |
  | R3 | design too close to the reference ("Do not copy!") | own code, own content, teal palette D9, signature details |
  | R4 | free hosting: no SSL yet → `.htaccess` HSTS locks visitors out | SSL-first deploy step (README) |
  | R5 | RU/KZ machine translation errors | key-parity test, student proofreading (open) |
  | R6 | motion hurts accessibility or hides content without JS | reduced-motion and no-JS tests T11/T13 |
  | R7 | AI rate limits / tool changes mid-project | evidence of every tool switch (Claude Code ↔ ChatGPT/Codex) |

## 3. Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | The home page shows the name, the nickname "Kirishima", a short introduction, the photo and a clearly visible language selector. | Must |
| FR-02 | The site exists in English, Russian and Kazakh; the language can be switched from every page (home, privacy, 404) and the visitor stays on the same page (and section on the home page). | Must |
| FR-03 | Education shows KBTU, the major (Information Systems, 2024-2028) and the previous school (No. 35, Ust-Kamenogorsk, with honours). | Must |
| FR-04 | Completed subjects are listed with accurate descriptions only where the student confirmed them; Statistics, Web Development and OOP are highlighted. | Must |
| FR-05 | A "Helping students" block shows the exam-prep websites and the verified result (24 students, 4-hour session, 0 failed the Statistics final). | Must |
| FR-06 | Projects (VoroniX family, Ritm, Smart Campus) show a description, stack, a product screenshot and a link only to public repositories. | Must |
| FR-07 | Hobbies, gym numbers, achievements, extracurricular activities and skills/tools ("What I Use") are shown. | Must |
| FR-08 | Contact: e-mail protected from simple bots (Copy button) and professional links from one config file; an entry without a URL renders nothing. | Must |
| FR-09 | A privacy statement page in every language, linked from the footer and the contact section. | Must |
| FR-10 | Unknown URLs show a custom 404 page with a way back home, in every language. | Should |
| FR-11 | A fixed navigation dock reaches every section; section jumps are smooth, update the URL and move focus. | Must |
| FR-12 | `/` redirects to `/en/` and works without JavaScript (meta refresh + visible link). | Must |
| FR-13 | Future study and career plans (IELTS, master's in the USA) are shown. | Must |
| FR-14 | A contact form exists only when it can really send (Web3Forms key set); with JS it validates in place. | Could (built, switched off until the key is set) |

## 4. Non-functional requirements

| ID | Category | Requirement | Measure |
|---|---|---|---|
| NFR-01 | Responsiveness | Layout works from 320 to 1920 px; no horizontal scroll; RU/KZ headings never split words. | T05/T06 at 7 widths, localized tests at 9 widths × 3 languages |
| NFR-02 | Usability | Navigation is always visible; every section is one click away; the language selector is in the same place on every page. | T03, T07, manual test |
| NFR-03 | Accessibility | WCAG 2.2 AA: landmarks, one h1, skip link, visible focus, alt texts, contrast; reduced motion respected; content readable without JS. | axe: 0 serious/critical (T12, T18, T21, T22); Lighthouse a11y 100 |
| NFR-04 | Privacy | No student ID, phone, address, birth date, grades; no cookies, analytics or tracking; e-mail never whole in the HTML. | T09, T20, `check:content` |
| NFR-05 | Security | HTTPS forced + HSTS, strict CSP with script hashes, security headers, no secrets in repo or build, no server code. | T17, secret scan of git history |
| NFR-06 | Performance | Lighthouse Performance ≥ 90 (target 100) on mobile and desktop; images WebP with sizes, lazy below the fold; fonts self-hosted, `swap`. | Lighthouse reports in `tests/results/lighthouse/` |
| NFR-07 | Maintainability | All visible text in `src/i18n/<locale>.ts`; links and data in `src/config/site.ts`; locale files have the same keys; one component per section; README, AGENTS, decisions. | T08 key parity, code review |
| NFR-08 | Truthfulness | Every fact traceable to `about_me.md`; no template numbers or `[FILL]`. | T09, `docs/content-sources.md` |
| NFR-09 | Compatibility | Works in Chromium and WebKit (Safari engine), desktop and phone. | T23 (Chromium, WebKit desktop, WebKit iPhone 13) |

## 5. User stories and acceptance criteria

**US-01** As the teacher, I want a home page that tells me at once who the student is, so that I can start grading.
- AC-01: Given I open `/en/`, when the page loads, then it has a meaningful title and description, `lang="en"`, UTF-8, exactly one `h1` and the landmarks header/nav, main and footer.
- AC-02: Given I open `/`, when JavaScript is off or on, then I reach `/en/` through a meta refresh and a visible link.

**US-02** As a Russian- or Kazakh-speaking visitor, I want to read the whole site in my language, so that I understand everything.
- AC-03: Given I am on the home, privacy or 404 page in one language, when I click RU or KZ in the dock, then the same page opens in that language (on the home page also the same section).
- AC-04: Given the locale files, when the test suite runs, then `ru.ts` and `kk.ts` have exactly the keys of `en.ts` and no empty value.
- AC-05: Given I open `/kk/` or `/ru/`, when the page loads, then `lang` is correct, the text is UTF-8 in its own script, and canonical and `hreflang` links point to the three absolute URLs.

**US-03** As a phone user, I want the site to fit my screen, so that I can read it without zooming or side-scrolling.
- AC-06: Given a width between 320 and 1920 px in any language, when the page is rendered, then there is no horizontal scroll and no heading word is split.
- AC-07: Given a phone, when I use the dock, then it is visible, fixed, has touch-size targets and works with the keyboard.

**US-04** As a keyboard or screen-reader user, I want to use the site without a mouse, so that I get the same content.
- AC-08: Given the home page, when I press Tab once, then the skip link is focused and Enter moves focus to the main content.
- AC-09: Given any page or state (home, privacy, 404, projects preview open, KBTU theme on, contact form), when axe runs, then there are no serious or critical issues.
- AC-10: Given reduced motion or JavaScript off, when I open the page, then all content is visible at once and nothing stays hidden.

**US-05** As a recruiter, I want to contact the student easily, so that I can offer an opportunity.
- AC-11: Given the contact section, when I hover, focus or click the e-mail row, then a working `mailto:` link appears, Copy puts the address on the clipboard and says "Copied"; the built files never contain the whole address.
- AC-12: Given the social config, when the site is built, then only entries with a URL are rendered, every internal link resolves and every new-tab link has `rel="noopener"`.
- AC-13: Given the contact form is enabled, when I submit empty or invalid fields, then messages appear next to the fields, the first invalid field gets focus, and success or failure is announced.

**US-06** As a visitor interested in projects, I want to see what each project looks like, so that I judge the work quickly.
- AC-14: Given a desktop with a mouse, when I hover a project row, then a preview of that product follows the cursor; on phones every row shows an inline screenshot; every image loads (200) and is under 150 KB.

**US-07** As the student, I want no private or invented data on the site, so that I stay safe and honest.
- AC-15: Given the build, when it is scanned, then there is no `[FILL]`, lorem, TODO, student ID, phone number, GPA, IELTS score or template number, and the real numbers (24, 0, 3) are present.
- AC-16: Given any page, when I follow the footer or contact link, then a privacy page in the same language explains what is (not) collected.

**US-08** As any visitor, I want to move around without getting lost, so that I find every section.
- AC-17: Given the dock or a hero card, when I click a section link, then the page glides to that section, the URL hash updates and focus moves to its heading; Back returns; reduced motion jumps instantly.
- AC-18: Given an unknown URL, when the server answers, then the custom 404 page appears with a link home.

**US-09** As the site owner, I want the site to be secure and to work on the real hosting, so that visitors can trust it.
- AC-19: Given the build, when `.htaccess` is checked, then it forces HTTPS, sends HSTS, CSP and security headers and sets the 404 page; pages run under that CSP without violations.
- AC-20: Given the deployed site, when `npm run test:live` runs against https://yernazar.freedev.app, then the pages of all three languages, links and assets pass over HTTPS.
- AC-21: Given Chromium and WebKit (desktop and iPhone), when the home pages of the three languages load, then every section renders with the site font, without script errors or horizontal scroll, and the language switch keeps the page.
- AC-22: Given another person who has not seen the site, when they do the tasks of `manual-test-form.md` on their own phone, then they finish them without help and the defects are recorded.

## 6. Prioritized backlog

| # | Item | Requirements | Priority | Iteration | Status |
|---|---|---|---|---|---|
| B1 | Reference study and plan (layout, tokens, motion spec) | all | Must | v1 | done |
| B2 | Astro skeleton, i18n dictionary, tokens, layout, dock | FR-01, FR-11, NFR-07 | Must | v1 | done |
| B3 | All content sections from about_me | FR-03…FR-07, FR-13 | Must | v1 | done |
| B4 | Privacy page, 404, root redirect, `.htaccess` + CSP | FR-09, FR-10, FR-12, NFR-05 | Must | v1 | done |
| B5 | Test suite (axe, content, i18n, responsive) | NFR-01…NFR-08 | Must | v1 | done |
| B6 | Own accent palette, headline, photo, MBTI badge | FR-01 | Should | v2 | done |
| B7 | Projects: product screenshots + hover preview | FR-06 | Should | v2 | done |
| B8 | Smooth section jumps with focus handling | FR-11 | Could | v2 | done |
| B9 | Protected e-mail, Instagram, optional Web3Forms form | FR-08, FR-14 | Must | v2 | done (form waits for key) |
| B10 | RU and KZ dictionaries, routes, switcher | FR-02 | Must | v3 | done (proofreading open) |
| B11 | Layout for long Cyrillic words | NFR-01 | Must | v3 | done |
| B12 | What I Use section, flag cards | FR-07 | Should | v3 | done |
| B13 | GitHub repository and InfinityFree launch | NFR-05 | Must | v3 | done (v1.0 uploaded and checked live 2026-12-05) |
| B14 | KBTU contextual theme | FR-03 | Could | v3 | done |
| B15 | Engineering docs, traceability, WebKit tests, submission package | all | Must | v4 | done in this release |
| B16 | Manual user test with another person | NFR-02, AC-22 | Must | v4 | **student to do** |
| B17 | Web3Forms key, prep-site links, `[FILL]` facts | FR-05, FR-14 | Could | later | open (open_items.md) |

## 7. Iterations

| Iteration | Date | Tools | What was built | What changed after review |
|---|---|---|---|---|
| **v1 - Sawad build** | 2026-12-03 | Claude Code (Opus 5.5), Codex CLI review | Reference study, plan, Astro site in English, 4 pages, 54 tests, Lighthouse 100; tag `first-ai-output` = `7b54189`, branch/tag `design-01-sawad` | Codex design review: 4 accepted / 4 corrected / 1 rejected (page order, count-up removed, stat size…); Claude self-review: 7 accepted / 2 corrected / 3 rejected (form limits, no-JS form hidden, SSL-first deploy) |
| **v2 - teal, projects, contact** | 2026-12-04 | Claude Code | Teal palette (D9), headline "Sleep? / Not found (404)" (D10), photo + ENTJ-T badge (D11), product screenshots with cursor-following preview (D12), Lenis smooth scroll (D14), protected e-mail + Instagram + optional Web3Forms form (D13); 81 tests | Student reviews: GitHub-page screenshots replaced by product screenshots and the frame removed; preview fixed for scrolling under a still cursor; dock-offset bug fixed |
| **v3 - three languages, What I Use, KBTU theme, launch** | 2026-12-04 22:27 → 2026-12-05 02:25 | ChatGPT (planner) + Codex CLI (`gpt-6.2-sol`), then Claude Code | Favicon (D15), RU + KZ (D16), VoroniX burgundy row (D17), What I Use (D18), Cyrillic heading sizing (D19), flag cards (D20), private repo + InfinityFree launch at yernazar.freedev.app (D21), KBTU theme (D22); 145 tests | VoroniX expandable card built and dropped by the student (D17); KBTU theme start moved later after "the picture changes a bit too early" (evidence 24) |
| **v4 - release** | 2026-12-05 | Claude Code | `siteUrl` fix (SEO), WebKit tests (T23), engineering docs, README, submission package, tag `v1.0-submission` | release uploaded by the student and checked live (122 pass, 2 findings: server image re-encode, host bot check; see `launch/README.md`); manual test pending |

### Teacher supervision checkpoints

The assignment defines five checkpoints (slide 48). Their notes can only come from the student.

| Checkpoint | Date | Teacher feedback | What changed |
|---|---|---|---|
| #01 Requirements approval | [STUDENT: date] | [STUDENT: feedback] | [STUDENT: change, or "no checkpoint held"] |
| #02 Design approval | [STUDENT: date] | [STUDENT: feedback] | [STUDENT] |
| #03 Prototype review | [STUDENT: date] | [STUDENT: feedback] | [STUDENT] |
| #04 Quality review | [STUDENT: date] | [STUDENT: feedback] | [STUDENT] |
| #05 Launch review | [STUDENT: date] | [STUDENT: feedback] | [STUDENT] |
