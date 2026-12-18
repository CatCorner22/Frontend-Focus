# Drift and truth audit, 2026-12-18

**Reviewer:** the drift and truth auditor (hard rule 12), a helper agent. It read the code, the tests, and the records, and ran checks on this machine. It did not read the builder's summaries as evidence.

**Commits reviewed:** `4caadf3..5d482af` (24 commits; `5d482af` is the head of `main`). Earlier drift reports (latest `2026-11-17-i-drift-and-truth.md`) were read for context. Findings already logged in `redteam/FINDINGS.md` are not reported again.

**Machine:** Chromium 158.0.8127.88 (`/opt/pw-browsers/chromium`), Node 22.23.5. Firefox and WebKit are not on this machine, so no Firefox or WebKit claim could be checked again.

## Verdict

No blocker. The code does what most of its records say: `npm run check` passes with the stated count, the stored trial records still match today's files, and the receipts of trials 004 and 005 come out byte for byte the same when measured again. The drift is in the records and in the process around them. The repository has no CI, and no record says so. Two decision numbers (D83 and D95) mean different things in different records. D85 describes stored pictures that were never committed. The security attacker and the drift auditor never reviewed D84 to D97 before that work was merged. Six findings are major; the rest are minor or notes.

## Findings

### DT3-01 (major): The repository has no CI, and the records still describe one

- **Where:** `PROGRESS.md:72` ("Checks in CI: type check, lint, boundary rule, ... the browser tests ..."); `CLAUDE.md` hard rule 3 ("Never mark a milestone complete on a red CI run"); `.github/` holds only `dependabot.yml`.
- **Claim:** the checks run in CI, and a red CI run stops a milestone.
- **What I found:** no workflow file exists, at `4caadf3` or at `HEAD`. The first commit says why: it is a copy "without the workflow file GitHub reserves". No record since then says that this repository has no CI. Pull requests 12 to 18 were merged into `main` with no automatic check. Twice this let `main` go red with nothing to flag it: (1) Dependabot's TypeScript 7.0.2 (`a570d39`, 2026-12-16) stood on `main` until `f9ea9c9` (2026-12-17) put 6.0.3 back; (2) after pull request 13, 39 visual tests failed on `main` until pull request 18 (the PROGRESS entry of 2026-12-17 for pull request 18 says so).
- **Evidence:**
  - `git ls-tree -r --name-only 4caadf3 | grep '^.github'` → `.github/dependabot.yml` only; the same at `HEAD`.
  - `git log --reverse --format='%h %s' | head -1` → `4caadf3 Copy of CatCorner22/Frontend ... without the workflow file GitHub reserves ...`
  - `git show a570d39:package.json | grep '"typescript"'` → `"typescript": "7.0.2"`.

### DT3-02 (major): D83 and D95 each mean two different decisions

- **Where:** `PROGRESS.md:154` and `:162` (F043, F042: "decision D95"); `DECISIONS.md:138` (D83 = the taste reading) and `:139` (D95 = the free tool with donations); the message of commit `e848d09` ("D83: the tool is given away free and accepts donations").
- **Claim:** each decision has one number.
- **What I found:** the two branches each gave a number to their own decision, and the numbers were swapped when they merged. The taste branch called its decision D95; the north-star branch called the donation decision D83. `DECISIONS.md` now has D83 = taste and D95 = donations, but the PROGRESS entries for F042 and F043 still cite D95 for the taste reading. A reader who follows them lands on the donation decision. Two smaller cases of the same kind: commit `e6c5aaa` calls the explorer "D84", but its decision is D94; D97's text says "D84 to D95 are taken" although D96 was already taken (the PROGRESS entry for pull request 18 explains the real reason).
- **Evidence:** `grep -rn "D95" PROGRESS.md DECISIONS.md CLAUDE.md` shows PROGRESS lines 154 and 162 (taste) against DECISIONS line 139 and CLAUDE.md lines 7 and 12 (donations). `git log -1 --format=%B e848d09 | grep D83` → `- D83: the tool is given away free and accepts donations.`

### DT3-03 (major): D85's account of the stored pictures does not match what was committed

- **Where:** `DECISIONS.md:141` (D85 point 3); the message of commit `e848d09` ("missing visual baselines redrawn from the untouched commit"); `DECISIONS.md:148` (D92: "two full runs of the 117 stored pictures stayed below 5"); `PROGRESS.md` build-log entries of 2026-12-11 (first, fifth, sixth).
- **Claim:** D85 says the stored pictures "cannot be restored: no copy was found". It says they were drawn again from `4caadf3` and that they are new references, not the owner's originals. D91 and D92 say the 39 contact pictures were redrawn, and D92 sets the square limit from two runs of "the 117 stored pictures".
- **What I found:** pull request 13 (`e848d09`) commits no picture at all. The pictures on `main` come from `ef4abd5`, which copied the owner's originals from `CatCorner22/Frontend` (commit 0d73137). So D85's "no copy was found" is wrong, and so is its statement that the stored pictures are the builder's redraws. The redraws of D85 and D91 stayed in a working copy and never reached the repository. D92's limit was therefore set against pictures that are not stored, and the "575 of 575" of the sixth entry held only in that working copy. On `main` the contact pictures did not match the new hint until pull request 18 drew them again. D85 was never corrected. Today the mix of 78 originals and 39 pictures from pull request 18 passes (see "What held up"). The limit happens to hold, but not for the reason D92 gives.
- **Evidence:**
  - `git log --format='%h %s' 4caadf3..HEAD -- apps/studio/e2e/baselines` → only `5d482af` (39 files) and `ef4abd5` (117 files).
  - `git show --stat e848d09 | grep -c baselines` → 0 picture files.

### DT3-04 (minor): "Checksums match" is true for one of the three brand pictures

- **Where:** `DECISIONS.md:141` (D85: the brand pictures "match the checksums in `apps/studio/src/brand/README.md`"); the message of `e848d09` ("brand pictures restored (checksums match)"); `PROGRESS.md` first entry of 2026-12-11.
- **What I found:** the README records the sums of the masters. Only `cat-icon.png` matches its sum. The two poses are palette copies made again by the README's recipe; they match its byte sizes, not its sums. The separate PROGRESS entry for "Restore Reverie" says this correctly, so the records contradict each other.
- **Evidence:** `sha256sum apps/studio/src/brand/*.png` → `cat-library` `4723699d…` (README: `8d5df932…`), `cat-handoff` `e22d8f3e…` (README: `db41773d…`), `cat-icon` `cf01c41e…` (README: `cf01c41e…`, the same).

### DT3-05 (major): Hard rule 12 was not met before D84 to D97 were merged

- **Where:** `PROGRESS.md` build-log entries of 2026-12-11 (third: "hard rule 12 is not met for this unit until they run"; fifth: "the security attacker and the drift auditor ... have still not reviewed this work"), 2026-12-12, and 2026-12-17; `DECISIONS.md` D88 ("Tokens used are reported afterwards").
- **Claim:** CLAUDE.md hard rule 12 requires the three reviewers at each unit of work.
- **What I found:** the builder says plainly that the security attacker and the drift auditor did not run. That disclosure is true. Even so, pull requests 12, 13, 14, 17, and 18 went into `main` without those two reviews, and without the `reviewer` subagent. For the D88 runs that started, no report of the tokens used exists. This audit is the first drift review of the work. No milestone was closed on it, so the rule's "a blocker stops the milestone" was not broken. What was broken is the rule's "at each unit of work".
- **Evidence:** `ls redteam/reports/ | grep 2026-12` → only `2026-12-11-cross-browser.md` and `2026-12-11-first-time-user.md`. `grep -n "D88\|tokens used" PROGRESS.md` finds no report of the tokens used.

### DT3-06 (major): PLAN.md contradicts CLAUDE.md after D95, and does not show D84's order

- **Where:** `PLAN.md:1` (version 3.8, 2026-11-17, unchanged since `4caadf3`), `:15`, `:19`, `:105`.
- **Claim:** the plan is the map that a session reads first (CLAUDE.md: "Read PLAN.md ...").
- **What I found:**
  - Line 15 says "Who it is for. You alone. No licensing, accounts, payments, or marketing." D95 and CLAUDE.md now say the tool is given away to others.
  - D84 changes the milestone order (it departs from hard rule 1), and the plan does not show the staged plan.
  - Line 19 says "twelve craft rules"; there are 15 now.
  - Line 105 says the Fit check checks "a part of 33 Floor requirements"; it checks 35.
  - The "Start here" part of `PROGRESS.md` (lines 7 to 105) is stale in the same way: 12 craft rules, 374 unit tests, and the trap "Four links in the top bar ... the row wraps", which D97 changed to a row that scrolls sideways on phones.
- **Evidence:** `git diff --stat 4caadf3..HEAD -- PLAN.md` → no change. `grep -c "^  [ASHQP][0-9]*:" <(sed -n 315,360p plugin/fit/src/floors.ts)` → 35.

### DT3-07 (minor): Records call merged work "not merged"

- **Where:** `DECISIONS.md` D94 ("Draft pull request, not merged") and D97 ("Built on a branch as a draft pull request; not merged"); the PROGRESS entries for F042 and F043 ("draft pull request 12; not merged") and for F044 ("F044 keeps `passes: false` until the owner merges it"); `feature_list.json` F042 to F044.
- **What I found:** all of this work is on `main`: pull request 12 is `ea92b5a`, pull request 14 is `e6c5aaa`, and pull request 18 is `5d482af`. F044's own condition (the owner merges it) is met, yet `passes` is still false, and no entry says what is still missing. The six features F039 to F044 are all on `main` with `passes: false`.
- **Evidence:** `git log --oneline 4caadf3..HEAD | grep -E "#12|#14|#18"`; `node -e "...filter(x=>!x.passes)"` → `F039 F040 F041 F042 F043 F044`.

### DT3-08 (minor): Dependency records were not updated (hard rule 7), and a TypeScript 7 stack change went unrecorded

- **Where:** the package table in `DECISIONS.md` (rows `axe-core`, `dependency-cruiser`, `eslint`, `vitest`, `@terrazzo/parser`); `package.json`; `validators/package.json`; D93.
- **What I found:**
  - Five Dependabot updates were merged with no package check recorded. The table still names axe-core 4.14.0 (pinned: 4.14.1), dependency-cruiser 18.7.2 (18.8.0), eslint 10.14.0 (10.16.0), vitest 5.1.0 (5.1.1), and @terrazzo/parser 2.10.0 (2.11.0).
  - TypeScript 7.0.2 (`a570d39`) changed the stack line ("TypeScript 6.0", D16) without the owner's recorded approval (hard rule 2). Its reversal is recorded only in a commit title that cites D16; D93 speaks of Prettier alone.
  - D93 is dated 2026-12-07, but it landed on 2026-12-17 (`f9ea9c9`).
  - I could not check the release dates against the 7-day rule (D27), because there is no network here. Dependabot's 7-day `cooldown` setting makes a breach unlikely.
- **Evidence:** `grep -n '"axe-core"\|"eslint"\|"vitest"\|"dependency-cruiser"' package.json` against `grep -n '^| \`axe-core\`\|...' DECISIONS.md` (lines 116 to 129).

### DT3-09 (minor): The tests that guard the Vision's headings do not count section 10

- **Where:** `packages/core/test/vision.test.ts:198`, `:233`, `:368` (`outside.match(/^## \d\. /gm)!.length).toBe(9)`).
- **Claim:** the comment at the first of these says "The file's own section headings are the only headings outside the fences." That is the guard against an owner's text forging a heading.
- **What I found:** D91 added "## 10. Where two instructions seem to differ". The pattern `\d\. ` matches one digit only, so the tests count 9 of the file's 10 headings. A forged heading with two digits ("## 10.", "## 11.") outside the fences would not change the count. No assertion was loosened; the counter simply did not grow with the file. The quoting code still fences the owner's texts; only the test is blind.
- **Evidence:** a scratch test in `/tmp/claude-0/review-drift/heads.e2e.ts` on `writeVision(createProject('x'))` printed 10 headings, `## 1.` to `## 10.`, and `single-digit count 9`.

### DT3-10 (minor): The receipt's A7 text says "each drawn element that takes the focus", but the check reads fewer

- **Where:** `plugin/fit/src/floors.ts:321` (`CHECKED_PART.A7`) against `:153` (the `focusable` selector: `a[href], button, input, select, textarea, details > summary, [tabindex]`, document only).
- **What I found:** an element that takes the focus without a tabindex and is not in that list is never checked: a `contenteditable` region, `video controls`, `audio controls`, `area[href]`, or `iframe`. Neither is any control inside a shadow root (D96 point 5 added shadow roots for transitions only). The receipt still tells the reader that the check covered "each" element.
- **Evidence:** a scratch test (`/tmp/claude-0/review-drift/a7.e2e.ts`) planted one element with `outline:none` into trial 004's page and ran `fit()`:
  - plain link → `A7: 1 element that takes the focus shows no change when focused, first a.pl` (found);
  - `contenteditable` div → status 0, no A7 line;
  - `<video controls>` → status 0, no A7 line;
  - a `<button>` inside an open shadow root, with no outline and no shadow → no A7 line (its status of 1 came from the color and typeface measures, not from Floors: "0 deviations" in the Floors measure).
- **Possible fixes:** the narrower one is to name the selector in `CHECKED_PART.A7`; the wider one is to add the missing elements and the shadow roots to the check.

### DT3-11 (minor): Two statements of the cross-browser report do not hold as written

- **Where:** `redteam/reports/2026-12-11-cross-browser.md` section 2 and section 1 ("Print").
- **What I found:**
  - Section 2 says the headline "breaks into a different number of lines in six Directions" and names five: Blue Hour Chapel, Evening Formal, Galactic Goth, Mountain Rhinestone, and Motel Neon.
  - Section 1 still says "Print: the menu is hidden and the page turns white, in all three". FTU2-06 found that this was not true when measured. The print rules were changed afterwards (D91), but the report gives no date or mark to show that its line describes a later state.
  - I could not measure again in Firefox or WebKit: neither is on this machine.
- **Evidence:** reading the report. Today's print rules do hold in Chromium (see "What held up").

### DT3-12 (minor): D84 to D92 bypassed the verified build loop

- **Where:** CLAUDE.md "Verified build loop"; the first PROGRESS entry of 2026-12-11 ("No feature of `feature_list.json` was worked on"); the entry for D94 ("the tests were written after the programs").
- **What I found:** the build loop asks for one feature at a time from `feature_list.json`, with its requirement in `SPEC.md`. Five pieces of work have no SPEC section and no feature: the component sheet, the three mode rules, the A7 check, `--with-folder`, and section 10. SPEC.md gained only 2.33 to 2.35 (D83, D97). As a result the `reviewer` subagent has nothing to compare that work against. The explorer and token-reuse tests were written after the programs. Both gaps are disclosed in the records; the owner's "fix everything" (D84) does not say the loop may be skipped.
- **Evidence:** `git diff 4caadf3..HEAD -- SPEC.md | grep '^+' | grep -o 'D[0-9][0-9]' | sort | uniq -c` → D55 1, D83 2, D97 1.

### DT3-13 (minor): The test counts stated for visual.e2e.ts are two short

- **Where:** the PROGRESS entry of 2026-12-17 for pull request 18 ("after them, `visual.e2e.ts` passes 165 of 165").
- **What I found:** `main` holds 167 tests in that file, because F044 added two ("The first screen on a phone" and "keeps every link of the top bar within reach"). All 167 pass. The stated count is the one from before F044.
- **Evidence:** `PW_CHROMIUM=/opt/pw-browsers/chromium npx vitest run --config vitest.e2e.config.ts apps/studio/e2e/visual.e2e.ts` → `Tests 167 passed (167)`, 1,076 s.

### DT3-14 (note): A stray picture at the repository's root

- `print-after.png` (259,607 bytes, 1000 by 4160 pixels) came in with pull request 13 (`e848d09`). No file refers to it. It looks like a scratch screenshot of the print check.

### DT3-15 (note): The build log is not "newest entry first"

- `PROGRESS.md` lines 109 to 207 run in this order: 2026-12-17, 2026-12-17, 2026-12-17, 2026-12-17, 2026-12-17, 2026-12-11 (Reverie), 2026-12-12, 2026-12-11, 2026-12-10, 2026-12-09, then 2026-12-11 sixth to first. Several entries also lack the blank line that separates them. A new session that reads "the newest entry" gets the right one, but the middle of the log is hard to follow.

### DT3-16 (note): The component sheet's `reviewed` field holds the date of writing

- `packages/core/src/catalog/components.ts:47` and `:52`: `reviewed: WRITTEN` ("The date the record was written ... No person has reviewed it"). Hard rule 5 asks for a review date. The field's name suggests that a review took place; its comment says that none did. A field named after what it holds, or a planned review date, would read truthfully.

## What I checked that held up

- **`npm run check`:** exit 0. Type check, lint, and the boundary rule pass, and 407 of 407 tests in 20 files pass. This matches the 407 that PROGRESS states. Log: `/tmp/claude-0/review-drift/check.log`.
- **`plugin/fit/e2e/trial.e2e.ts`:** 18 of 18 pass. The four exceptions (D85 twice, D91, D97) are narrow. Each requires its added text exactly once and compares everything else letter for letter. No assertion was loosened.
- **Trials 004 and 005 measured again with today's Fit check** (after D96 changed A7): every `RECEIPT.md` came out byte for byte the same:
  - trial 004 (status 0);
  - 005 `result-folder` (`--with-folder --run-scripts`, status 0);
  - 005 `result-delivered` (status 1);
  - 005 `result-bundled` (status 0).
  The record's "9 files served" matches the folder.
- **`apps/studio/e2e/visual.e2e.ts`:** 167 of 167 pass on `HEAD`, including the square measure of D92 and F044's first-screen test.
- **Counts:** `CHECKED_PART` has 35 entries (D86's 35). The component sheet has 28 records (D87). The receipt lists the same 35 ids and 21 unchecked ids.
- **The A7 text against the code:** for the elements it does read, the look compares outline, borders, shadow, background (colour and image), colour, and underline, for the element, its `::before` and `::after`, and its parent, plus its place and size. That matches `CHECKED_PART.A7`, apart from DT3-10.
- **Print rules (D91, FTU2-06):** in Chromium print emulation, the plain start's Mockup has 0 drawn elements with a colour other than black or a background other than white or transparent (`/tmp/claude-0/review-drift/print.e2e.ts`).
- **D89's JSON-LD claim:** under `script-src 'none'`, a JSON-LD block is still readable and no violation reaches the console in Chromium 158.
- **The browser version stated** (Chromium 158.0.8127.88) is this machine's.
- **Hard rule 8:** no new line in the diff claims "accessible", "compliant", or a standard; the only hit is a test name that forbids such claims.
- **Hard rule 3:** I read every changed test file. The colour test is stricter (`toBeCloseTo(21, 5)` instead of `21, 1`; bounds instead of closeness). Count changes are exact (34 to 35, 22 to 21, 8 to 9 sections). D96 point 4 changes a planted defect so that it truly shows no change; the test is not weaker. I found no skipped test and no raised tolerance; D92 only adds a measure.
- **`--with-folder` (D90):** the limits (2,000 files, 200 MB, no dot folders, no `node_modules`) are in `plugin/fit/src/cli.ts:66-83` as stated.
- **The proposals (D94):** `explore.ts` and `token-reuse.ts` are imported only by their own tests, as the README says.
- **The Fixed statuses of FTU2-01, FTU2-05, FTU2-12, FTU2-14, XB-01, VT-01, and CX-01 to CX-05:** the fixes are in the code, and the tests named in each status exist and test what the status says.

## Not checked

- Firefox 159 and WebKit 27.2 counts (XB-01, D92's "166 of 166"): the browsers are not on this machine, and `playwright install` was not run.
- The full `npm run e2e` and the full `plugin/fit/e2e` suite (271 tests, about 20 minutes). Of the Fitter's browser files, only `trial.e2e.ts` ran.
- Release dates of the updated packages (no network).
- The book "Frontend Everything" figures cited in D84 and the README (315 elements; 56 checks on 20 pages; 18 builder pages). They rest on a source outside this repository.
