---
version: alpha
name: "Frontend Focus design ede4b20f"
description: "One design from Frontend Focus Studio. VISION.md is the instruction; tokens.css holds every value."
colors:
  primary: "#f27700"
  on-primary: "#160d07"
  secondary: "#f27700"
  on-secondary: "#160d07"
  background: "#f5fdf6"
  surface: "#ffffff"
  surface-muted: "#e9f3eb"
  card: "#ffffff"
  text: "#08140a"
  text-muted: "#4d5c50"
  link: "#b85800"
  button: "#f27700"
  on-button: "#160d07"
  border: "rgb(8 20 10 / 0.149)"
  border-strong: "#637166"
  focus: "#e57000"
typography:
  display:
    fontFamily: "Literata Variable"
    fontSize: 4.177rem
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: -0.02em
  headline-md:
    fontFamily: "Literata Variable"
    fontSize: 2.4716rem
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: -0.02em
  headline-sm:
    fontFamily: "Literata Variable"
    fontSize: 1.9013rem
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: -0.02em
  body-lg:
    fontFamily: "Instrument Sans Variable"
    fontSize: 1.4625rem
    fontWeight: 400
    lineHeight: 1.6
  body-md:
    fontFamily: "Instrument Sans Variable"
    fontSize: 1.125rem
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: "Instrument Sans Variable"
    fontSize: 1.0012rem
    fontWeight: 400
    lineHeight: 1.6
  label-sm:
    fontFamily: "Instrument Sans Variable"
    fontSize: 0.8775rem
    fontWeight: 400
    lineHeight: 1.6
rounded:
  sm: "3px"
  md: "6px"
  lg: "9px"
spacing:
  space-1: 0.28rem
  space-2: 0.56rem
  space-3: 0.84rem
  space-4: 1.12rem
  space-6: 1.68rem
  space-8: 2.24rem
  space-12: 3.36rem
  space-16: 4.48rem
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

A light page with one main color and a fine film-grain texture. This file is one file of a Vision from Frontend Focus Studio. `VISION.md` is the instruction and decides where two files differ; `tokens.css` holds every value of the design, also those that this format has no place for; `mockup.html` is the reference page.

Fingerprint of the design values: `ede4b20f`. Every file of this Vision carries the same eight characters; where one differs, the files do not belong together.

## Colors

The page is light. The colors below are written as the reference page draws them.

- **Primary (#f27700):** the one color that people remember. Use it where the Step “Amount of color” puts it: one color on buttons and highlights (Buttons and highlights use the main color; one band of the page carries a soft tint).
- **Background (#f5fdf6) and text (#08140a):** the page and its reading text. Muted text is #4d5c50.
- **Button (#f27700) with its label (#160d07):** the main button. The Studio measured this pair.
- **Link (#b85800):** links in running text, always underlined.
- **Borders:** rgb(8 20 10 / 0.149) for quiet lines; #637166 for the edge of a form field.

## Typography

Headings are set in Literata Variable, reading text in Instrument Sans Variable. `FONTS.md` says how to ship them. The largest headline grows with the window; this file gives its largest size, and `tokens.css` holds the exact rule under `--text-display`.

## Layout

The page is at most 68rem wide. Spacing follows the named steps in `tokens.css` (`--space-1` to `--space-32`); use no spacing that is not one of them.

- Menu: name left, links right (One row: the business name on the left, the links on the right).
- First screen: headline left (Headline, short paragraph, and buttons, aligned to the left edge).
- List of services: numbered list beside a fixed title (The section title stays fixed on the left while a numbered list scrolls on the right).

## Elevation & Depth

Boxes stand apart from the page like this: thin outlines (Thin outlines; no shadows). The exact shadows and edges are in `tokens.css` (`--card-shadow`, `--card-border`); this format has no place for a shadow.

## Shapes

Buttons and fields are rounded by 6px, boxes by 9px, small marks by 3px. A field of several lines inside a box is never rounder than the box.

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
