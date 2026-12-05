# Manual user test (T6, AC-22) with one other person

The test followed this form: the tester had not seen the site before, the student read each task aloud and did not
help, then the student did tasks 9-10 himself on a laptop.

- Tester (first name only, used with her OK): Gulsezim (a friend)
- Date and time: 5 December 2026; time not recorded
- Device / browser: her laptop; browser not recorded. The form asked for the tester's phone; the test was done on a
  laptop instead.
- Site URL and commit: https://yernazar.freedev.app, the deployed release built from commit 7243440 (the site files are the same at tag `v1.0-submission`, see `04_Demo.txt`)

| # | Task read to the tester | Expected | Done without help? | Time | What they said / what went wrong |
|---|---|---|---|---|---|
| 1 | "Open yernazar.freedev.app. Who is this person and where does he study?" | finds name and KBTU in the first screen | yes (reported: everything works) | not recorded | "Everything works." |
| 2 | "Switch the site to Russian, then to Kazakh." | uses EN/RU/KZ in the top bar | yes (reported: everything works) | not recorded | |
| 3 | "In Kazakh: find the list of subjects he completed." | reaches Subjects through the dock or by scrolling | yes (reported: everything works) | not recorded | |
| 4 | "Find his main project and open its page." | VoroniX row opens GitHub in a new tab | yes (reported: everything works) | not recorded | |
| 5 | "How many students did he prepare for Statistics, and how many failed?" | 24 / 0 | yes (reported: everything works) | not recorded | |
| 6 | "Copy his e-mail address." | Copy button, then "Copied" | yes (reported: everything works) | not recorded | |
| 7 | "Find what the site does with your data." | footer link to the Privacy page | yes (reported: everything works) | not recorded | |
| 8 | "Type a wrong address like /abc at the end of the URL." | custom 404 page with a way home | yes (reported: everything works) | not recorded | |
| 9 | (student, laptop) Use only the keyboard: Tab to the skip link, then through the dock, press Enter on a section | focus visible, page moves to the section | yes (done by the student) | not recorded | |
| 10 | (student, laptop) Open the site in Safari or Firefox, check the padlock (HTTPS) and Kazakh letters (ә, қ, ң, ө, ұ, ү, і) | padlock, letters correct | yes (done by the student) | not recorded | |

Questions after the test:

1. What was confusing or slow? No problems reported.
2. Was any text wrong or strange in Russian or Kazakh? No problems reported.
3. One thing they liked, one thing to improve: The tester reported that everything worked and gave no further comments.

## Defects found and corrections

| # | Defect | Severity | Correction or decision | Re-tested? |
|---|---|---|---|---|
| 1 | None reported | - | - | - |

Signature of the tester: -
