# Design decisions and trade-offs

Each decision: context, options, choice, trade-off. Changes to the defaults of CLAUDE.md §4 are
recorded here as the brief requires.

## D1 - Astro static build instead of hand-written HTML

- Context: one-page site, must run on InfinityFree (static files + `.htaccess`, no Node), must be
  ready for three languages later.
- Options: (a) plain HTML/CSS/JS files; (b) Astro static output; (c) a SPA (React/Vite).
- Choice: **(b) Astro**, `output: 'static'`.
- Why: components keep each section in one file; all text comes from one typed dictionary per
  language, so KZ/RU are "add one file" instead of copying every HTML page three times; the output
  is still plain HTML with no client framework; Vite bundles and hashes GSAP and CSS.
- Trade-off: a build step and `node_modules` for development; the deployed files are generated,
  so edits must be made in `src/` and rebuilt. A SPA was rejected: content would depend on JS
  (bad for no-JS readability, SEO and Lighthouse).

## D2 - No login / no authenticated area

- Context: the assignment makes authentication optional and says cosmetic logins get no credit;
  private content must sit behind real access control.
- Options: (a) cosmetic login page; (b) real auth (PHP sessions + MySQL on InfinityFree);
  (c) no login, publish only public content.
- Choice: **(c)**. Nothing private is published, so there is nothing to protect.
- Trade-off: no "restricted content" feature; in exchange no password storage, no session
  security, no threat model to maintain on free hosting without a WAF. A cosmetic login (a) is
  explicitly rejected (no credit, misleading).

## D3 - Contact: links + `mailto:` form instead of a form service

**Superseded on 2026-12-04 by D13** (the student asked for a form that really sends; see D13 for the reasons).

- Context: the reference has a form that posts to Framer. InfinityFree blocks most outbound mail
  and we must not create accounts on third-party form services (brief rule 8).
- Options: (a) third-party form service (Formspree etc.); (b) PHP `mail()` on InfinityFree;
  (c) contact links + a `mailto:` form with client-side validation that opens the visitor's
  mail app.
- Choice: **(c)**. The links (GitHub, LinkedIn, later Telegram/Instagram) come from
  `src/config/site.ts`; an entry without a URL renders nothing. The form renders **only when an
  e-mail is set** in the config (it is `[FILL]` now), so there is never a form that pretends to send.
- Trade-off: no message storage, the visitor needs a mail app; but no personal data passes
  through our server, no spam bot target, no fake "Sent!" state. The e-mail address will be
  assembled in JS from parts to reduce scraping (about_me §12: "protected from simple spam bots").

## D4 - Fonts: Poppins + Montserrat (Cyrillic only)

- Context: the reference uses Poppins everywhere. Poppins has **no Cyrillic** glyphs, and the site
  must later show Kazakh (ә, ғ, қ, ң, ө, ұ, ү, һ, і) and Russian.
- Options: (a) Poppins only (Cyrillic would fall back to a random system font); (b) switch the
  whole site to a Cyrillic font (loses the reference look in English); (c) Poppins for Latin plus
  a geometric Cyrillic companion declared with `unicode-range`.
- Choice: **(c)** Poppins (latin, latin-ext) + Montserrat (cyrillic, cyrillic-ext, includes Kazakh
  letters) under the same family name. Browsers download the Montserrat files only when Cyrillic
  characters are on the page, so the English site costs nothing extra.
- Trade-off: two type designs in KZ/RU pages (Montserrat is close in shape to Poppins but wider);
  four more font files in the repo.

## D5 - Fixed dock instead of a dock that scrolls away

- Context: on the reference the dock is `position: absolute` and leaves with the page; the page
  has 5 short sections. Ours has 10 sections, and the assignment asks that visitors never get lost.
- Choice: the dock keeps the reference look and starting position (top 30, centred pill) but is
  `position: fixed`, with a slightly stronger glass background so it stays readable over content;
  the sticky profile card starts below it (top 100 instead of 40) and is sticky only when the
  viewport is at least 780 px high (otherwise it would be cut off).
- Trade-off: a visible difference from the reference while scrolling; better orientation and an
  always-available language switch (needed for KZ/RU).

## D6 - No hamburger menu on mobile

- Context: the brief's test list mentions a mobile menu; the reference has none (the same icon
  dock at every width).
- Choice: keep the dock as the mobile navigation (6 icons, 44 px touch targets, labels via
  tooltip + `aria-label`). The "mobile menu" test checks that the dock is visible, keyboard- and
  touch-usable at 320-390 px.
- Trade-off: icon-only navigation is less explicit than a text menu; mitigated by tooltips on
  focus/hover and section headings that match the labels.

## D7 - Accessible colours where the reference fails WCAG AA

- Context: measured contrast (see plan.md §7): the reference's ghost heading line is 1.48:1, white
  on the orange card 2.98:1, orange icons on the white card 2.98:1.
- Choice: ghost line `#666468` (3.16:1, large text), near-black text on orange, deeper orange
  `#B8431A` on the white card (5.45:1; the first value `#D4501F` was 4.23:1 and failed axe on the nickname pill, changed in Phase 5). The colour mood stays; the ghost line looks a little brighter.
- Trade-off: slightly less "whisper-quiet" second line than the reference, in exchange for passing
  axe and AA (a brief requirement).

## D8 - Own typographic tiles instead of images and logos

- Context: the reference shows project screenshots and vendor logos. We have no project
  screenshots yet, and third-party logos have trademark rules.
- Choice: CSS/typographic tiles (monograms like "VX", "Py", "TS") in our token colours.
- Trade-off: less photographic richness; no licensing risk, no image weight, consistent look.
  Real screenshots can replace the tiles later (one field in the content).
- Update 2026-12-04: in **Projects** the tiles are replaced by real screenshots and a hover
  preview (D12). The Skills section keeps its monogram tiles.
- Update 2026-12-05: the Skills section became "What I Use" (D18) and now shows brand marks from
  Simple Icons instead of monograms, on the student's request. The trademark note above still applies.

## D9 - Teal accent palette instead of orange

- Context: v1 (tag `design-01-sawad`) used the reference's orange `#F46C38` + lime `#C5FF41`. The
  student asked for an accent of his own so the site reads less like the reference.
- Options: (a) keep orange/lime; (b) change the whole scheme (light theme, new surfaces);
  (c) change only the accent tokens and keep the dark surfaces, type and layout.
- Choice: **(c)**. Tokens in `src/styles/tokens.css`: `--c-accent #3FC1C9` (links, active nav,
  chips on the dark background), `--c-accent-fill #1F8A91` (filled teal tile, white 24 px text),
  `--c-accent-on-light #136E74` (teal text and the MBTI badge on the white card, 5.98:1 with white),
  `--c-accent-pill #E1EEED` (nickname pill, 5.03:1), and sand `#E9DCC0` replaces lime. Leftover
  hard-coded orange values (current-subject chip, education "now" dot, VoroniX tile glow,
  `/` redirect link) were moved to the tokens in review, so one file controls the accent.
- Trade-off: white on `#1F8A91` is 4.12:1, enough only for large text, so the filled teal tile may
  carry only the 24 px title (AA large text); smaller white text there would need the darker
  `--c-accent-on-light`. The ghost heading line stays `#666468` (D7), not the reference's
  20 % grey, because that fails axe.

## D10 - Playful hero headline "Sleep? / Not found (404)"

- Context: the first headline "Student & / Builder" was a safe draft (open_items #1). The student
  chose a playful line on 2026-12-04.
- Options: (a) keep the descriptive draft; (b) the student's joke headline.
- Choice: **(b)** `hero.titleLine1 = 'Sleep?'`, `hero.titleLine2 = 'Not found (404)'` in
  `src/i18n/en.ts`. It is a joke about the developer's lifestyle, not a factual claim, so it does
  not conflict with the truth rule. The h1 still starts with the visually hidden name
  (`hero.srName`), so screen readers and search engines get "Yernazar Altynbekov, Sleep? Not found
  (404)", and the subtitle under it states the real facts.
- Trade-off: the headline says nothing about who he is; the profile card and the lead line carry
  that. "404" also appears in the custom 404 page, which is a fitting echo rather than a clash.
  KZ/RU translations will need an adapted joke rather than a literal one.

## D11 - MBTI shown as a text badge, not an icon

- Context: the reference puts a small icon badge on the photo corner. The student asked to show
  his personality type (ENTJ-T, from about_me §1) there. On 2026-12-03 he had decided "tone only,
  never shown"; this run reverses that by his instruction of 2026-12-04 (about_me line 24 still
  carries the old note: to be updated by the student).
- Options: (a) an icon (needs a meaning nobody can decode); (b) the text "ENTJ-T" in a pill.
- Choice: **(b)** a pill with `profile.mbti` on `--c-accent-on-light`, 12 px semibold white text
  (5.98:1). Screen readers get the full `profile.mbtiTitle` ("Personality type (MBTI): ENTJ-T")
  from a visually hidden span; the same text is the `title` tooltip for mouse users.
- Trade-off: text in 12 px is small, but it is a label, not content; no icon or third-party
  artwork to license (D8). Visitors who do not know MBTI see only a code.

## D12 - Projects: cursor-following screenshot preview instead of static tiles

- Context: the project rows showed typographic tiles (D8). The student wanted the list to feel
  like dennissnellenberg.com/work: big titles, and a floating preview of the project that follows
  the cursor. Measured behaviour is in `../prompts/02-projects-hover-preview.md`; no code, class
  names or images of that site are used.
- Options: (a) keep the tiles; (b) a static screenshot in every row; (c) one floating preview per
  section (square card + round "View" button) on hover-capable desktops, with static
  screenshots everywhere else.
- Choice: **(c)**. `Projects.astro` renders every row with an inline 16:10 screenshot (lazy,
  600/960/1200 w `srcset`, alt text) and one `aria-hidden` preview with a vertical strip of
  tiles. `scripts/projects-preview.ts` runs only when `(hover: hover) and (pointer: fine)` and
  the window is >= 810 px: it hides the inline thumbnails (via `html.js`, set by the inline
  bootstrap before first paint, so nothing jumps), lerps the card (k = 12) and the button (k = 7)
  after the cursor, grows/shrinks them with the measured curves, slides the strip to the hovered
  row (0.6 s). Hovered row dims to 0.33, title -11 px, meta +11 px. Keyboard focus anchors the
  preview next to the row; reduced motion anchors it and turns off follow, slide and scaling.
  Screenshots: Ritm and Smart Campus from local runs, the VoroniX family from their public GitHub
  READMEs (sources in `content-sources.md`).
- Trade-offs:
  - Weight: 5 previews of 13-52 KB WebP (about 200 KB) load only when the section is near the
    viewport, and only on desktop; phones load one 600/960 w thumbnail per row, lazily.
    Lighthouse stays 100/100/100/100 on mobile and desktop.
  - Touch devices: no hover, so no floating preview; they get the inline screenshots, which
    carry the same information. Nothing depends on hover.
  - Accessibility: the preview is decorative (`aria-hidden`), rows keep their link names and
    the thumbnails have alt text. Focused rows are **not** dimmed (the 0.33 hover dim would fail
    contrast for a keyboard user who is reading the row). The "View" button uses
    `--c-accent-on-light` (white text 5.98:1) instead of the bright accent the reference
    measurement suggests, because white on `#3FC1C9` is about 2:1.
  - Honesty: GitHub README screenshots are less striking than product shots; the VoroniX repo
    lists a live demo, but its URL is not in about_me, so it was not captured (open item).
  - Found on the way: the per-element scroll reveal used `autoAlpha` (visibility: hidden), which
    removed every link below the fold from the Tab order. It now animates opacity only.
- **Update 2026-12-04: product screenshots, frame removed.** The student found two problems: the
  VoroniX previews showed GitHub README pages, and every screenshot sat small inside a coloured
  tile, like a mockup in a box. Now every image is the product itself (VoroniX public landing,
  VoroniX.ai and VoroniX AI run locally from their repositories, Ritm and Smart Campus run
  locally; sources in `content-sources.md`), and the preview card is 16:10
  (`clamp(16em, 32vw, 30em)`) with the screenshot edge to edge (`object-fit: cover`, top centre),
  `--r-lg` radius and a soft shadow; the tile colours are gone. Phone thumbnails follow the same
  rule. Motion, keyboard anchoring and reduced motion are unchanged.
  Trade-off: a full-bleed screenshot shows less of a page than a framed one would let you
  scale down, so each capture is cropped to its hero or main screen. The VoroniX image depends on
  a background photo whose licence is not stated in the VoroniX source (open item).
- **Update 2026-12-04: scrolling under a still cursor.** Browsers do not reliably fire pointer events
  when the page scrolls under a mouse that does not move (Safari never; Chrome late), so the preview
  did not open, switch or close until the mouse moved. The script now remembers the last mouse
  position and, on `scroll` (one rAF per frame) and `scrollend` (120 ms timeout where missing),
  hit-tests it with `elementFromPoint`: row -> open/switch, between rows -> keep, outside -> close
  (unless a row has keyboard focus). It uses the same `show()`/`hide()` as the pointer listeners,
  which stay for the fastest response. The site uses native scrolling (no Lenis/ScrollSmoother).

## D13 - Contact form via Web3Forms (instead of PHP mail/SMTP or mailto only)

Date: 2026-12-04 (prompt 04). Replaces D3.

- Context: the student added a public e-mail (`y_altynbekov@kbtu.kz`, "protected from simple spam
  bots") and Instagram to about_me §12 and wants a contact form that really sends. Hosting is
  InfinityFree: static files and PHP, but PHP `mail()` is blocked on free accounts.
- Options:
  (a) **PHP + SMTP** (PHPMailer with a Gmail/KBTU app password). Works on InfinityFree only with outbound
      SMTP (often blocked/limited on free hosting), and it puts a **mailbox password on the server**: a
      secret in the repo or the upload, a target for anyone who finds a PHP bug. It also adds server
      code to a site that is otherwise static, and spam protection becomes our job.
  (b) **mailto: only** (the old D3 form). No third party and no secret, but the visitor needs a
      configured mail app; on phones and lab PCs the button often does nothing visible. The student
      wants a form that sends.
  (c) **Web3Forms** (form-to-e-mail API). Free, no server code, no account needed by the site: the
      student gets an access key by entering his e-mail at web3forms.com. The key is public by design
      ("You do not need to hide the access key"): it can only send mail to the owner's mailbox.
      Web3Forms says it does not store submissions ("process them and forward to your email").
- Choice: **(c)**, with these limits:
  - The form is rendered **only when `contactForm.accessKey` is set** in `src/config/site.ts`. Until
    then the e-mail row (with Copy) is the only way to write, so there is never a form that cannot send.
  - Progressive enhancement: without JS the form posts to `https://api.web3forms.com/submit` with
    the browser's own validation (`required`, `type=email`, `minlength`/`maxlength`). With JS it is
    sent with `fetch` as JSON, with our own messages next to the fields, `aria-invalid`, focus on the
    first invalid field, a sending state, and a success or error message in an `aria-live` region; the
    error message includes the e-mail address as a fallback.
  - The no-JS `redirect` (back to `/en/?sent=1#form-sent`, where a CSS `:target` rule shows the thank-
    you line) must be an absolute URL on the same domain (free plan), so it is written only when
    `siteUrl` is set. Until then Web3Forms shows its own success page after a no-JS post.
    (The prompt said `/en/#contact?sent=1`; in a URL the query must come before the hash, so it is
    `/en/?sent=1#form-sent`.)
  - Spam: the Web3Forms honeypot `botcheck` (visually hidden, `tabindex=-1`, `autocomplete=off`,
    `aria-hidden`). Web3Forms marks the honeypot as "less effective" and recommends a captcha, but
    reCAPTCHA/hCaptcha would add third-party scripts, cookies and CSP entries; it is left out on purpose.
    If spam arrives, the first step is a Turnstile/hCaptcha decision, written as a new D-entry.
  - CSP: only `connect-src` and `form-action` gain `https://api.web3forms.com`; `mailto:` was
    removed from `form-action` (no mailto form any more). Script hashes are still generated by
    `scripts/postbuild.mjs`. Test T17 checks both directives and that no other directive names it.
  - Privacy: "no cookies, no analytics" stays true. The contact note and the privacy page describe the
    form (what is sent, through whom with a link to the Web3Forms privacy policy, why, how long,
    deletion). These texts appear **only when the form is rendered** (`hasForm`); without a key the
    old "does not collect any data" wording stays correct.
- E-mail protection (about_me §12): the address is stored as `user` + `domain` and joined in the
  browser. The built HTML/JS never contains it whole or as `mailto:` (test T20 and
  `npm run check:content`). Without JS it shows as `y_altynbekov [at] kbtu.kz` (text, not a link);
  with JS the text shows the real address and the link gets its `mailto:` on the first interaction
  (hover, pointer down, touch, focus or click). The profile-card icon points to `#contact` until then.
- Tests: the production build has no key, so a second build with a fake key
  (`npm run build:formtest` -> `dist-formtest/`, `CONTACT_FORM_TEST_KEY`) is served on :4323 and the
  form tests (T21) run against it with `fetch` mocked; no request reaches Web3Forms.
- Trade-offs accepted: a third party (Web3Forms, US servers) sees the messages while delivering them;
  the visitor is told so before sending. If Web3Forms is down, the error message gives the address.

## D14 - Smooth scrolling and section jumps with Lenis

- Context: dock icons and hero cards are in-page anchors; the browser jumped to the section at
  once ("teleport"). The student wants the glide of dennissnellenberg.com. The brief (CLAUDE.md §4)
  allows Lenis "only if the reference clearly uses smooth scrolling"; it is added now because the
  student asked for it explicitly (prompt 06).
- Options:
  (a) CSS `scroll-behavior: smooth`: zero JS, but the browser picks duration and easing (short, not
  expo-like), it does not smooth wheel scrolling, gives no "scroll finished" moment for moving focus,
  and Chrome also animates the jump when a page is opened with `#hash`;
  (b) GSAP ScrollToPlugin: already have GSAP, good control of section jumps, but wheel scrolling
  stays native, so jumps and wheel feel different;
  (c) Lenis: smooths wheel scrolling and programmatic jumps with one easing, works on the real
  window scroll (scroll events, `position: sticky`, ScrollTrigger and the projects hit-test keep
  working), small (MIT, no dependencies).
- Choice: **(c) Lenis 1.3.27** (pinned exact; 1.3.28-1.3.30 were less than two weeks old),
  bundled by Vite (no CDN, CSP unchanged). `src/scripts/smooth-scroll.ts`: `duration 1.1`,
  expo-out easing, `smoothWheel`, touch native (`syncTouch: false`); driven by `gsap.ticker` (one
  loop, `lagSmoothing(0)`) and `lenis.on('scroll', ScrollTrigger.update)`. Started inside
  `gsap.matchMedia('(prefers-reduced-motion: no-preference)')`, destroyed when that stops matching.
  One click handler for links to `main section[id]` on the same page: `history.pushState`, then
  `lenis.scrollTo(section, { duration: 1.2 })`, then the section heading gets `tabindex="-1"` and
  `focus({ preventScroll: true })`. Reduced motion: no Lenis, `scrollIntoView` (instant), same
  history and focus. The dock dot still follows the existing ScrollTrigger observer.
  Offset: one source of truth, `html { scroll-padding-top: 96px }`. Lenis 1.3.27 already subtracts
  the root's `scroll-padding-top` for element targets, so no `offset: -96` is passed (that would
  land 192 px down, the double-offset bug fixed in exchange 08).
  No-JS fallback: `scroll-behavior: smooth` on `html:not(.js)` under no-preference only (with JS,
  `html.js` is set before first paint, so opening `/en/#projects` still lands instantly).
- Trade-offs: about 19 KB more JS (5.4 KB gzipped); wheel scrolling now has inertia, which some people dislike (it
  is off for reduced motion, and touch is untouched); scroll position is animated by JS, so a
  heavy main thread would make wheel scrolling stutter where native scrolling would not (TBT stays
  under 20 ms, Lighthouse 100). Back/Forward use the browser's own scroll restoration.

## D15 - Monochrome "Split YA" favicon

- Context: the favicon was "YA" set in Arial on the old orange (`#f46c38`) square, left over from the first
  design; it no longer matched the teal design and depended on a system font. Recorded 2026-12-05 from
  ChatGPT/Codex prompt 08 (evidence 15).
- Options: (a) keep the orange text icon; (b) white-on-black monogram; (c) four black-and-white sketches by
  ChatGPT: №1 "Split YA", №2 "Kirishima" (ChatGPT's recommendation), №3 terminal, №4 spark
  (`evidence/chatgpt-codex/0[1-4]-*.svg`).
- Choice: **№1 "Split YA"** (the student's pick): black offset Y and A drawn as polygons on a white rounded square
  (`public/favicon.svg`, 64×64 viewBox, no font).
- Trade-off: black on white is plain and does not echo the teal accent, but it reads at 16 px in light and dark
  browser tabs and has no font dependency. The "YA" initials on the profile card are a separate element and did not
  change.

## D16 - Three full languages: EN, RU, KZ

- Context: TSIS01 requires Kazakh, Russian and English versions. CLAUDE.md said "English only for now" for the
  first run; ChatGPT/Codex prompt 09 (2026-12-04) explicitly lifted that (evidence 16).
- Choice: `locales = ['en', 'ru', 'kk']` in `src/i18n/config.ts`, full dictionaries `ru.ts` and `kk.ts` with the
  same keys as `en.ts` (enforced by `tests/i18n.spec.ts`); routes `/en/`, `/ru/`, `/kk/`; language code `kk`
  (ISO 639-1, `lang="kk"`, `hreflang="kk"`) but the visible label **KZ**, which people in Kazakhstan expect;
  per-locale 404 pages (`src/pages/[lang]/404.astro`); the switcher keeps the current page and, with JS, a
  shared section anchor. English stays the default and `/` redirects to `/en/`.
- Trade-off: three dictionaries to keep in sync; the RU and KZ texts are machine-written (Codex) and still need
  the student's proofreading (open item). Long Cyrillic words broke the English-tuned layout, fixed in D19.

## D17 - VoroniX as a burgundy row, not an expandable card

- Context: the student wanted the main project to stand out, in the burgundy of his profile-photo background.
  Prompt 09 (2026-12-04) built a separate featured card with a native `<details>` disclosure ("Подробнее о
  VoroniX") holding a README summary and its own GitHub link (evidence 16-17).
- What went wrong: prompt 09 allowed switching the cursor-following preview off for the featured card, so VoroniX
  (the first and most important row) lost the screenshot preview that every other row has (D12). Prompt 10
  restored the preview on the card head and hid it over the disclosure and the link. Two minutes later the student
  decided the expansion was not worth it.
- Options: (a) expandable card with a preview zone on its head (prompt 10); (b) an ordinary project row with only
  a different background (prompt 11).
- Choice: **(b)**. VoroniX goes through the same `<li>`/`.prow`/link/preview code as the other projects, with one
  modifier class `pitem--featured` and the token `--c-featured-bg: #4a1825` (a lighter wine tone based on the
  photo background `#300201`). The row stays fully opaque on hover so the description keeps 4.61:1 contrast.
  `projects.featured` was removed from all dictionaries.
- Why the expandable version was dropped: it broke the consistency of the list (one row behaved differently from
  the rest), it needed a second preview zone, extra hit-testing and hide/show rules around the disclosure, and the
  README summary was a long, translated, unverified-by-the-student text about a team project. The student preferred
  "as before, just burgundy". The full README stays one click away on GitHub.
- Trade-off: less information about VoroniX on the page itself; much less code and no special cases in the
  preview script.

## D18 - "What I Use" replaces "Skills & Languages"

- Context: the student found the skills block boring and wanted a personal "what I use" block with his devices,
  AI subscriptions, stack and languages. ChatGPT made four mock-ups; the student chose the one with separate panels
  and logos (`evidence/chatgpt-codex/what-i-use-with-logos.png`). Prompt 13, 2026-12-05 (evidence 19).
- Choice: four panels under the existing `#skills` anchor: **My setup** (MacBook Air 15″ M2 Midnight, iPhone 15
  Pro Black Titanium, AirPods 4, Magic Mouse Black, with one illustration `public/images/what-i-use-devices.webp`,
  28 KB), **Tech stack** (Simple Icons marks with live-text names), **AI tools** (Claude Pro with its Simple Icons
  mark; ChatGPT Pro with a neutral Lucide chat icon because Simple Icons has no OpenAI mark and the OpenAI brand
  rules were not checked), **Languages** (KZ / RU / EN with levels and the IELTS note, see D20). All labels are
  dictionary text; icons that repeat a label are `aria-hidden`.
- Trade-off: brand marks are trademarks (used only to name the tool, not to suggest endorsement; recorded in
  `docs/licenses.md`); the device picture is an AI-generated illustration, not a photo of the student's own
  devices. The device and subscription facts come from the student's chat with ChatGPT, not yet from
  `about/about_me.md` (open item, CLAUDE.md rule 1).

## D19 - Headings sized by column width for long Cyrillic words

- Context: after D16 the RU/KZ pages broke words mid-word ("ОБРАЗОВАН / ИЕ"), the hero took four lines and a course
  name overflowed its card (prompt 12, evidence 18).
- Choice: heading sizes follow the width of their column (container-based sizing) instead of the viewport, with
  `:lang()` tweaks for RU/KZ; ordinary words in headings may not be split (no `overflow-wrap: anywhere` there);
  the Subjects grid picks its column count from the section width; text is never hidden with `overflow: hidden`.
  Guarded by the "localized headings and card text" tests (DOM-Range text bounds, whole-word checks, 320-1920 px,
  200% root font size).
- Trade-off: RU/KZ headings are visibly smaller than the English ones; on narrow phones `(404)` may take a third
  line.

## D20 - Language cards with CSS flag strips

- Context: on the live site the "Languages" heading shared a row with the three cards and broke as "Language" +
  "s"; the student also wanted the KZ/RU/EN badges in flag colours instead of plain teal (prompt 14, evidence 21).
- Choice: the heading sits above the cards on its own line; the grid is `auto-fit` with a 11rem minimum; each code
  is a small plain-text badge with a decorative `::after` strip drawn in CSS from six `--c-flag-*` tokens
  (KZ sky blue with a gold dot, RU white/blue/red bands, EN navy with red/white crosses). No emoji, no images, no
  external resources; the badge is `aria-hidden` and the language name next to it is real text.
- Trade-off: the strips are simplified symbols, not accurate flags (the Union Jack especially). The cards show
  languages the student speaks; they are not a language switcher.

## D21 - Private GitHub repository and InfinityFree hosting at yernazar.freedev.app

- Context: CLAUDE.md rule 7 said "do not create a GitHub remote or push; the student does that later". On
  2026-12-05 the student asked ChatGPT to create a repository and later to publish the site for free (evidence 20).
- Choice: private repository `Yernazar-KBTU/portfolio-tsis1` (`main`, first commit pushed `b788073`); hosting on
  the InfinityFree free plan at **https://yernazar.freedev.app** (the subdomain picked by ChatGPT after "make a nice
  link"; fallback was `kirishima.freedev.app`), deployed by uploading a ZIP of `dist/` to `htdocs`. GitHub Pages
  was not used: it needs a public repository on the free plan, and TSIS01 asks for InfinityFree.
- Trade-off: the deploy is manual (ZIP upload in the file manager), so the live site can lag behind `main`; the
  first push put prompts 08-13 into one large commit (34 files) instead of small Conventional Commits, and it is
  not rewritten because it is already pushed. Later commits are small again (`03f9caf`).

## D22 - Contextual KBTU theme while the visitor reads Education and Subjects

- Numbering: the prompt of 2026-12-05 asked for "D15"; D15-D21 were already taken by the ChatGPT/Codex work
  (favicon ... hosting), so this decision is D22.
- Context: the student wants the page to "enter KBTU" when the visitor reaches the Education section: the
  profile photo becomes his own photo of the KBTU main building at night (gold string lights, a Christmas tree
  with red bows, snow) and the accent colours follow that photo; leaving the section switches back.
- Options: (a) restyle the whole page (background, text, card) for the section; (b) change **only the accent
  tokens**; (c) change the photo only.
- Choice: **(b) accents only + photo.** The dark background `#151312`, white/grey text, the white card and the
  layout stay, so the page keeps one identity and every contrast pair that does not involve an accent is
  untouched. `html[data-theme-accent="kbtu"]` overrides 7 tokens in `tokens.css` (`--c-accent`,
  `--c-accent-hover`, `--c-accent-fill`, `--c-accent-on-light`, `--c-accent-pill`, `--c-sand`,
  `--c-featured-bg`); every component already reads colours from these tokens, so the dock icon + dot, the
  language chip, links, timeline line + dots, chips, subject tiles, the card badge, pill, icons and arcs,
  selection and focus ring all follow. The tokens are registered with `@property { syntax: '<color>' }` and
  `:root` has a 0.6 s transition on them, so all of them fade together (Chrome, Safari 16.4+, Firefox 128+);
  browsers without `@property` switch instantly (the declared fallback).
- Colours (taken from the photo, ratios computed with the WCAG formula, then checked by axe with the theme on):

  | Token | Teal (default) | KBTU | Use and contrast |
  |---|---|---|---|
  | `--c-accent` | `#3fc1c9` | `#e8b64a` gold string light | on bg 9.90:1; ink on it 9.90:1 |
  | `--c-accent-hover` | `#35a9b0` | `#d4a23c` | on bg 7.97:1 |
  | `--c-accent-on-light` | `#136e74` | **`#8a5f0e`** deep gold | on white 5.64:1, on the pill 4.76:1, white text on it 5.64:1. The proposed `#9a6b12` gave 4.68:1 on white but **3.96:1 on the pill** (14 px "aka Kirishima"), so it was darkened |
  | `--c-accent-fill` | `#1f8a91` | `#c8323a` bow red | white text 5.29:1 (kept as proposed) |
  | `--c-accent-pill` | `#e1eeed` | `#f6ebd3` | background only |
  | `--c-sand` | `#e9dcc0` | `#efe6d8` warm snow | ink 14.98:1 |
  | `--c-featured-bg` | `#4a1825` | **`#45141a`** deep bow red | muted text 4.88:1, white 15.35:1. A first try `#561a20` failed axe (muted text 4.27:1) |

- Trigger (`src/scripts/kbtu-theme.ts`): one ScrollTrigger from `#education` top at 45 % of the viewport (first 60 %; moved on 2026-12-05 after the
  student's review "the picture changes a bit too early", now the same line where the dock switches to Education) to
  `#subjects` bottom at 40 % (Subjects are the KBTU courses, same story); `onToggle` and `onRefresh` set or
  remove the attribute from `isActive`, which ScrollTrigger recomputes from the scroll position on every update,
  so fast scrolling, Lenis dock jumps, Back/Forward and reloads mid-page end in the right state. No extra scroll
  listener (ScrollTrigger is already driven by Lenis). It runs outside the reduced-motion branch: reduced-motion
  visitors get the same switch with no transitions (CSS); without JS nothing changes.
- Photo: a second `<picture>` stacked over the profile photo in `.profile__photo` (same frame, radius,
  `object-fit: cover`; `object-position: 50% 0%` so the lettering survives the wider phone crop). It ships with a
  1×1 data-URI placeholder and `data-src`/`data-srcset`; a one-shot ScrollTrigger fills the real source one
  screen before Education, so it never competes with the LCP image (Lighthouse: no request for it on load).
  Crossfade 0.6 s with scale 1.04 → 1; the hidden photo becomes `visibility: hidden` after the fade, so screen
  readers meet only the photo that is shown. Own alt text in EN/RU/KK; no `aria-live` (decorative change).
- Trade-offs: (1) animating inherited custom properties on `:root` restyles the page on every frame for 0.6 s
  (no layout; TBT stayed 0-55 ms, Lighthouse 100); (2) on phones the card is far above Education, so the photo swap
  is seen only if the visitor scrolls back up while still inside the section (it does switch, as asked); (3) if a
  dock jump lands before the KBTU photo has loaded (very slow network), the photo pops in when it arrives;
  (4) the colours are "borrowed" for two sections, so the site's brand colour is no longer one single teal.
