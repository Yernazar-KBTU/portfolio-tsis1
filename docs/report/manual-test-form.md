# Manual user test (T6, AC-22) - 10 minutes with one other person

Do this with someone who has **not** seen the site (classmate, friend, family). Use **their** phone.
Do not help them; only read the task aloud and write what happens. Then do tasks 9-10 yourself on a laptop.

- Tester (first name or initials only, with their OK): [STUDENT: …]
- Date and time: [STUDENT: …]
- Device / browser (e.g. iPhone 13, Safari): [STUDENT: …]
- Site URL and commit: https://yernazar.freedev.app · [STUDENT: commit shown in 04_Demo.txt]

| # | Task read to the tester | Expected | Done without help? (yes / no) | Time | What they said / what went wrong |
|---|---|---|---|---|---|
| 1 | "Open yernazar.freedev.app. Who is this person and where does he study?" | finds name and KBTU in the first screen | [ ] | | |
| 2 | "Switch the site to Russian, then to Kazakh." | uses EN/RU/KZ in the top bar | [ ] | | |
| 3 | "In Kazakh: find the list of subjects he completed." | reaches Subjects through the dock or by scrolling | [ ] | | |
| 4 | "Find his main project and open its page." | VoroniX row → GitHub opens in a new tab | [ ] | | |
| 5 | "How many students did he prepare for Statistics, and how many failed?" | 24 / 0 | [ ] | | |
| 6 | "Copy his e-mail address." | Copy button → "Copied" | [ ] | | |
| 7 | "Find what the site does with your data." | footer → Privacy page | [ ] | | |
| 8 | "Type a wrong address like /abc at the end of the URL." | custom 404 page with a way home | [ ] | | |
| 9 | (you, laptop) Use only the keyboard: Tab to the skip link, then through the dock, press Enter on a section | focus visible, page moves to the section | [ ] | | |
| 10 | (you, laptop) Open the site in Safari or Firefox, check the padlock (HTTPS) and Kazakh letters (ә, қ, ң, ө, ұ, ү, і) | padlock, letters correct | [ ] | | |

Questions after the test (write the answers in their words):

1. What was confusing or slow? [STUDENT: …]
2. Was any text wrong or strange in Russian or Kazakh? [STUDENT: …]
3. One thing they liked, one thing to improve: [STUDENT: …]

## Defects found and corrections

| # | Defect | Severity (low / medium / high) | Correction (commit) or decision | Re-tested? |
|---|---|---|---|---|
| 1 | [STUDENT: …] | | | |

Signature of the tester (optional, initials): [STUDENT: …]

After filling it in: copy this file's answers into `docs/report/manual-test-form.md`, run
`npm run submission` again and the report picks them up.
