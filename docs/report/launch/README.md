# T8 - Deployment and launch evidence

| Item | Value |
|---|---|
| Public URL | https://yernazar.freedev.app (redirects to `/en/`; `/ru/`, `/kk/`) |
| Hosting | InfinityFree free plan, free subdomain `freedev.app`, files in `htdocs/` |
| First launch | 2026-12-05 00:47 (Almaty), build of commit `b788073`, uploaded as a ZIP through the File Manager by the ChatGPT planner session with the student logged in (evidence 20) |
| Checks of the first launch | 2026-12-05 01:20 by Claude Code: `/` → `/en/`, `/ru/`, `/kk/` answer 200 with the right `lang`, `.htaccess` security headers present, favicon is the repository one (evidence 22) |
| Release | deployed build of `7243440`; tag `v1.0-submission` was moved on 5 December 2026 to the final documentation commit (`src/` and `public/` unchanged, the build is byte-identical to the archive); archive `release/portfolio-tsis1-v1.0.zip` (75 files incl. `.htaccess`, 1,366,545 bytes, SHA-256 `117ed0ae…f979e82f`) |
| Release upload | **done** by the student through the InfinityFree File Manager; files on the server are dated 2026-12-05 12:46 (Almaty, HTTP `Last-Modified`) |
| Release check | 2026-12-05 12:50 (Almaty): every file of the ZIP was downloaded from the live site and compared by SHA-256. All 39 non-image files (pages, CSS, JavaScript and the rest; `.htaccess` cannot be downloaded) are **byte-identical** to the release. The 35 images are the same pictures at the same size but were **re-encoded on the server** (see "Findings") |
| HTTPS | certificate for `freedev.app` from ZeroSSL ECC DV SSL CA 2, valid 2026-11-04 to 2027-02-02, TLS 1.3; `http://` answers 301 to `https://` |
| Server config | HSTS, CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` and cache headers present on the live pages; an unknown URL answers **404** with the custom page; `/.htaccess` is not served |
| Live test of the release | 2026-12-05 17:55 (Almaty), `npm run test:live` (Chromium desktop project, 132 tests): **123 passed, 8 skipped by design**. Image-size check: the host re-encodes uploaded JPEGs, so two images are slightly above the 150 KB budget on the live site; the files in the release are within budget. Results: `tests/results/live/results.json`. (First run at 12:59: 122 passed, 2 failed; the second failure was an intermittent timing test that passed in this run.) |
| Launch screenshots | 2026-12-05 12:58 (Almaty), `node scripts/launch-shots.mjs`: the hero in EN, RU and KZ, desktop and phone, all six HTTPS 200 (`launch.json`). Report set: 2026-12-05 19:22 (Almaty), `node scripts/live-shots.mjs`: eleven different views, all from the live site over HTTPS (`shots/shots.json`) |

## Live test results

| Result | Tests | Why |
|---|---|---|
| Passed | 123 | navigation, anchors and smooth scroll, three-language switching (with and without JavaScript), every link, responsive layouts and no horizontal scroll, mobile menu, 404, redirect, privacy page, reduced motion, JavaScript-disabled readability, axe accessibility, KBTU theme, projects preview, social links, content and ID checks |
| Skipped by design | 8 | 7 contact-form tests need the local build with a test key (the production build has no form, decision D13); 1 phone-only test is skipped in the desktop project |
| Image-size check (T18) | 1 | known hosting behaviour: the host re-encodes uploaded JPEGs, so `voronix.jpg` (170,671 bytes) and `voronixModel.jpg` (156,805 bytes) are slightly above the 150 KB budget on the live site; in the release they are 84,613 and 76,724 bytes. The test is unchanged and still reports it; see "Findings" |

The timing test T22 ("reduced motion: instant switch") failed once in the first live run (12:59) and passed in
5 of 5 isolated reruns and in the 17:55 run.

## Findings of the launch check

1. **The host's bot check.** InfinityFree answers the first request of every new client with a small JavaScript page
   (`aes.js` sets a `__test` cookie, then reloads with `?i=1`). Browsers pass it invisibly. Plain `curl` gets an
   empty reply, and fresh Playwright contexts got the check page instead of the site: the first live run had
   17 failures, all caused by this. Fix in the test harness only: `tests/live-setup.ts` passes the check once
   with the same browser profile and shares the cookie with all tests (`storageState`). The site itself is
   unchanged. Consequence for visitors: **the live site needs JavaScript on the very first visit**. The site works
   without JavaScript, but the host's check does not. This is outside our control on the free plan.
2. **Images re-encoded on the server.** The live JPEG files carry the comment `CREATOR: gd-jpeg v1.0 (using IJG
   JPEG v62), quality = 90`, and the WebP files changed too. Pixels and dimensions are the same (checked by eye
   on `kbtu-card.jpg`). The JPEGs grew (for example `voronix.jpg` from 85 KB to 171 KB). Browsers load the WebP
   versions first (`<picture>`), so visitors mostly get the WebP files. Those grew less (for example
   `voronix.webp` from 76 KB to 90 KB). The cause is not known: either the File Manager's ZIP extraction or the
   host's image handling. Rechecked on 2026-12-05 at 17:55 (Almaty) through a browser session: all 17 JPEG files
   on the server carry the `gd-jpeg` comment and have the same pixel dimensions as in the release, and most are about
   twice as large; only `voronix.jpg` and `voronixModel.jpg` cross 150 KB. An optional step is to upload `images/`
   again with FTP (`scripts/deploy-ftp.sh`) and run the check again.
3. **Inline `<style>` blocked on the live site.** Two tests injected a `<style>` tag to simulate a 200 % root font
   size. The live CSP (`style-src 'self'`) correctly blocked it. The tests now set the font size through the
   CSSOM. They pass locally and live. This confirms that the CSP is active on the server.

## Screenshots of the live site

Taken on 2026-12-05 at 19:22 (Almaty, 14:22 UTC) with `node scripts/live-shots.mjs` from https://yernazar.freedev.app (all eleven from the live
site, none from the local preview). Each browser context first opens `/en/` once to pass the host's cookie check
(finding 1), then loads the shot's page and scrolls in small steps like a reader, so the scroll animations run.
Desktop: Chromium 1440 × 900. Phone: WebKit with the iPhone 13 profile. Headless browsers have no address bar, so the
frame (padlock and URL) is drawn by the script around the real screenshot; the padlock is drawn only when that page
answered over HTTPS with a certificate the browser accepted. Every shot also passes a check before it is saved (for
example: the preview card is open with its image loaded; `data-theme-accent="kbtu"` is set and the KBTU photo is
visible; the section text contains Kazakh letters). URL, HTTP status, TLS and check result: `shots/shots.json`;
unframed originals: `shots/raw/`.

The first launch set (`live-{en,ru,kk}-{desktop,phone}.png`, the hero in three languages, taken 12:58 with
`scripts/launch-shots.mjs`, details in `launch.json`) stays in this folder because evidence 27 and the submission
checklist refer to it; it is no longer shown in the report.

| # | View | Language | Device | Page |
|---|---|---|---|---|
| 1 | Hero with the profile card, first screen | English | desktop 1440 | [shots/01-desktop-en-hero.png](shots/01-desktop-en-hero.png) |
| 2 | Projects, cursor-following preview over a hovered row | English | desktop 1440 | [shots/02-desktop-en-projects-preview.png](shots/02-desktop-en-projects-preview.png) |
| 3 | Education with the KBTU theme (KBTU photo, gold accent) | English | desktop 1440 | [shots/03-desktop-en-education-kbtu.png](shots/03-desktop-en-education-kbtu.png) |
| 4 | What I Use (skills and tools) | English | desktop 1440 | [shots/04-desktop-en-skills.png](shots/04-desktop-en-skills.png) |
| 5 | Contact ("Let's connect") | English | desktop 1440 | [shots/05-desktop-en-contact.png](shots/05-desktop-en-contact.png) |
| 6 | About | Russian | desktop 1440 | [shots/06-desktop-ru-about.png](shots/06-desktop-ru-about.png) |
| 7 | Subjects (Kazakh letters) | Kazakh | desktop 1440 | [shots/07-desktop-kk-subjects.png](shots/07-desktop-kk-subjects.png) |
| 8 | Custom 404 page for an unknown URL (HTTP 404) | English | desktop 1440 | [shots/08-desktop-en-404.png](shots/08-desktop-en-404.png) |
| 9 | Hero with the dock | English | iPhone 13 | [shots/09-phone-en-hero.png](shots/09-phone-en-hero.png) |
| 10 | Projects with inline thumbnails | Kazakh | iPhone 13 | [shots/10-phone-kk-projects.png](shots/10-phone-kk-projects.png) |
| 11 | Privacy page | English | iPhone 13 | [shots/11-phone-en-privacy.png](shots/11-phone-en-privacy.png) |

## Hosting limitations (InfinityFree free plan)

- No SSH, no Node.js or build on the server: only static files + PHP; every update is a manual upload of `dist/`.
- Daily limits on hits and CPU, a limit on the number of files (inodes), files above a few MB are not allowed;
  the site is small (1.8 MB, 75 files), so it is far below them.
- A JavaScript cookie check on the first visit (finding 1). Automated clients without a browser (curl, link checkers,
  some crawlers) get an empty reply or the check page.
- Uploaded images may be re-encoded (finding 2).
- Free subdomains may show an InfinityFree interstitial or "suspended" page if limits are exceeded.
- The free SSL certificate must be installed before `.htaccess` forces HTTPS + HSTS; issuing it can take time.
- No server-side mail (`mail()` blocked), hence the optional Web3Forms form (D13).
- The live site can lag behind `main` because deployment is manual.
