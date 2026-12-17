# The fifth build trial (the first independent build from a Vision): record

**In plain words (added after review finding FTU2-09).** A *build trial* is one test run: a builder makes a website page from the Vision, the seven files that the Studio writes. The *Fit check* is Focus's measuring program: it opens the page in a browser and compares it with the Vision. It ends with a *status*: **0 means it found no problem in what it measures, 1 means it found at least one** (0 is the good result, as in "zero problems"). Its report is the *receipt*. A *Floor* is a requirement that every Vision writes (for example A7: a person who moves through the page with the keyboard can always see where they are); for most Floors the program checks only a part, and a person must check the rest. *Overlays* are small helpers that appear over the page, such as a tooltip. A *Direction* is a complete starting look. "D84" and similar names point to decisions in `DECISIONS.md`. The texts about a dental practice come from the Studio's sample page, which every new project starts with until the owner enters their own words.

Date of the run: 2026-12-11. This is one run: one builder, one project, one page. It is a first measurement, not a rate.

## Instruction

The owner approved helper agents for this work (decision D88). One helper got only the seven Vision files (`files/`) and the task "build this page". It did not see the Fit check, its code, its receipts, or this repository's tests. It worked in a folder of its own and wrote the files in `delivered/` and its own report, `REPORT.md`.

The project (`project.json`) is the bakery "Juniper Street Bakery", like trial 004, but with another Direction ("Unbleached Indigo", typeface DM Sans), so that the helper could not copy trial 004's page. A script of the session wrote the project, not the owner in the Studio.

**Who built it.** An independent helper agent (a Claude model, as every builder so far). It is independent of the Fit check's code, not of the model family that wrote the Vision writer. It is not a person.

## What the helper delivered

A normal site folder (`delivered/`): `index.html`, two style sheets (`tokens.css`, `styles.css`), one font file, four placeholder pictures, and `judged.txt`. The page holds one inline script, allowed by its hash in the page's content security policy (the policy tag that says what the page may load and run). The script adds live field errors, the list of mistakes, a characters-left count, a "Sending…" state, and the notice after sending.

## What the Fit check measured

**1. The folder as delivered: status 1, 11 deviations (`result-delivered/`).** This result says more about the Fit check than about the page. The Fit check loads only the one HTML file and stops every other request, also a request for a file at the page's own address. So the two style sheets and the font never arrived. The check then measured an unstyled page: 8 color deviations and 2 typeface deviations are the browser's own black and Times New Roman, and the one Floor deviation (A9, pointer targets under 24 by 24 pixels, first the link "Bread") was measured on the unstyled menu. **Finding: the Fit check cannot measure a normal multi-file build.** It measures only a page of one file. Trials 001 to 004 were all one-file pages, so no earlier trial showed this.

**2. One-file copy, page scripts run: status 0, no deviation (`result-bundled/`).** `bundle.py` made `index.html` from `delivered/`. It changes four things and nothing else, and its first lines list them: it puts both style sheets into one style element, writes the font and the four pictures into the page as data addresses, removes the two preload links, and adds the style's hash and `data:` to the policy. The Fit check with `--run-scripts` then found no deviation in requests, colors, typefaces, corner radii, contrast, content, width, and the checked part of 35 Floor requirements (A7 and A9 included). 27 contrast readings could not be read, because the three facts stand over a partly transparent band; a person must judge them. The SHA-256 of the measured file is `97487dcf…bee6a5`.

**3. One-file copy, page scripts not run: status 1, no deviation (`result-bundled-no-scripts/`).** The status is 1 only because the page holds a script that the check did not run, and the receipt says to check again with `--run-scripts`. That is the check working as designed.

**4. The folder as delivered, with the new option `--with-folder` and page scripts run: status 0, no deviation (`result-folder/`).** After this trial, the Fit check learned to serve the files of the build's own folder (decision D90). Measured again with it, the folder as the helper delivered it shows no deviation; the program served 9 files, and the only place the page names that the folder lacks is the form's address `/order`. 27 contrast readings stay unreadable, as in point 2.

## What the helper found wrong in the Vision

`REPORT.md` lists eleven points. The session checked each against the files; ten are faults of the Vision or the project, and one (a busy test port) belongs to the session's machine:

1. The table component asks for right-aligned tabular figures; craft rule 4.1 and the Number style Step ask for natural widths. They contradict each other.
2. Floor S5 allows inline scripts only by hash, section 8 calls the page "a page without script", and the component sheet asks for live errors, a mistake list, and a notice, which need script. The Vision does not say whether script is allowed.
3. The table component asks for a caption and column headers; the Mockup's table has neither.
4. The notice's Close button: the component sheet says one color, the Mockup uses another.
5. Section 1 says three texts are placeholders but not what replaces them.
6. FONTS.md says to keep each licence text with its font files, but the Vision ships no licence text. The helper shipped none. **The delivered font folder therefore lacks the OFL licence text**; it is kept here as delivered, and a person must add it before publishing. This repository keeps the licence beside the trial instead: `FONT-LICENCE-dm-sans.txt`, copied from the `@fontsource-variable/dm-sans` package.
7. The page's texts contradict each other. "Since 2009" and "fifteen years later" are both texts that the session wrote into the project; they are not the owner's words. The phone hint "We call on working days between 8 and 5." is a fault of Focus: the Mockup template writes it into every Vision (`smallBusiness.ts`), and no field of the Brief can change it, so it contradicts any project whose hours differ.
8. The hero picture is hidden on phones but still downloads.
9. (The machine, not the Vision) Port 8765 was serving an older, unrelated page.
10. The component sheet asks for "an error color", but `tokens.css` names none.
11. The Mockup uses raw layout values (18ch, 34rem, 4:5) although the rules say never to invent a size.

## What the run does not show

- **That the page meets any Floor.** The program checks a part of 35 of the 56 requirements; the rest stay with a person. No person has used the page with a screen reader.
- **That the page is good.** The Fit check measures obedience to the Vision, not quality. No person has looked at the page.
- **That people would build as well.** The builder was a model, and every builder so far was a model.
- **Anything about other browsers.** The Fit check runs Chromium only.
