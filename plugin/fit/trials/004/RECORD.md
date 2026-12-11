# The fourth build trial (the first run of the build command's steps in Claude Code): record

Date of the run: 2026-12-11. This is one run: one builder, one project, one page. It is a first measurement, not a rate.

## Instruction

The builder followed the steps of `plugin/commands/fit-build.md` (copied to `INSTRUCTION.md`) by hand, in a Claude Code session: it read the seven files in `files/`, built the page `index.html`, wrote `judged.txt`, and ran the Fit check with `node plugin/fit/src/cli.ts --round 0 --judged judged.txt index.html files result`. The command itself was not started as a slash command of the plugin; the session ran its steps.

The project (`project.json`) is a bakery, "Juniper Street Bakery": the Direction "Garden Ledger", Contrast checks "Fix for me" (so all 56 Floors are written), the main color picked as orange with the owner's reason, the owner's texts, and the Overlays "Notice after an action" and "Error message beside a field". The project was written by a script of the builder, not by the owner in the Studio. Its Vision carries the mode rules and the component sheet of decisions D84 and D86. **This stored Vision is older than the Studio's Vision of today:** its component sheet has the first 16 parts; decision D87 later added 12 parts and 4 states, and trial 005 changed some of the sheet's words. The status below says nothing about the parts and words added after the run (finding FTU2-04).

**Who built it.** The builder was the same Claude Code session that wrote the changes of D84 to D86. It is not an independent helper: it knew the Fit check's parts while it built. `build.py` is the script with which it wrote the page from `mockup.html`'s style sheet, two embedded font files, and its own markup.

## What the run shows

- **The program's status was 0: no deviation** in requests, colors, typefaces, corner radii, contrast, content, width, and the checked part of 35 Floor requirements (including the new A7 part). `RECEIPT.md` has the full receipt.
- **Not measured:** 27 contrast readings, because the three facts are drawn over a partly transparent band. A person must judge them.
- **Not shipped:** the form's address `/order`. The owner must create it; the page cannot receive data.
- **What the builder judged or chose:** `judged.txt`, nine lines. Three placeholders of the sample dental practice were still in the project (the facts, one price, the menu words); the builder replaced or left them out, and says so.
- The builder compared screenshots of the page and of `mockup.html` at 1280 and 375 pixels by eye: the look matches; the page leaves out the Overlay pictures (as the Vision asks), the three "About …" links, and the dental price.

## What the run does not show

- **That the page meets any Floor.** The program checks a part of 35 of the 56 requirements; the rest of each, and all of the other 21, stay with a person.
- **That another tool, or a helper that does not know the Fit check, would build as well.** This builder wrote the checker's newest part.
- **That the page is good.** The Fit check measures obedience to the Vision, not quality. No person has looked at the page.
- **Anything about other browsers.** Chromium only.
