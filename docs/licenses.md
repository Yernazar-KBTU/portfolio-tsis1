# Licences of everything reused

| Item | Use | Licence | Source |
|---|---|---|---|
| Astro 7.4.14 | static site generator (build only) | MIT | https://astro.build |
| GSAP 3.15.1 (+ ScrollTrigger) | animation, shipped in the JS bundle | GSAP "no charge" standard licence (free for all uses since 2025, incl. plugins) | https://gsap.com/licensing/ |
| Lenis 1.3.27 (+ its `lenis.css`) | smooth scrolling, shipped in the JS/CSS bundle (D14) | MIT | https://github.com/darkroomengineering/lenis |
| Poppins (via @fontsource/poppins 5.3.0) | Latin text, self-hosted woff2 | SIL Open Font License 1.1 | Indian Type Foundry / Google Fonts |
| Montserrat (via @fontsource/montserrat 5.3.0) | Cyrillic text for future KZ/RU pages, self-hosted woff2 | SIL Open Font License 1.1 | Julieta Ulanovsky / Google Fonts |
| Lucide icons (lucide-static 1.87.0) | UI icons (house, graduation-cap, folder-git-2, book-open, code-xml, send, network, arrow-right, arrow-up-right, dumbbell, copy), path data inlined at build time | ISC | https://lucide.dev |
| Simple Icons 16.39.0 | GitHub and Telegram marks (path data inlined) | CC0 1.0 (brand marks remain trademarks of their owners; used only to link to the profiles) | https://simpleicons.org |
| LinkedIn "in", Instagram and e-mail glyphs | drawn for this site in `Icon.astro` (2 px strokes: rounded square + letters; rounded square + lens + dot; envelope) | own work (Instagram is a trademark of Meta; the glyph is used only to link to the profile) | - |
| Web3Forms (service, not code) | delivers contact-form messages to the student's mailbox, only when an access key is set (D13) | free plan, their terms and privacy policy | https://web3forms.com |
| @playwright/test 1.65.2 | tests (dev only) | Apache-2.0 | https://playwright.dev |
| @axe-core/playwright 4.14.1 | accessibility tests (dev only) | MPL-2.0 | https://github.com/dequelabs/axe-core-npm |
| Lighthouse 13.7.0 | audit, run once with `npx` (not a dependency) | Apache-2.0 | https://github.com/GoogleChrome/lighthouse |

## Agent skills used while building (not shipped)

From `../.claude/skills/` (sources and commits in `../.claude/skills/SOURCE.txt`):

| Skill | Licence |
|---|---|
| frontend-design, webapp-testing (anthropics/skills) | Apache-2.0 |
| gsap-core, gsap-scrolltrigger, gsap-timeline, gsap-performance and other gsap-* (greensock/gsap-skills) | MIT |
| scroll-motion | own (written for this project) |

## Design reference

Layout, rhythm, colour mood and motion are inspired by the Framer template "Sawad"
(https://sawad.framer.website). No code, image, icon, illustration or text of the template is
used; the study notes are in `../research/SAWAD_NOTES.md`.

## Own work

Project screenshots in `public/images/projects/` are captures of the student's own products
(sources and licences in `content-sources.md`, "Project screenshots"). The VoroniX landing
screenshot contains that site's aerial background photo; its licence is not stated in the
VoroniX source and must be confirmed by the student (`../open_items.md` §7).

All texts (from the student's facts), the "YA" photo slot, card line art, typographic tiles,
favicon, CSS and TypeScript in `src/` were written for this site.
