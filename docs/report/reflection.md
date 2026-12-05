# Reflection

<!-- DRAFT: check and edit -->
> **DRAFT - rewrite in your own words.** Written by Claude Code from the evidence (prompts, choices,
> corrections) so the student has a starting point. The assignment asks for the student's own reflection.

My first prompt was not a sentence but a whole workspace. Before I started Claude Code on 3 December, I wrote a
brief with hard rules, a fact sheet about myself (`about_me.md`) that was the only allowed source of facts, a
reference site and a set of skills. The first run produced a working English site in about an hour: it studied the
Sawad template, planned, built, compared itself with the reference, wrote 54 tests and reviewed its own code. That
version was usable, but it looked too much like the template, with an orange accent and a safe headline.

Most of the real changes came from me looking at the result and reacting. I asked for my own teal colours, my photo
and the headline "Sleep? / Not found (404)". I wanted the projects to feel alive, so the list got a preview that
follows the cursor; when I saw GitHub pages inside small frames, I asked for real product screenshots without a
frame. I found that the preview ignored scrolling under a still mouse and that the dock "teleported" instead of
gliding. When Claude reached its limit at night, I switched to ChatGPT as a planner and Codex as the coder: they
added Russian and Kazakh, the "What I Use" section, a new favicon, the GitHub repository and the first launch on
InfinityFree. Not everything they did was right. Codex removed the hover preview from VoroniX, the expandable
VoroniX card was not worth its complexity, and the layout broke in Cyrillic. I made the decisions to undo or simplify
those parts. The last feature, the gold KBTU theme, uses my own night photo of the university, and I moved its start
later when it switched too early.

What I verified: the site builds into 11 static pages; 163 automated tests cover navigation, the three languages,
layouts from 320 to 1920 px, links, the contact flow, accessibility with axe, WebKit and an iPhone profile, error
pages and the security headers. Lighthouse gives 100 in all four categories on the release build. A scan of the
whole git history found no tokens or passwords, but it found my student ID inside an old privacy test, which taught
me that even a test that checks for private data can leak it. I also learned to read every AI claim critically: an
animated counter that showed "0 students" for a second was a false statement about my real result.

What I did not verify yet is just as important. The Russian and Kazakh texts were written by AI and I still have to
proofread them. Only one other person can do the manual user test, and real Safari, Firefox and phones need a
manual check. The contact form waits for my Web3Forms key, and some facts in my fact sheet are still marked
`[FILL]`, so they are not on the site.

The main limitations are the free hosting (manual uploads, limits, possible interstitial pages), machine-written
translations, and that some animations are only tested in headless browsers.

My next improvement is to publish the exam-preparation websites themselves and link them from the "Helping students"
section, because the result "24 students, 0 failed" is my strongest story and visitors should be able to see the
work behind it. After that I would add a short case study of VoroniX with one real user flow.

[STUDENT: rewrite this reflection in your own words; keep it between 400 and 600 words.]
