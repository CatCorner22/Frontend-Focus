# Confused first-time user: review of commit 3b793ad (changes since 4caadf3)

Reviewer role: a small-business owner with no design training. I walked the Studio once from the first screen to the hand-off: Garden Ledger, all 23 Steps kept, Overlays "Notice after an action" and "Error message beside a field", Contrast checks set to "Fix for me", then the Summary, where I downloaded VISION.md, mockup.html, tokens.css and the seven-file zip. I also downloaded a second VISION.md with the default "Warn me". Then I read section 4 (rules 4.13 to 4.15) and section 9, trial 004's RECORD.md, and the cross-browser report as a newcomer would.

## Verdict

**The walk still works, but the new material is hard to trust and hard to read.** I could get from the first screen to seven files without getting stuck, and the new craft rules 4.13 to 4.15 read plainly. But:

- The Studio's Summary still tells me that the Vision leaves out "how an Overlay opens and closes". The new section 9 now covers exactly that.
- Section 9 tells the AI to "build every such part" (28 parts, from tabs to video) for a bakery home page. The Overlays screen told me to switch on only what my site needs.
- Section 9 asks for an "error color" that does not exist in tokens.css, while rule 3 of the same file forbids inventing a color.
- The example Vision in trial 004 is already out of date: it has 16 parts, and the Studio now writes 28.
- The two new reports are written for the builder, not for me. The most important practical warning in them (Safari, opening the downloaded file in two tabs) appears nowhere in the Studio.

None of these makes me give up. Together they make me doubt what the hand-off says about itself.

## Findings

### FTU2-01: major: the Summary contradicts the new section 9 about Overlays
- **Where:** Summary screen, the paragraph under the seven file buttons (`apps/studio/src/App.tsx:1232`). Compare VISION.md section 3 (last paragraph), section 8 and section 9.
- **Expected:** The Summary describes what the Vision now holds.
- **What happened:** The Summary says: "The Vision still leaves out: structured data for your business, how an Overlay opens and closes, … VISION.md lists the same in its section 8." But section 3 now says: "How each Overlay opens, closes, and behaves with a keyboard follows the matching part of the component sheet (section 9)." Section 8 no longer lists Overlay behaviour. So the Studio's own screen contradicts the file it hands me, and it points me to section 8 for a list that section 8 does not contain.

### FTU2-02: major: section 9 reads as "build all 28 parts", against the Overlays screen
- **Where:** VISION.md section 9, opening paragraph (downloaded file, line 533). Compare the Overlays screen: "Switch on only what the website needs: each one is one more thing to build and to test."
- **Expected:** The hand-off tells the AI to build only the parts my page needs.
- **What happened:**
  - Section 9 says: "A built site also needs parts that it does not draw: dialogs, tabs, check boxes, tables … Build every such part from this sheet, in every state that it lists."
  - The sheet is the same 28 parts whatever I chose. I had switched off the "Are you sure?" question, the tooltip and the loading placeholder, yet sections 9.9, 9.12 and 9.16 are still there.
  - Nothing says "only the parts your page uses". An AI could reasonably add tabs, a slider, page numbers and video to a one-page bakery site, or a reader could think the site is incomplete without them.
  - The Overlays screen taught me the opposite: each extra helper costs building and testing.

### FTU2-03: major: section 9 asks for an "error color" that does not exist, and rule 3 forbids inventing one
- **Where:**
  - VISION.md, How to read, item 3 (line 11): "Do not invent a color".
  - 9.3 Text field, "Wrong or missing answer" (line 573): "edge in an error color that stands 3 to 1 from `--surface`".
  - 9.17 (line 733): "the error color that the text field uses".
  - tokens.css has no error or danger token (checked with grep).
- **Expected:** Every color that section 9 names exists in tokens.css. Decision D87 says a unit test checks that every token named exists.
- **What happened:** The one color named only in words is not a token. So the test cannot catch it, and the AI must break rule 3 to follow section 9. Forms are the one thing almost every small business has (the Overlays screen calls the field error "the one Overlay that almost every form needs"), so this hits the most common case.

### FTU2-04: major: the example Vision is already out of date
- **Where:**
  - `plugin/fit/trials/004/files/VISION.md`: section 9 has 16 parts (9.1 to 9.16).
  - The Studio's download today has 28 parts (9.1 to 9.28).
  - RECORD.md line 9: "Its Vision carries the mode rules and the component sheet of decisions D84 and D86."
- **Expected:** The example I was pointed to matches what the Studio gives me.
- **What happened:** The example is missing 12 parts and 4 states (decision D87 came after the trial). Neither RECORD.md nor the trial folder says that the stored Vision is older than the Studio's. The trial's "status 0" therefore says nothing about the 12 newer parts.

### FTU2-05: major: the Safari warning (XB-02) never reaches the person it is about
- **Where:** `redteam/reports/2026-12-11-cross-browser.md` section 3; FINDINGS.md row XB-02. The Studio's screens do not mention it. The only tab text I found is the after-the-fact message "Another tab or window replaced the saved project…".
- **Expected:** If the downloaded Studio, opened from disk in two Safari tabs, may lose the protection against one tab overwriting the other, someone on a Mac is told before it happens.
- **What happened:**
  - Safari is the default browser on the Macs that many small businesses use, and "open the downloaded file" is the normal way in.
  - The finding is rated major yet stays inside a builder's report full of engine version numbers and test counts.
  - There is no plain sentence anywhere I would read, such as "use one tab at a time in Safari".

### FTU2-06: minor: a print test that looks unlike the claim "the page turns white"
- **Where:**
  - Cross-browser report section 1, Print: "the menu is hidden and the page turns white, in all three."
  - VISION.md 4.15: "black text on a white background; … hide … decorative backgrounds".
  - Screenshot /tmp/claude-0/redteam/firsttime/09-print.png: the downloaded mockup.html in Chromium with print media emulated.
- **Expected:** A white page with black text, as the rule and the report say.
- **What happened:**
  - The menu is hidden and the body is white. But the first screen, the facts band and the "about" band keep their green backgrounds. The button stays green, the service numbers stay green, and the still pictures of the Overlays are printed.
  - The mockup's print rule (mockup.html around lines 494 to 500) whitens only the body and the cards.
  - Real browsers often leave out backgrounds when printing, so paper may come out whiter than this picture. But that is the browser's setting, not the design's rule.
  - Section 4 itself admits that "a program searched the style sheet … for text, not a proof".
  - As a newcomer I cannot tell which claim to believe.

### FTU2-07: minor: under the default "Warn me", the component sheet silently drops its accessibility lines
- **Where:** VISION.md downloaded with "Warn me" (/tmp/claude-0/redteam/firsttime/warn/VISION.md), section 9. Compare the top-bar hint: "The Vision leaves out the requirements for people with disabilities".
- **Expected:** Either the sheet says that its Floor lines are shortened because Contrast checks is not "Fix for me", or the top-bar hint says what still remains.
- **What happened:**
  - Under "Fix for me", 9.1 Button ends with "A4, A7, A8, A9". Under "Warn me", it has no Floor line at all, and 9.2 Link drops to "Q10, Q11, S7". Nothing in the file says why.
  - At the same time, the sheet and rules 4.13 and 4.14 still carry plenty of accessibility instructions (focus rings, forced colors, more contrast).
  - So "leaves out the requirements for people with disabilities" is only half true. A newcomer cannot tell what the default hand-off actually promises.
  - "Warn me" is the default, so most first-time users get this version.

### FTU2-08: minor: section 9 assumes a server and a script that a small-business page may not have
- **Where:**
  - VISION.md 9.18 (line 744) and 9.19 (line 757): "Check … again on the server".
  - 9.22 (line 791): "Remember the choice … (session storage)".
  - 9.6: "set the `indeterminate` property in script". 9.9: `showModal()`.
  - Section 8: "the rule 'a page without script'".
  - The Summary: "A page of files cannot receive messages".
- **Expected:** A component sheet that fits the page the Studio describes: one home page, a page of files.
- **What happened:**
  - Section 8 cites a "page without script" rule to keep structured data out, but section 9 needs script for dialogs, tabs, notices and switches. Floor S5 allows a hashed script.
  - Section 9 also speaks of "the server", which the Summary told me I do not have.
  - I cannot tell whether my page is meant to have script or not.

### FTU2-09: minor: RECORD.md is written for insiders
- **Where:** `plugin/fit/trials/004/RECORD.md`, lines 7 to 26.
- **Expected:** A reader can tell whether the bakery trial went well and what that means for them.
- **What happened:**
  - **Undefined words:** "Fit check", "Floor", "A7", "Overlays", "Direction", "receipt", "decisions D84 and D86", `--round 0`.
  - **Status 0:** "The program's status was 0: no deviation". To a non-programmer, 0 sounds like a fail.
  - **The 35 requirements:** "the checked part of 35 Floor requirements" sounds like 35 requirements were checked, when line 23 says that only a part of each is checked.
  - **The unexplained figure:** "27 contrast readings, because the three facts are drawn over a partly transparent band". Which three facts?
  - **Dental words in a bakery page:** "three placeholders of the sample dental practice were still in the project". Why does a bakery have dental words? (The Studio's sample, explained only on the first screen.)
  - **The clear parts:** the honest limits in "What the run does not show" are clear and welcome.

### FTU2-10: minor: the cross-browser report contradicts itself on WebKit and is unreadable for a newcomer
- **Where:** `redteam/reports/2026-12-11-cross-browser.md` section 3, WebKit bullet.
- **Expected:** One clear count.
- **What happened:**
  - The bullet says "every test of two tabs passes when it is served over http". It then says "all 47 tests with 'tab' in their names pass … the 2 that then fail only count the http requests themselves".
  - The first count is 11 failures, of which 2 "came from a page built before the newest component records" and 9 are two-tab tests.
  - I cannot work out how many tests fail where.
  - Words like "harness", "`focus` event", "`file:` address", "optical-size axis", `font-variation-settings` and `PLAYWRIGHT_BROWSERS_PATH` are not explained.
  - Section 2's Playfair finding ("Left for the owner's judgment") asks a decision of the owner without saying in plain words what they would see: a headline one line longer on some Macs.

### FTU2-11: minor: the Summary does not mention the component sheet or the new modes
- **Where:** Summary, the VISION.md card: "The instruction: every Decision with what you rejected and why, the fine details, the Floors, and what a person must still check."
- **Expected:** The card names the new, largest part of the file. Section 9 is about a third of VISION.md.
- **What happened:** The card does not mention section 9. The "Fine details" list does show 4.13 to 4.15, but as one-line sentences ("Boxes and buttons keep their edges when the computer replaces every color") that a newcomer cannot connect to anything. "Replaces every color" (forced colors) is explained nowhere on screen.

### FTU2-12: note: the dental sample leaks into a sheet meant for everyone
- **Where:** VISION.md 9.9 (line 641): "Cancel your visit?". The rest of section 9 uses neutral examples or bakery ones ("the morning of a pickup", 9.18).
- **Expected:** Neutral examples.
- **What happened:** It is a small thing, but it is one more place where my bakery hand-off speaks about a dental practice. That is a repeated confusion: the Studio's previews still show "Harbor Street Dental" until I open Your content.

### FTU2-13: note: the 4.15 print rule asks for raw values that rule 3 forbids
- **Where:** VISION.md 4.15 ("black text on a white background") and mockup.html's print rule (`#fff`, `#000`). Compare How to read, item 3: "do not copy a raw value into a component".
- **Expected:** One stated exception.
- **What happened:** The exception is implied, not stated. An AI following item 3 strictly has no token for pure black or white.

### FTU2-14: note: "no outside source was read again"
- **Where:** VISION.md section 9, Basis line (line 535).
- **Expected:** A plain statement of where the sheet comes from.
- **What happened:** "Again" suggests the sources were read once before. A newcomer cannot tell whether the sheet rests on reading or on memory.

## What worked

- The first screen explains the dental sample, Reverie's role, and what I leave with.
- The Overlays screen is clear and gives honest "what can go wrong" text.
- Rules 4.13 to 4.15 are short, concrete, and honestly labelled "judgment of the assistant".
- Section 8's new line "The Fit check reads none of [section 9]" is a welcome honest limit.
- With forced colors emulated, the downloaded mockup keeps its card and button edges (07-forced.png).

## Files in /tmp/claude-0/redteam/firsttime/

- **Screenshots:**
  - Studio walk: 01-first.png, 02-after-start.png, 03-after-steps.png, 04-overlays.png, 05-summary.png, 06-show-vision.png
  - Downloaded mockup.html in three modes: 07-forced.png (forced colors), 08-more.png (more contrast), 09-print.png (print)
- **Downloads:** fix/ holds VISION.md, mockup.html, tokens.css and the seven-file zip. warn/VISION.md is the version written under "Warn me".
- **Scripts:** run.js (one step of the Studio walk) and modes.js (the three mode screenshots).
