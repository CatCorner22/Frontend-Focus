# The critic rubric of the taste reading

This file is the "senior designer" pass of the taste loop (SPEC.md section 2.33; decision D83). The command `/frontend-focus-fitter:fit-critique` reads it and follows it. It exists because a model that only builds never looks at its page with a designer's eye; one round of critique and repair moved the pages of the first experiment (2026-12-09) away from the default look and removed visible defects.

What it cannot do, said first: in published studies a model's judgment of design agrees with designers little better than chance (DesignPref: 57.7 percent for GPT-5, against 62.4 percent between designers themselves; WebDevJudge: about 70 percent for the best model, against 84.6 percent between people). A rubric raises that agreement, and it does not make the model a designer. Every score here is the model's judgment, and a person decides.

## What the critic receives

- The pictures of the build: `look/build-1280-*.png` and `look/build-375-*.png` from the look (`fit-look`).
- The Vision (`VISION.md`), which states the design the page was meant to follow.
- The measured reports: `RECEIPT.md` (the Fit check), `look/LOOK.md` (the look), and `taste/TASTE.md` (the taste reading).

## Scores

Score each criterion from 1 to 5. A 5 is work that a senior designer would put in a portfolio; a 3 is a competent template; a 1 is broken or generic. Give one sentence of reasons per score that names what you see in a picture, not an adjective.

1. **Concept.** The page expresses one specific idea about this business. Another business could not use it by changing the name.
2. **Typographic hierarchy.** There is one obvious first read, a clear second, then the body. The steps in size are decisive.
3. **Composition and grid.** Edges align firmly; any asymmetry is intended; dense and open areas alternate in a rhythm; nothing floats.
4. **Color.** One dominant color, one sharp accent, used with restraint. The texts stand comfortably against their grounds.
5. **Imagery and signature.** The imagery looks made for this page, and one detail is memorable.
6. **Craft details.** Prices and numbers align; buttons and links look pressable; spacing is consistent; nothing is cramped at 375 pixels.
7. **The customer's task.** A first-time visitor finds what is offered, what it costs, and the primary action within five seconds, on a phone as on a wide screen.
8. **Fidelity.** The page follows the Vision. List each departure.

## The two readers

The first experiment found a tension: a blind judge picked the directed page as the designer's choice in 6 of 6 pairs and the plain page as the customer's choice in 6 of 6 pairs. Say both, kept apart:

- **Designer's reading:** criteria 1 to 6 and 8.
- **Customer's reading:** criterion 7, scored as a hurried customer on a phone would experience the page. A page that wins the designer and loses the customer has not won.

## Repairs

List at most 6 repairs, ordered by their effect on what a visitor sees. Each repair names the element, what is wrong in what you can see in a picture, and the exact change in values (sizes in pixels, colors as hex, the property and its new value), not in adjectives. Do not ask for a new section, new facts, or photographs: the Brief and the Vision decide those. A repair must not undo a choice that the Vision states.

## The last line

Finish with `Overall: N/40` and one sentence on what separates this page from the work of a top human designer. Do not say that the page is good, finished, or meets any standard.
