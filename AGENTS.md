# AGENTS.md - instructions for coding agents working on this site

## Scope

Static personal portfolio for Yernazar Altynbekov (KBTU TSIS #01). Astro 7, plain CSS, GSAP.
Deployed as static files to InfinityFree. No server code, no database, no login (decisions D2).

## Hard rules

1. **Facts only from `../about/about_me.md`.** Never invent numbers, roles, awards, dates or
   testimonials. `[FILL]` items stay off the site.
2. **Privacy.** Never publish the student ID, phone, address, date of birth, grades or documents.
3. **All visible text in `src/i18n/<locale>.ts`.** Components never hard-code text. URLs and
   language-independent data live in `src/config/site.ts`.
4. **No dead links or icons.** A social entry with an empty URL is not rendered. The contact form is
   rendered only when `contactForm.accessKey` is set (D13); never ship a form that cannot send.
   The e-mail address never appears whole in the build (user + domain, joined in the browser).
5. **Originality.** The layout is inspired by a Framer template; never copy its code, images, icons
   or text. Downloaded reference material stays in `../research/` and is never imported.
6. **Motion** only animates `transform`/`opacity`; everything is visible without JS and with
   `prefers-reduced-motion: reduce`.
7. Commits: Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `refactor:`),
   small and meaningful; no AI attribution lines.

## Commands

```
npm install
npm run dev            # http://localhost:4321/en/
npm run build          # dist/ (+ CSP hashes in dist/.htaccess)
npm run preview
npm test               # Playwright + axe; BASE_URL overrides the target, FORM_BASE_URL the form build
npm run build:formtest # dist-formtest/ with a fake Web3Forms key, for the form tests only
npm run check:content  # placeholder / private-data scan of dist/
npm run test:live      # with BASE_URL=https://yernazar.freedev.app; results go to tests/results/live/
node scripts/test-local.mjs        # suite against previews on :4322/:4323 (when astro dev holds :4321)
node scripts/test-local.mjs --live # same as test:live without the env variable
node scripts/live-shots.mjs        # 11 framed HTTPS screenshots of the live site -> docs/report/launch/shots/ (report set)
node scripts/launch-shots.mjs      # first launch set (hero EN/RU/KZ) -> docs/report/launch/
node scripts/render-diagrams.mjs   # draw docs/report/uml/*.svg + wireframes (+ out/*.png), fails on overlaps or crossings
node scripts/readme-assets.mjs     # README screenshots + banner (preview on :4322)
node scripts/scan-secrets.mjs      # full git-history scan before publishing
node scripts/build-submission.mjs  # TSIS #01 PDFs and text files into ../submission/
bash scripts/deploy-ftp.sh         # FTP upload of dist/ (reads .env.deploy, asks for the password)
```

## Documentation map

- `docs/decisions.md` D1-D22 (every change of a default needs a new D-entry).
- `docs/report/`: requirements (FR/NFR/US/AC IDs), content-privacy, design (+ `uml/*.svg` figures and `uml/*.mmd` Mermaid models), traceability
  (every AC → test → result), manual-test-form, security-scan. A new feature needs an FR, an AC and a test,
  and a row in `traceability.md`.
- `docs/licenses.md`: add every new library, font, icon set or image source.

## Conventions

- One component per section in `src/components/`; shared row/section styles in `src/styles/global.css`.
- Design tokens in `src/styles/tokens.css`; no raw colours in components except token-derived rgba.
- Breakpoints: phone < 810, tablet 810-1079, desktop small 1080-1439, desktop >= 1440.
- New section: add the text block to every locale file, a component, a `<section id>` with
  `data-reveal`, and (optionally) a dock entry in `Dock.astro` + `motion.ts` (`sectionToDock`).

## Acceptance criteria (definition of done)

- `npm run build` succeeds; `npm test` passes (all specs, axe: no serious/critical issues).
- No horizontal scroll at 320-1440 px; layout checked at 360, 390, 768, 1024, 1280, 1440.
- Exactly one `h1` per page, landmarks, skip link, visible focus, keyboard-usable dock.
- Content readable with JS disabled and with reduced motion.
- `npm run check:content` reports no `[FILL]`, lorem, TODO, student ID, phone numbers or plain e-mail address.
- CSP: external origins only where needed (`api.web3forms.com` in `connect-src` and `form-action`).
- Every locale file has exactly the keys of `en.ts`.
- Lighthouse >= 90 in all categories (local preview; release v1.0: 100 in all four).
- WebKit compatibility tests (`@compat`, T23) pass in the `webkit` and `iphone` projects.
- `node scripts/scan-secrets.mjs` reports nothing new: no secrets, no private e-mail, no literal student ID
  (use the generic pattern), `.env.deploy` stays ignored.
