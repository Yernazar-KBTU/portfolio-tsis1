# T7 - AI workflow and agentic code review

## Tools and models

| Tool | Model (as shown) | Used for | Dates |
|---|---|---|---|
| Claude Code CLI 2.1.335 | Claude Opus 5.5 (`claude-opus-5-5`) | planning, implementation, tests, reviews, docs, release | 2026-12-03, 04, 05 |
| Codex CLI 0.173.0 | CLI default (not printed), read-only | design critique of v1 | 2026-12-03 |
| ChatGPT in the Codex desktop app | `gpt-6.2-sol`, effort medium | planner: gap analysis, mock-ups, prompt files, repo + deploy | 2026-12-04 22:27 → 12-05 01:04 |
| Codex CLI 0.173.0 (`codex exec`) | `gpt-6.2-sol`, effort medium | implementation of ChatGPT/Codex prompts 08-14 | 2026-12-04/05 |

Context engineering: every run started from files, not chat: `CLAUDE.md` (rules), `PROMPT.md` / `prompts/*.md`
(task, context, requirements, tests, output), `about/about_me.md` (facts), `AGENTS.md`, `PROGRESS.md` (state),
the repository map and the relevant source files. The 25 exchanges with formal prompts and complete answers are in
`03_AI_Evidence.pdf` (numbered 1 to 25 there; the numbers below are the evidence file numbers). The categories
cover planning (02, 03), implementation (04, 09, 10, 12, 13, 15, 16, 19, 23), testing (06, 27), debugging (11, 17,
18, 21), refactoring (05, 17), review (05, 07, 08, 22) and the release and its documents (25, 26, 28).

## Agentic reviews and decisions

Two reviews were asked explicitly against requirements, security, accessibility and maintainability. Every
important finding was checked (code, browser, tests) before a decision.

### Review A - Codex design critique (2026-12-03, `reviews/codex_design_review.md`)

| # | Suggestion | Decision | Reason and evidence |
|---|---|---|---|
| A1 | Put Teaching and Projects right after the hero | **Accepted** | strongest real proof first; `src/pages/[lang]/index.astro` |
| A2 | Profile card too tall on phones (571 px) | **Corrected** | smaller photo panel and gaps applied; the name size was kept because 32 px still wraps |
| A3 | Shorten project descriptions to one sentence | **Corrected** | readability part accepted (60ch measure); shortening rejected because the text is the real facts |
| A4 | Count-up shows "0 / 0" for a moment | **Accepted** | a false claim on screen for a second; count-up removed, test T11 checks final values |
| A5 | Tablet hero feels stretched | **Corrected** | stats centred in a 480 px track; cards stay side by side |
| A6 | Move the fixed dock into the profile column | **Rejected** | the dock is the only navigation at every width (D5/D6); a different nav per breakpoint would confuse; overlap solved by `scroll-padding-top` (T03) |
| A7 | Stat numbers 60 px → 70 px | **Accepted** | measured reference value |
| A8 | Feature-card title padding and pattern opacity | **Corrected** | opacity lowered; padding kept because removing it overlaps the arrow button |
| A9 | Remove the orange outline on project thumbs | **Accepted** | hover = row fill + arrow, like the reference |

Totals: 4 accepted, 4 corrected, 1 rejected.

### Review B - Claude self-review (2026-12-03, `reviews/claude_self_review.md`)

| # | Finding | Decision | Reason and evidence |
|---|---|---|---|
| B1 | Too-long form input gave the wrong error message | **Accepted** | `maxlength` 100/254/2000; commit `b1ad19e` |
| B2 | Without JS the `novalidate` form did nothing (fake feature) | **Accepted** | form hidden without JS; commit `b1ad19e` |
| B3 | Component CSS can override `[hidden]` | **Accepted** | global `[hidden]{display:none!important}` |
| B4 | HSTS before SSL would lock visitors out | **Corrected** | redirect kept; SSL-first deploy step added to README |
| B5 | Two axe contrast failures | **Accepted** | colours fixed (`91f1f81`); guarded by T12 |
| B6 | Count-up showed "0" | **Accepted** | same as A4 |
| B7 | `contact.ts` shipped without a form | **Rejected** | 1 KB, no-op, keeps one build path |
| B8 | No `og:image` | **Rejected (for now)** | needed a chosen photo first |
| B9 | `tsc` errors for Node types in tests | **Rejected** | Playwright compiles tests; `src/` has no type errors |
| B10 | Unused export `isLocale` | **Accepted** | removed (`ccd1f08`) |
| B13 | "School of Information Systems" not confirmed | **Corrected** | kept as the student's words, added to open items |

Totals: 7 accepted, 2 corrected, 3 rejected (+2 "no change needed").

### Review C - release review (2026-12-05, this release)

| # | Finding | Decision | Evidence |
|---|---|---|---|
| C1 | SEO 92: relative `hreflang`, no canonical (`siteUrl` empty) | **Accepted** | `siteUrl` set (`ec1d25f`), AC-05 tests, Lighthouse SEO 100 |
| C2 | Student ID written literally in the privacy test and content scan (history) | **Corrected** | generic pattern in new commits (`c390a81`); history not rewritten, repository not published automatically (`security-scan.md`) |
| C3 | No test outside Chromium | **Accepted** | WebKit desktop + iPhone 13 projects (T23, `b430446`) |
| C4 | Firefox project | **Rejected (for this run)** | headless Firefox could not create a profile in the sandbox; left opt-in (`COMPAT_FIREFOX=1`) |

## Summary for slide 31

At least 3 accepted (A1, A4, A7, A9, B1, B2, B5, C1, C3), at least 1 corrected (A2, A3, B4, C2) and at least 1
rejected (A6, B7, B9) suggestion, each with a reason and evidence above. Student verification of the important
findings, in the student's words: "I ran the site and checked the layout against my own critique."
