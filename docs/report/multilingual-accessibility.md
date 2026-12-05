# T5 - Multilingual and accessible experience

## Three languages

| Requirement (slides 26-27) | How it is met | Evidence |
|---|---|---|
| Complete KZ, RU, EN versions of all essential content, navigation labels, buttons, validation messages and metadata | one dictionary per language with exactly the same keys; meta title/description, alt texts, aria labels, form messages and the 404/privacy texts are dictionary keys | T08 key parity + non-empty values; `content-privacy.md` §1 |
| Switch languages from every main page without getting lost | EN/RU/KZ in the fixed dock on home, privacy and 404; the link keeps the page (and the section on the home page) | AC-03: i18n tests, T23 in WebKit |
| Consistent structure and terminology | one shared template renders every language; same section IDs (`/kk/#projects`) | sitemap, T03 |
| Page language declared, UTF-8 | `<html lang="en|ru|kk">`, `<meta charset="utf-8">`, `hreflang` alternates and canonical (absolute) | AC-05 tests |
| Kazakh and Cyrillic characters on the deployed site | Montserrat Cyrillic + Cyrillic-ext covers ә ғ қ ң ө ұ ү һ і; checked in Chromium and WebKit locally | T23 (local); on the live site: launch screenshots RU and KZ (desktop + phone) and `test:live` i18n tests pass (2026-12-05) |
| Translations reviewed by the student | RU and KZ were written by Codex and Claude, then proofread by the student | done by the student; date not recorded; no specific corrections listed |

Label choice: the language code is `kk` (ISO 639-1) in URLs and `lang`, but the visible label is **KZ**, as people
in Kazakhstan expect (D16). Language names are written in their own language (Қазақша, Русский, English).

Layout for long Cyrillic words (D19): headings are sized by the width of their column, words in headings are never
split, RU/KZ get slightly smaller headings; 27 tests check EN/RU/KZ at 9 widths, two more at 200 % text size.

## Accessibility

| Area | Implementation | Evidence |
|---|---|---|
| Structure | landmarks, one `h1` per page (name + headline), headings in order, lists | T01 |
| Keyboard | skip link first, visible focus ring in the accent colour, dock reachable and usable, focus moves to the section heading after a jump, project preview anchors to the focused row | T01, T07, T18, T19 |
| Screen readers | `aria-label` on icon links, `aria-current` on the current language, decorative images and the floating preview `aria-hidden`, `aria-live` for "Copied" and form results | T20, T21 |
| Contrast | AA everywhere, including the KBTU gold theme (values computed and checked with axe) | T12, T22, D7, D22 |
| Motion | `prefers-reduced-motion`: no reveals, no Lenis, instant jumps, no theme fade | T11, T19, T22 |
| No JavaScript | every section visible, links work, e-mail readable as "[at]" | T11/T13, T20 |
| Text resize | 200 % root font size on a small screen reflows without loss | responsive tests |
| Automated audits | axe: 0 serious/critical on all pages and states; Lighthouse Accessibility 100 | T12, Lighthouse release reports |

Not verified: a real screen reader (VoiceOver/NVDA) session and real phones; they are part of the manual test.
