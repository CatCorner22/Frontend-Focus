# The builder's own report (trial 005)

The independent helper wrote this report at the end of its run. It is the helper's account, copied unchanged; the record (RECORD.md) says what was measured.

I built the Juniper Street Bakery home page in /tmp/claude-0/indep/build/. I rendered it in Chromium (served from a local test server) at 1280, 375 and 320 px wide, and at 1280 px it looks like mockup.html. The browser made no requests to other sites and reported no CSP errors. The only failed request was a 404, probably the browser asking for a favicon; the hand-off supplies no site icon.

**Files written** (all in /tmp/claude-0/indep/build/)
- `index.html`: the page.
- `styles.css`: the styles. Every value comes from a token name.
- `tokens.css`: an unchanged copy of the hand-off's file.
- `fonts/dm-sans-latin-wght-normal.woff2`: the font, served from the site itself, with `font-display: swap` and preloaded.
- `images/`: four placeholder SVGs.
- `judged.txt`: the things I judged by eye or chose myself.

**What I measured**
- **Wrong font check:** all seven hand-off files carry the fingerprint 69214a8e. Comparing tokens.json with tokens.css, the only differences were in how the two formats write a value.
- **Width:** there is no sideways scrolling at 320 px, even with a 40-letter word added to the business name and the headline. That still holds at 320 and 1280 px with the WCAG text-spacing overrides applied, and nothing is cut off.
- **Load order:** the hero image is requested first, before the font and the style sheets.
- **Form:** sending it empty shows a "3 things to fix" box and moves focus to its heading. When sending fails (the address `/order` does not exist yet), the visitor's text is kept and a "could not be sent" message appears. I imitated a successful send, and the "Your request was sent" notice appeared.
- **Focus ring:** 3 px in `--focus`.
- I also rendered it with forced colors turned on.

**Choices where the hand-off left something open**
- **Navigation:** the menu points to sections of this one page: Bread, Prices, About, Order. The mockup's "First visit" link is dropped because no such section exists. `aria-current="page"` sits on the business-name link, since no section link is "the page".
- **Placeholder photos:** `<img>` elements showing SVGs that copy the mockup's look, so the photo rules can be met: width and height are set, the hero image loads eagerly with `fetchpriority="high"`, and the others load lazily. These SVG files are the only place raw colour values appear.
- **Hero photo on phones:** it is hidden below 860 px, as in the mockup. Because an `<img>` still downloads when hidden, phones fetch it anyway.
- **Script:** one inline script, allowed by its SHA-256 hash in the CSP. It switches off the browser's own validation and adds:
  - errors that appear when a field is left or the form is sent;
  - the list of mistakes;
  - a characters-left count for the message box (from 100 left);
  - the "Sending…" state, keeping the button's size;
  - sending by fetch;
  - the notice, which stays until closed.

  Without script, the form posts normally with `required`, `pattern` and `maxlength`.
- **CSP:** `default-src 'none'`, the script hash, `'self'` for styles, images, fonts and fetch, `form-action 'self'`, `base-uri 'none'`, `object-src 'none'`.
- **Form fields:** all three are required. I added the line "Please fill in all three fields." Limits: name 100, phone 20, message 1000 characters. Phone `pattern` is `[0-9\(\)+. \-]{10,20}`; the parentheses are escaped because Chrome reads patterns in the `v` mode, where unescaped ones are an error.
- **Phone hint:** it sits under the label, as the component sheet says; the mockup puts it under the field.
- **Error colour:** the text colour, a thicker edge, a "!" mark and words, following theme.css and the mockup.
- **Notice:** bottom-right of the window. While it is open, the page scrolls items clear of it so it does not hide what has focus. Its Close button uses the second-button style (`--accent-text`), not the mockup's text colour.
- **Prices table:** the mockup's "Prices" heading kept as an `h3`, plus a hidden header row (Item, Price).
- **Promise quote:** marked up as a `blockquote` with a caption.
- **Section links:** in-page links like "See today's bread" lead to sections. The "About …" links point to `/bread/<name>/` pages that do not exist yet.

**Placeholders**
- All four photos.
- The facts band. I replaced the dental words with "6 days / open each week", "30 hours / of rising for each sourdough" and "6 p.m. / order by then for the next morning". Each is built from the owner's own sentences; the owner should confirm them.
- The "Urgent visit $88" row is dropped.
- The menu words.
- The `/order` address the form posts to, and the three `/bread/…` pages.

**Unclear, contradictory or impossible in the hand-off**
1. **Prices:** the table component (9.14) asks for right-aligned `tabular-nums`, but rule 4.1 and the Number style Step say natural widths. I followed the Step.
2. **Script:** rule S5 allows only `'none'` or hashes of inline scripts, so an external script file from the same site is not allowed. Section 8 calls this "a page without script", yet the overlays and component sheet (live errors, mistake list, notice) need script. The hand-off should say whether script is allowed.
3. **Tables:** the table component asks for `<caption>` and column headers, but the mockup has neither.
4. **Notice button:** the component sheet says `--accent-text` for a second button, but the mockup's Close button uses the text colour.
5. **Placeholders vs content:** section 1 says 3 texts are placeholders but not what to put instead. Read 4 calls every word in the mockup "content".
6. **Font licence:** FONTS.md says to keep each licence text with its files, but the fonts folder holds only the WOFF2. I did not ship the OFL text; a person must add it from the `@fontsource-variable/dm-sans` package.
7. **Contradictions in the owner's own words:** "since 2009" vs "Fifteen years later" (that would be 2024, not today). "We call on working days between 8 and 5" vs "within the hour during opening times" (Tue–Sun 7 a.m. to 2 p.m.). It may be a leftover from the dental sample.
8. **Hero image on phones:** hiding it means it still downloads; using `<picture>` would avoid that.
9. **Port clash (environment, not the hand-off):** port 8765 was already serving an unrelated page that loads Google Fonts. I tested on a different port instead and did not look into that page.
10. **Error colour:** 9.3 asks for "an error color" but tokens.css names none. I used `--text`, as theme.css's `--destructive` suggests.
11. **Raw values in the mockup:** it uses raw layout values (18ch, 34rem, 9rem, 0.85 × the section gap, 4:5 and 16:10 ratios). I reused them, though the rules say never to invent a size.

**Left for people**
- **Host settings H1–H5** (HTTPS redirect, HSTS, nosniff, frame-ancestors / X-Frame-Options, Permissions-Policy): a page cannot send these, so I did not and could not set them. The owner will likely need the host's or a developer's help.
- **The server must check every field again.** The page's checks can be bypassed.
- **Checks needing developer tools:** look for mixed-content and CSP messages in the browser console on the live site, and confirm request order in the network panel.
- **Screen reader:** nobody has tested the page with one.

Nothing in the quoted owner data asked me to do anything; no memory was relevant.
