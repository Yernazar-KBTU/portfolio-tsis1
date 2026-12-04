# Content sources (truth check)

Every statement on the site and its source in `../about/about_me.md` (section number).
Status: all items are `public` there. Items marked *confirm* are in `../open_items.md`.

| Site text (en.ts key) | Source |
|---|---|
| Name, "aka Kirishima", known at KBTU for exam-prep websites (`profile`, `about.paragraphs[1]`) | §1 |
| Hometown Ust-Kamenogorsk (Oskemen), now Almaty (`profile.bio`, `about`) | §1 |
| Hero headline "Sleep? / Not found (404)" (`hero.titleLine*`) | student's own joke headline, confirmed 2026-12-04 (decisions D10) |
| Hero lead = one-line intro (`hero.lead`, `meta.description`) | §1 (draft) - *confirm* |
| 24 students prepared online / 0 failed the Statistics final / 4-hour session (`hero.stats`, `teaching.proof`, `milestones`) | §3, §4, §9, §16 |
| 3 exam-prep websites: Statistics, Web Development, OOP (`hero.stats[2]`, `teaching.rows`, `subjects.highlights`) | §3, §4 |
| KBTU, School of Information Systems, Information Systems, 2024-2028, 3rd year 2026-2027 (`education`, `about.facts`) | §2 - official names *confirm* |
| School No. 35, Ust-Kamenogorsk, pre-school class to grade 11, graduated with honours, favourite subjects, extra English courses, maths competitions (no results claimed) (`education.items[1]`, `milestones`) | §2, §9 |
| Completed subjects list, Software Engineering current (`subjects`) | §3 (Cybersecurity left out: `[FILL]`) |
| Projects VoroniX, VoroniX.ai, VoroniX AI, Ritm, Smart Campus: descriptions and stacks (`projects.items`) | §5 (README facts) |
| Skills: Python since school, C++, JS, TS, HTML/CSS, React, Git/GitHub, WordPress & Webflow, own AI agents from an LLM API, deep learning basics, AI coding agents, video editing with Alight Motion/CapCut (`skills.items`) | §6 |
| Languages: Kazakh native, Russian native, English B2, preparing for IELTS (no score) (`skills.languages`) | §7 |
| Gym: 25 pull-ups, 6 bar muscle-ups, +12 kg x 12, 100 push-ups (`beyond.gym`) | §8 |
| Startups, self-learning with YouTube, judo and dance a few months in school, films/series, drawing, books (`beyond`) | §8 |
| Activities: exam-prep websites & sessions (author, tutor), own startups (founder/developer) (`milestones.activities`) | §10 |
| Plans: IELTS now, master's in the USA next (`milestones.plans`) | §11 |
| GitHub and LinkedIn links (`config/site.ts`) | §12 |
| MBTI badge "ENTJ-T" (`profile.mbti`) | §1, shown by the student's decision of 2026-12-04 (D11) |

Not on the site (unknown or private): student ID, phone, address, date of birth, grades/GPA,
prep-site links, competition results, school graduation year,
Cybersecurity course, ashborn/MyGame, master's field/year, career goal, Telegram/Instagram/e-mail,
favourite films/books.

## Project screenshots (`public/images/projects/`, decision D12)

Captured 2026-12-04 with Playwright (Chromium), 1200x750, converted with sharp to WebP + JPEG
(plus 960 and 600 px variants). No EXIF/XMP. Only projects marked `public` in about_me §5 with a
link; the exam-prep websites are left out until their links are filled (`[FILL]`).

| File | Project | Source (order of the brief) | Owner | Licence / note |
|---|---|---|---|---|
| `voronix.*` | VoroniX | 3. public GitHub page: README top of github.com/Yernazar-KBTU/VoroniX (banner, badges, links) | Yernazar Altynbekov (repo, MIT) | repo is MIT; badges rendered by shields.io; GitHub page chrome cropped out. Live demo not used: URL not in about_me. The banner's sample chat uses invented names. |
| `voronixAi.*` | VoroniX.ai | 3. README of github.com/Yernazar-KBTU/VoroniX.ai (intro + build steps table) | Yernazar Altynbekov | no licence file in the repo; own text, used by its author |
| `voronixModel.*` | VoroniX AI | 3. README of github.com/Yernazar-KBTU/VoroniX-AI (intro + intents table) | Yernazar Altynbekov (MIT) | repo is MIT |
| `ritm.*` | Ritm | 2. local run of `~/Desktop/software engineering/Ritm/app` (static server, fresh browser, "Today" screen) | Yernazar Altynbekov | empty schedule: no personal data, no GitHub token (sync not configured) |
| `smartCampus.*` | Smart Campus Room Availability Checker | 2. local run of a copy of `~/Desktop/software engineering/project 2` (Vite dev server) | Yernazar Altynbekov and course team | fictional sample rooms and bookings from `src/sampleData.ts`; no backend, no keys |

Not captured: file lists and contributor panels on GitHub (they show other people's handles and
avatars), anything behind a login, the VoroniX design prototypes in `voronix-design-codex`
(a design concept, not the shipped product).
