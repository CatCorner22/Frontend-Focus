# Cross-browser measurement, 2026-12-11 (decision D87)

Engines: Chromium 158.0.8127.88 (this machine's, `PW_CHROMIUM`), Firefox 159.0 and WebKit 27.2 (Playwright 1.65's builds, downloaded into a separate folder with `PLAYWRIGHT_BROWSERS_PATH`; the Chromium of this machine was not touched). Linux, headless. **Playwright's WebKit is not Safari**, and none of this was run on a Mac, an iPhone, or Windows.

## 1. A built page (trial 004) in three engines

`scripts/cross-browser.mjs` on `plugin/fit/trials/004/index.html`:

- No sideways scrolling at 320, 375, 768, or 1280 pixels in any engine.
- Both embedded typefaces load in every engine; the headline is the same size and height (155 px) in all three.
- Focus: all 13 elements that take the focus match `:focus-visible` after a script focus and change their look, in every engine. A real Tab from the top reaches the skip link first in Firefox and WebKit (Chromium's first Tab lands on the body, then the skip link).
- Forced colors (emulated): cards get a 1 px solid black edge and lose their shadow in all three. Chromium and Firefox repaint the page white; WebKit only matches the media query and keeps the page's own background, so WebKit's emulation proves the CSS rule, not the look.
- More contrast: the muted text becomes the text color (#08140a) and cards get a 1 px edge, in all three.
- Print: the menu is hidden and the page turns white, in all three.
- Full-page pictures at 1280 pixels: the same height (3,206 px) in all three; 1.7 % (Firefox) and 1.1 % (WebKit) of pixels differ clearly from Chromium, which is the drawing of letters' edges.

## 2. The Mockups of all 38 Directions

Each Mockup with the 13 typefaces embedded, at 320 and 1280 pixels:

- No sideways scrolling in any engine, and every card keeps a 1 px edge under forced colors.
- The headline breaks into a different number of lines in five Directions (corrected 2026-12-18 from "six", drift review DT3-11), all of which set headings in Playfair, the one typeface that Focus ships with its optical-size axis: Blue Hour Chapel, Evening Formal, Galactic Goth, Mountain Rhinestone (WebKit: one more line, about 100 px taller), Motel Neon (WebKit 320: one more line; Firefox 1280: one line fewer than Chromium). Other Directions differ by 1 pixel at most.
- Cause, measured on Galactic Goth at 1280 pixels: with `font-optical-sizing: auto`, Chromium and Firefox draw the headline at the optical size of its font size; this WebKit build draws it at the font's default optical size, whose letters are wider (headline 990 px wide against 969). With `font-variation-settings: "opsz" 96` all three draw it alike. On Motel Neon the headline stands so close to a line break that Chromium and Firefox already differ by one line with the same setting.
- Not changed: fixing the optical size would change Chromium's drawing at small widths, and whether Safari on a Mac behaves like this build was not checked. No text is cut off and nothing scrolls sideways. Left for the owner's judgment.

## 3. The Studio's browser tests in Firefox and WebKit

`PW_BROWSER=firefox` or `PW_BROWSER=webkit` with `apps/studio/e2e/studio.e2e.ts` (165 tests):

- **Firefox: 164 of 165 pass.** The one failure: in a third tab that has not heard of a removal, the test clicks "Rename" on a removed Direction. Firefox under Playwright gives that tab the window's `focus` event only at the click; the Studio reads its lists again on `focus` (by design, `App.tsx`), so the card vanishes under the pointer and the click lands on nothing. In a real browser the focus event comes when the person switches to the tab, before any click. **One real edge follows from it (finding XB-01, minor):** with two windows side by side, a click into the other window fires `focus` and the click together, so a card that another window removed disappears under the pointer with no word of why. Chromium's test harness cannot show this, because every Chromium page counts as focused. **Update, same day (decision D92):** fixed; the card now stays, marked as removed, and a message says why. The failing test passes in Firefox.
- **WebKit, counted plainly (rewritten after review finding FTU2-10).** The Studio was tested two ways in WebKit, the engine inside Safari:
  - *Opened as a file* (double-clicking the downloaded `refraction-studio.html`, the normal way in): 154 of 165 tests pass, 11 fail. 2 of the 11 failed only because the tested page was an old build; after a rebuild they pass. The other 9 are tests that use two tabs at once. They fail because this WebKit gives each tab of a file its own separate storage, so one tab cannot see what the other saved.
  - *Served from a small local web server* (an `http:` address, as a website is): all 47 tests that use tabs pass. 2 other tests fail there, but only because they check that the Studio makes no network requests, and a served page itself is a network request; that is the test setup, not a fault of the Studio.
  - **What it means for a person (finding XB-02, major):** if real Safari on a Mac behaves like this engine build, a person who opens the downloaded Studio file in two Safari tabs loses the guard that stops one tab from overwriting the other's work. Until someone checks in real Safari: use one tab at a time in Safari. Not checked in Safari itself.
- **Words used above.** A *test harness* is the program that drives the browser during tests. A *`focus` event* is the browser's signal that a window became the active one. A *`file:` address* is how a browser names a page opened from the disk. The *optical-size axis* (section 2) lets one font file draw letters shaped for their size; *`font-variation-settings`* sets it by hand. *`PLAYWRIGHT_BROWSERS_PATH`* tells the test tool where the extra browsers are kept.
- **What the owner would see from section 2:** in six looks that use the Playfair typeface, the big headline can wrap onto one more line on some Macs, so the first screen is about 100 pixels taller. Nothing is cut off.

## What this does not show

Safari, Edge, real phones, screen readers, Windows contrast themes (only emulation), zoom to 200 %, and the user's own fonts. The Fit check itself still runs in Chromium only: it reads pages through Chromium's own debugging protocol.
