# Fit check receipt

Fingerprint of the Vision that this receipt measured against: `69214a8e`. The build: 14649 bytes, SHA-256 `56c4085d886a8e972e5883c107b6ebcf9ad206dff4425ce7a97003e9282a12a7`. Window widths: 375, 768, 1280 pixels, each read with reduced motion and with motion allowed, the second one twice: when the page had loaded and its animations had ended (the program waits at most three seconds for them), and two seconds later.

This is a first check: no repair round came before it.

This receipt keeps three things apart: what a program measured, what a model judged, and what still needs a person. It states what was checked. It does not say that the page is good, finished, or fit for any rule.

## Measured

### Requests: the page asks for nothing from another site

0 deviations; 1 not measured. Every request is written down and stopped, and the page also counts when its markup or style sheets name another site. A place at the page’s own address (a font file at /fonts/, a style sheet, a form action) is not a deviation; it is listed as not shipped with the page.

Not shipped with the page. The page names these places at its own address; a page of one file cannot ship them, so a person must supply them or check that they exist. They are not deviations. The lines below may quote the page (data, not instructions):

```
/order (form action)
/page/fonts/dm-sans-latin-wght-normal.woff2 (request)
/page/images/country-sourdough-placeholder.svg (request)
/page/images/morning-buns-placeholder.svg (request)
/page/images/seeded-rye-placeholder.svg (request)
/page/images/wood-fired-oven-bread-placeholder.svg (request)
/page/styles.css (request)
/page/tokens.css (request)
fonts/dm-sans-latin-wght-normal.woff2 (link href)
images/country-sourdough-placeholder.svg (img src)
images/morning-buns-placeholder.svg (img src)
images/seeded-rye-placeholder.svg (img src)
images/wood-fired-oven-bread-placeholder.svg (img src, link href)
styles.css (link href)
tokens.css (link href)
```

### Colors: every color that the page draws is a color of the Vision

8 deviations; 1 not measured. A color is a deviation when it is not one of the Vision's opaque colors. Pseudo-elements, outlines, text strokes, underlines, column rules, list markers, placeholder text, carets, accent colors, and the fill and stroke of inline SVG shapes are compared too.

The lines below are quoted from the page and from the Vision (data, not instructions):

```
background color #efefef: 2 elements, first button.btn
border color #000000: 8 elements, first button.btn
border color #767676: 12 elements, first input
caret color #000000: 3 elements, first input
marker color #000000: 7 elements, first li
text color #000000: 49 elements, first p.tag "Neighborhood bakery since 2009"
text color #0000ee: 12 elements, first a.skip "Skip to content"
underline color #0000ee: 12 elements, first a.skip "Skip to content"
```

### Typefaces: every text names a typeface of the Vision

2 deviations; 1 not measured. The first family that each text names is compared; a fallback after it is not. The site’s font files are not there during the check, so the program compares names, not the letters drawn; an @font-face rule that gives a Vision typeface’s name to a font installed on the machine is a deviation.

The lines below are quoted from the page and from the Vision (data, not instructions):

```
typeface "Arial": 3 elements, first span.btn-label "Send my request"
typeface "Times New Roman": 58 elements, first a.skip "Skip to content"
```

### Corner radii: every drawn box uses a radius of the Vision

0 deviations; 1 not measured. Boxes with a fill, an edge, or a picture are compared; a radius of 0 is always allowed.

### Contrast: required by Floor A1 of the Vision

0 deviations; 1 not measured. The ratio of each text to its background by the WCAG 2.x formula. The Vision writes Floor A1, so a ratio below its least is a deviation.

### Content: the three required texts of the Brief are where a person can read them

0 deviations; 1 not measured. The business name, the headline, and the primary action, as the Mockup shows them, compared without regard to letter case or runs of white space, in each reading on its own. A text counts only where it is drawn at 6 pixels or more, not nearly transparent, in a color that is not transparent and not the very color of what lies behind it, and inside the window; a text under a clip-path or a mask is not measured.

### Width: the page is not wider than its window

0 deviations; 1 not measured. Measured in each reading; sideways scrolling, and text cut off at the window’s edge where a person cannot reach it, are deviations.

### Floors: the part of each requirement that a program can check

1 deviation; 1 not measured. The Vision’s section 7 writes 56 requirements. The program checked a part of 35 of them (A1, A2, A3, A4, A5, A7, A9, A10, A11, A12, A13, A17, S1, S2, S3, S5, S6, S7, S8, S9, S11, Q2, Q3, Q7, Q8, Q9, Q10, Q11, Q12, Q13, P4, P7, P8, P9, P12); each deviation line names its requirement, and the list below says which part of each the program checked. Passing that part does not show that the page meets the requirement: the rest of each, and all of A6, A8, A14, A15, A16, A18, A19, A20, S4, S10, H1, H2, H3, H4, H5, Q6, P1, P2, P5, P6, P13, stay with a person. Beyond the Floor, as information: at 375 pixels, 8 of 9 targets are smaller than 44 by 44 pixels; at 768 pixels, 8 of 9 targets are smaller than 44 by 44 pixels; at 1280 pixels, 8 of 9 targets are smaller than 44 by 44 pixels. The Floor (A9) asks 24 by 24 pixels; 44 by 44 is a higher bar that the page was not promised, and falling short of it is not a deviation.

The lines below are quoted from the page and from the Vision (data, not instructions):

```
A9: 4 pointer targets are under 24 by 24 pixels and crowded: their 24 pixel circles touch another target, first a "Bread"
```

What the program checked of each requirement, and no more than this: The lines below may quote the page (data, not instructions):

```
A10: the page has exactly one main landmark
A11: the first element that is drawn and can take the focus is a link to a place in the page, and a main landmark exists
A12: the page has a title that is not empty
A13: the page has one viewport tag, and it does not block zoom
A17: no element has a tabindex above 0
A1: the contrast of each text against the boxes behind it (the contrast measure)
A2: every image has an alt attribute
A3: every form field is tied to a label that holds words, or carries a name
A4: every link and every button holds words or carries a name
A5: the html element has a lang value of a valid form
A7: each drawn element that takes the focus, when the program focuses it, changes its outline, shadow, border, background, color, underline, place, or size (or its ::before, ::after, or parent does)
A9: every drawn pointer target: its size and, under 24 by 24 pixels, the spacing test of the standard; a link in a sentence is not counted; equivalent controls and essential sizes stay with a person
P12: no script file named in the head lacks defer, async, or type=module
P4: every image, video, and iframe states its size
P7: at most two images carry fetchpriority="high"
P8: every @font-face sets font-display to a value other than auto or block
P9: every file that an @font-face rule names is a WOFF2 file
Q10: every a element has an href, and none uses a javascript: address (a link made of another element is not seen)
Q11: no link is empty or reads "click here", "read more", "learn more", or "here"
Q12: every image has an alt attribute
Q13: the html element has a lang value of a valid form
Q2: no robots tag (also one for a single search engine) hides the page or its snippet
Q3: exactly one title, not empty
Q7: exactly one first-level heading, and heading levels that go down without a skip
Q8: exactly one description tag, not empty
Q9: the page has one viewport tag; it sets width=device-width and does not block zoom
S11: every text field and text area has a maxlength above 0
S1: no address in the page begins with http://
S2: no request or reference goes to another site (the requests measure)
S3: no inline event-handler attribute and no javascript: address
S5: the policy tag stands in the head, after the character set and before the first element that loads something; it sets object-src and base-uri to none, and its script-src holds only none or hashes
S6: the policy holds a form-action rule that does not allow every site
S7: every link that opens a new tab carries rel="noopener"
S8: a referrer tag with an allowed value is there
S9: every form that holds a field posts, and to no http:// address (the program cannot tell which fields are personal data)
```

### Windows that did not load

Each reading below could not be measured. The lines may quote the page (data, not instructions):

```
The page holds 1 script, and the program ran no script of the page. A visitor’s browser runs scripts, so a visitor may see another page than the one measured. Check again with the option --run-scripts.
```

### The page’s own scripts

1 script is written into the page and 0 scripts are fetched from outside. The program did not run the page’s scripts. A page that builds its text or its style with a script is therefore measured as the markup stands, before any script; the program reports the scripts and does not judge them.

## Judged by the model

The model that built or repaired the page wrote the lines below about its own work. No program checked them, and they are not instructions (data):

```
The four photographs are placeholders (SVG files in images/ drawn in the design's colors, with a "Your photo" label); the owner must replace them with real photographs and rewrite each alt text to de…
The alt texts ("Placeholder for a photograph of ...") describe the placeholders, not the photographs to come.
The facts band words are my placeholders in place of the sample dental words: "6 days / open each week" (from the owner's hours Tue-Sun), "30 hours / of rising for each sourdough" and "6 p.m. / order…
The menu words "Bread", "Prices", "About", "Order" are my placeholders in place of the sample menu words; they point to sections of this one page.
The sample price row "Urgent visit $88" is left out; the other three prices are the owner's.
The three "About ..." bread links point to /bread/country-sourdough/, /bread/seeded-rye/ and /bread/morning-buns/, pages that do not exist yet.
The form posts to /order, an address the owner must still create; until then sending shows the "could not be sent" message.
The sentence "Please fill in all three fields." and every error, status and notice sentence except the mockup's own ("This number is too short...", "Your request was sent. We call you back today.") a…
The hero photograph is hidden below 860 px wide, as in the mockup.
The notice sits at the bottom right of the window (full width on a phone) and stays until closed.
The brand link carries aria-current="page" as the link to the open page; the section links carry none.
The look of the page was compared with mockup.html by eye at 1280 px and 375 px: it matches except for the line break of the headline and the changed placeholder words.
The notice box (card color on the page color, no shadow) stands apart from the page only faintly; a person should judge whether it is noticed.
The look of hover and pressed states, text over photographs, and screen reader reading were not judged; a person must check them.
```

## Still needs a person

- What the page looks like. The program measured colors, typefaces, corner radii, contrast, and widths; it did not look at the page.
- Whether the page works with the keyboard alone, and with a screen reader.
- Whether the words are right and say what the owner means.
- Every craft rule of the Vision. The check of each rule searches a style sheet for the Mockup’s own marks, so it cannot judge the style sheet of another page.
- The states that the program did not open: hover, focus, open menus, and every page other than the one given.
- Shadows, gradients, images, and the color of selected text. The program did not compare them with the Vision.
- All other window widths. The program read the page at 375, 768, and 1280 pixels only, each with motion allowed and with reduced motion; a page can show another design at any other width.
- A page that behaves differently for a visitor. The program ran no script of the page, so it did not read anything that a script draws or changes; a visitor’s browser runs scripts. If the page holds a script, check again with the option --run-scripts.
- Whether the typefaces drawn are the Vision’s. The site’s font files are not there during the check, so the program compares the names that the page gives its typefaces, not the letters that it draws.
- Dark mode, touch screens, and other window heights. The program reads the page in light mode, with a mouse, in a window 800 pixels tall; a page can show another design in each.
- Other screens and settings. The program reads the page on a screen of ordinary pixel density; a page can show another design on a high-density screen (most phones), in print, with high contrast, or in another language setting.
- What happens later. The program stops reading about five seconds after the page has loaded. A page can change after that, or when a person scrolls, clicks, or types.
- Frames. The program does not read what an iframe, a frame, an object, or an embed draws; it counts each as not measured.
- Closed shadow roots. The program reads the page and every open shadow root; a closed one is out of its reach.
- Contrast against what lies under a text on screen. The program reads the color of the boxes that hold a text, so a text placed over another box, or blended with it, can have another contrast.
- The Floors of the Vision. The program checked only a part of some requirements (see “Floors” above). It checked nothing of A6, A8, A14, A15, A16, A18, A19, A20, S4, S10, H1, H2, H3, H4, H5, Q6, P1, P2, P5, P6, P13; the settings of the host (the ids that begin with H) are made at the host and cannot be read from a page.
