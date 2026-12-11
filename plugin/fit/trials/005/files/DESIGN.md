---
version: alpha
name: "Frontend Focus design 69214a8e"
description: "One design from Frontend Focus Studio. VISION.md is the instruction; tokens.css holds every value."
colors:
  primary: "#f27700"
  on-primary: "#160d07"
  secondary: "#f27700"
  on-secondary: "#160d07"
  background: "#fffaec"
  surface: "#ffffff"
  surface-muted: "#f7f0dd"
  card: "#f7f0dd"
  text: "#181000"
  text-muted: "#61573b"
  link: "#ae5300"
  button: "#f27700"
  on-button: "#160d07"
  border: "rgb(24 16 0 / 0.148)"
  border-strong: "#766d53"
  focus: "#db6a00"
typography:
  display:
    fontFamily: "DM Sans Variable"
    fontSize: 3.1149rem
    fontWeight: 500
    lineHeight: 1.12
    letterSpacing: -0.015em
  headline-md:
    fontFamily: "DM Sans Variable"
    fontSize: 2.0258rem
    fontWeight: 500
    lineHeight: 1.12
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: "DM Sans Variable"
    fontSize: 1.6337rem
    fontWeight: 500
    lineHeight: 1.12
    letterSpacing: -0.015em
  body-lg:
    fontFamily: "DM Sans Variable"
    fontSize: 1.3175rem
    fontWeight: 400
    lineHeight: 1.55
  body-md:
    fontFamily: "DM Sans Variable"
    fontSize: 1.0625rem
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: "DM Sans Variable"
    fontSize: 0.9456rem
    fontWeight: 400
    lineHeight: 1.55
  label-sm:
    fontFamily: "DM Sans Variable"
    fontSize: 0.8287rem
    fontWeight: 400
    lineHeight: 1.55
rounded:
  sm: "1px"
  md: "2px"
  lg: "3px"
spacing:
  space-1: 0.3125rem
  space-2: 0.625rem
  space-3: 0.9375rem
  space-4: 1.25rem
  space-6: 1.875rem
  space-8: 2.5rem
  space-12: 3.75rem
  space-16: 5rem
  page-max: 68rem
components:
  button-primary:
    backgroundColor: "{colors.button}"
    textColor: "{colors.on-button}"
    rounded: "{rounded.md}"
    height: 2.75rem
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    height: 2.75rem
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
  page-muted-text:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text-muted}"
  link:
    backgroundColor: "{colors.background}"
    textColor: "{colors.link}"
  band:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text}"
  badge-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  badge-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
---

# The design, in the DESIGN.md format

## Overview

A light page with one main color and a plain background. This file is one file of a Vision from Frontend Focus Studio. `VISION.md` is the instruction and decides where two files differ; `tokens.css` holds every value of the design, also those that this format has no place for; `mockup.html` is the reference page.

Fingerprint of the design values: `69214a8e`. Every file of this Vision carries the same eight characters; where one differs, the files do not belong together.

## Colors

The page is light. The colors below are written as the reference page draws them.

- **Primary (#f27700):** the one color that people remember. Use it where the Step “Amount of color” puts it: one color on buttons and highlights (Buttons and highlights use the main color; one band of the page carries a soft tint).
- **Background (#fffaec) and text (#181000):** the page and its reading text. Muted text is #61573b.
- **Button (#f27700) with its label (#160d07):** the main button. The Studio measured this pair.
- **Link (#ae5300):** links in running text, always underlined.
- **Borders:** rgb(24 16 0 / 0.148) for quiet lines; #766d53 for the edge of a form field.

## Typography

Headings are set in DM Sans Variable, reading text in DM Sans Variable. `FONTS.md` says how to ship them. The largest headline grows with the window; this file gives its largest size, and `tokens.css` holds the exact rule under `--text-display`.

## Layout

The page is at most 68rem wide. Spacing follows the named steps in `tokens.css` (`--space-1` to `--space-32`); use no spacing that is not one of them.

- Menu: name left, links right (One row: the business name on the left, the links on the right).
- First screen: text and photo side by side (Text on the left, a large photograph on the right).
- List of services: alternating photo and text (Each service gets a photo and text side by side; sides alternate down the page).

## Elevation & Depth

Boxes stand apart from the page like this: darker boxes with a light top edge (Boxes are a deeper tone with a faint top highlight, like a pressed panel). The exact shadows and edges are in `tokens.css` (`--card-shadow`, `--card-border`); this format has no place for a shadow.

## Shapes

Buttons and fields are rounded by 2px, boxes by 3px, small marks by 1px. A field of several lines inside a box is never rounder than the box.

## Components

- **Main button:** the button color with its label color, 2.75rem tall at least, rounded as above. On press and on focus it behaves as section 4 of `VISION.md` says.
- **Field:** the surface color, the strong border, the same rounding and least height as the button.
- **Card:** the card color, rounded as a box.

## Do's and Don'ts

- Do use the names in `tokens.css`; do not write a raw color, size, or spacing into a component.
- Do build to match `mockup.html`, and compare your page with it before you report.
- Don't load a font, a script, or a style sheet from another site.
- Don't mark anything by color alone: a link is underlined, and an error has a mark and words.
- Don't drift toward “Deep blue” or “Bright blue” or “Blue-green (teal)” or “Dark green” or “Bright green” or “Golden yellow” or “Red-orange” or “Deep red” or “Pink-red (magenta)” or “Dark purple” or “Blue-purple (violet)” or “Near-black (no color)” on “Main color”: the owner saw them and chose otherwise.
