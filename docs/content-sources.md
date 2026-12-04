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
| What I Use: Python, C++, JS, TS, HTML/CSS, React, WordPress, Webflow, Git/GitHub, own AI agents from an LLM API, deep learning basics, AI coding agents, video editing with Alight Motion/CapCut (`skills.tech`, `skills.aiSkills`, `skills.videoEditing`) | §6 |
| MacBook Air 15″ · M2 · Midnight, iPhone 15 Pro · Black Titanium, AirPods 4, Magic Mouse · Black, Claude Pro and ChatGPT Pro (`skills.devices`, `skills.aiTools`) | Owner's confirmation in the What I Use brief |
| Languages: Kazakh native, Russian native, English B2, preparing for IELTS (no score) (`skills.languages`, `skills.ielts`) | §7 |
| Gym: 25 pull-ups, 6 bar muscle-ups, +12 kg x 12, 100 push-ups (`beyond.gym`) | §8 |
| Startups, self-learning with YouTube, judo and dance a few months in school, films/series, drawing, books (`beyond`) | §8 |
| Activities: exam-prep websites & sessions (author, tutor), own startups (founder/developer) (`milestones.activities`) | §10 |
| Activity: website for my own English-language school, WordPress and Webflow, 1st–2nd year at KBTU (`milestones.activities[2]`); no school name, link or calendar years (`[FILL]`) | §6, §10 (updated 2026-12-04) |
| Plans: IELTS now, master's in the USA next (`milestones.plans`) | §11 |
| GitHub, LinkedIn, Instagram `@e.haitani`, e-mail `y_altynbekov@kbtu.kz` (shown protected) (`config/site.ts`) | §12 (updated 2026-12-04) |
| MBTI badge "ENTJ-T" (`profile.mbti`) | §1, shown by the student's decision of 2026-12-04 (D11) |

Not on the site (unknown or private): student ID, phone, address, date of birth, grades/GPA,
prep-site links, competition results, school graduation year,
Cybersecurity course, ashborn/MyGame, master's field/year, career goal, Telegram, name and link of the English school,
favourite films/books.

## KBTU photo (`public/images/kbtu-card.{webp,jpg}`, decision D22)

| File | Content | Owner / note |
|---|---|---|
| `kbtu-card.webp`, `kbtu-card.jpg` (480×568, from `about/photos/moments/kbtu-card.*`, cropped by the student to the card ratio) | KBTU main building at night with gold string lights on the columns, a large Christmas tree with red bows, snow; the text "KBTU university" over the sky | **The student's own photo.** The "KBTU university" lettering is the student's own story overlay; the university name is used only to identify the place (no logo, no claim of endorsement). Privacy: the people in the scene are small, distant and not identifiable, so the photo is acceptable under CLAUDE.md rule 3. Checked 2026-12-05: no EXIF/GPS/XMP in either file. Alt text: `profile.kbtuPhotoAlt` (EN/RU/KK). |

## Project screenshots (`public/images/projects/`, decision D12)

Re-captured 2026-12-04 (prompt 03): **product interfaces only, no GitHub pages**. Playwright
(Chromium), viewport 1600x1000, no login anywhere, no cookie banners present; converted with sharp
to WebP + JPEG at 1200/960/600 px (16:10), no EXIF/XMP, every file < 150 KB. Each capture was
checked by eye and by a text scan of the page (no e-mails, phone numbers, tokens, student IDs).
Only projects marked `public` in about_me §5 with a link; the exam-prep websites stay out
(`[FILL]`).

| File | Project | Source used (order of the brief) | What it shows | Owner / licence / note |
|---|---|---|---|---|
| `voronix.*` | VoroniX | 1. live: public landing page `https://voronix-oleh.onrender.com/` (full viewport, scroll 0) | hero "Your business, in flow." and the top of the built-in live-preview panel | VoroniX project (MIT). Names in the panel (Emma Walsh, Liam T., James...) are the product's own public sample data. The aerial background photo has no credit in the VoroniX source: licence to be confirmed by the student (open item). |
| `voronixAi.*` | VoroniX.ai | 2. local run: shallow clone of github.com/Yernazar-KBTU/VoroniX.ai (no local copy existed), `npm start` with no API key, landing page `/` | hero "Every client message, answered in seconds" | Yernazar Altynbekov (no licence file). The chat page was not used: without a key it shows a "no API key" warning. Nothing was sent to any AI service. |
| `voronixModel.*` | VoroniX AI | 2. local run: shallow clone of github.com/Yernazar-KBTU/VoroniX-AI, `tsx src/server.ts` (key-free demo endpoints), home page; crop of the content column (1000x625 CSS px at device scale 1.2) | hero with the trained model's 900 strongest word-to-intent links, and the "Try it" box with the README's sample phrase | Yernazar Altynbekov (MIT). The picture and the classification are produced by the model code itself. |
| `ritm.*` | Ritm | 2. local run of `~/Desktop/software engineering/Ritm/app` (static server, fresh browser) | "Today" screen, empty schedule | Yernazar Altynbekov. No personal data, no GitHub token (sync not configured). |
| `smartCampus.*` | Smart Campus Room Availability Checker | 2. local run of a copy of `~/Desktop/software engineering/project 2` (Vite); crop of the centred form (960x600 CSS px at device scale 1.25) | room, start and end time form | Yernazar Altynbekov and course team. Fictional sample rooms and bookings (`src/sampleData.ts`), no backend, no keys. |

Not used: the README "Live demo" `https://Yernazar-KBTU.github.io/VoroniX/` (it opens on a sign-in
form; the brief forbids logging in), the CRM screens behind it, the local `~/Desktop/VoroniX-main`
(needs PostgreSQL), GitHub pages of any kind. An extra capture of the VoroniX live-preview panel
is kept for the student in `../research/projects-alt/` (not shipped).
