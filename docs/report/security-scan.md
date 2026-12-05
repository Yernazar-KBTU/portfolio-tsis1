# Secret and private-data scan of the full git history

Run: 2026-12-04 21:52 UTC, HEAD `c390a81`, command `node scripts/scan-secrets.mjs`.

Result: **62 commits** (all branches and tags), **160 paths** ever tracked, **3 finding(s)**.

Checked: GitHub/OpenAI/Anthropic/AWS/Slack/Google tokens, private key blocks, password/secret assignments,
non-empty Web3Forms access keys, Kazakh phone numbers, the student ID (pattern read from about_me, not stored here),
every e-mail address except `y_altynbekov@kbtu.kz`, sensitive file names (`.env*`, `*.pem`, `*.key`, credentials),
and tracked files from `about/`, `evidence/`, `research/`, `reviews/`, `prompts/` (they must stay outside the repo).

| Rule | Where | Text |
|---|---|---|
| Student ID | be41d8f tests/content.spec.ts | ['student ID', /[redacted ID]/i], |
| Password assignment | be41d8f tests/results/html/index.html | &lt;script type="module"&gt;var e=Object.create,t=Object.defineProperty,n=Object.getOwnPropertyDescriptor,r=Object.getOwnPropertyNames,i=Object.ge |
| Student ID | b486004 scripts/check-content.mjs | ['student ID', /[redacted ID]/i], |
## Assessment (Claude Code, 2026-12-05)

| Finding | Real? | Decision |
|---|---|---|
| Student ID in `tests/content.spec.ts` (`be41d8f`) and `scripts/check-content.mjs` (`b486004`) | **yes**: the literal ID was used to prove that the build does *not* contain it. It never reached the website (T09 passes), but it is in the history of the repository. | Fixed for all new commits in `c390a81` (generic pattern `\d{2}B\d{6}`). The **old commits still contain it**. Removing it would need a history rewrite + force push, which changes every commit ID quoted in the evidence and the report, so it was **not** done unattended. The student decided on 5 December 2026 to keep the history as it is (asked in evidence 26 and again in prompt 13); the repository is public. |
| "password" in `tests/results/html/index.html` (`be41d8f`) | no: minified zip.js code inside the Playwright HTML report (`password:Kt(e,t)`) | no action |

No tokens, keys, passwords, `.env` files, private e-mail addresses or phone numbers were found. `about/`,
`evidence/`, `research/`, `reviews/` and `prompts/` were never tracked in this repository.

## Re-run for the final package (Claude Code, 5 December 2026, prompt 13)

`node scripts/scan-secrets.mjs` now also reads the student ID from the title-page data file outside the repository.
Result: 77 commits, 225 paths, 7 findings. New since the first run: the two course addresses
`kibo.kz.contact.01@gmail.com` and `z.aldamuratov@kbtu.kz` (public addresses from the assignment slides, used in the
e-mail text of the generator; not private) and an older copy of the minified "password" match above. The student ID
is still found only in `be41d8f` and `b486004`; the current tree does not contain it.
