// The component sheet: the parts of a website or app that the Mockup does not draw, each with its states, in exact terms.
//
// Why it exists. The Mockup is one home page. A built site also has dialogs, tabs, menus, check boxes, tables, messages after
// an action, and pages that are empty, loading, or broken. Left without a rule, an AI coding tool invents each of these, and
// it invents the states that nobody looks at first (disabled, invalid, loading, expanded) least carefully. A map of every
// configurable element of a page (the owner's book "Frontend Everything", Exhibit 1, 2026-12-11) found 32 of 64 components
// and 13 of 22 states untouched by Focus. Decision D84 adds this sheet to close that gap.
//
// What a record holds. `element` names the native HTML to use, because a native element brings keyboard use and a name for
// screen readers without extra code. `states` gives one exact instruction per state, built from the design's own values
// (`tokens.css`), so that every state stays inside the design. `keys` says what the keyboard does. `floors` names the Floor
// requirements (section 7 of VISION.md) that the part must meet.
//
// How strong it is, said plainly. Every record is the judgment of the assistant that wrote it, drawn from the common
// practice of the HTML standard and the WAI-ARIA Authoring Practices as that assistant knows them; no source was read again
// for this file, and no person has reviewed it. So each record is graded "expert opinion". No program yet checks a built
// page against this sheet; the Fit check reads none of it.

import type { DesignParams } from '../params.js';
import type { Evidence, SourceRef } from './types.js';

type Values = Readonly<Record<string, string>>;

export interface ComponentState {
  /** The state's name in plain words, for example "Pressed". */
  name: string;
  /** What the AI coding tool must draw or do in this state, in exact terms. */
  instruction: (params: DesignParams, tokens: Values) => string;
}

export interface ComponentRecord {
  id: string;
  /** The part's plain name. */
  name: string;
  /** What it is and when a page needs it, in plain words. */
  what: string;
  /** The native HTML to build it from. */
  element: string;
  states: readonly ComponentState[];
  /** What the keyboard does with it. */
  keys: string;
  /** Floor requirements (VISION.md section 7) that the part must meet. */
  floors: readonly string[];
  evidence: Evidence;
  sources: SourceRef[];
  /** The date the record was written, as YYYY-MM-DD. No person has reviewed it. */
  reviewed: string;
}

const WRITTEN = '2026-12-11';
const SOURCE: SourceRef = {
  text: 'The assistant that wrote this sheet drew it from the common practice of the HTML standard and the WAI-ARIA Authoring Practices, as it knows them, after Exhibit 1 of the owner’s book “Frontend Everything” found these parts missing. No source was read again for it.',
  basis: 'builder',
};
const still = (p: DesignParams): boolean => p.motion === 'none';

// States that many parts share. Each names the token that it draws with.
const REST = (what: string): ComponentState => ({ name: 'At rest', instruction: () => what });
const HOVER = (what: string): ComponentState => ({
  name: 'Under the pointer',
  instruction: (p) => `${what} Put the rule inside \`@media (hover: hover) and (pointer: fine)\`${still(p) ? ', and change it at once: this design has no movement' : ', with a transition of `--dur-fast` and `--ease-out` on the properties that change'}.`,
});
const FOCUS: ComponentState = {
  name: 'In use from the keyboard',
  instruction: () => 'Draw `:focus-visible` with `outline: var(--focus-w) solid var(--focus); outline-offset: 2px` (on a text field: offset 0). Never remove the outline without a replacement, and never let a sticky part cover it.',
};
const DISABLED = (what: string): ComponentState => ({
  name: 'Not available',
  instruction: () => `${what} Say in text near it why it is not available and what makes it available. Prefer \`aria-disabled="true"\` over the \`disabled\` attribute where a person must still reach it with the keyboard to learn why. Never rely on lower opacity alone: keep its words at 4.5 to 1 or better against \`--bg\`.`,
});

export const COMPONENTS: readonly ComponentRecord[] = [
  {
    id: 'button',
    name: 'Button',
    what: 'A control that does something on this page: sends a form, opens a dialog, saves. A control that goes to another page is a link, not a button.',
    element: '`<button type="button">`, or `type="submit"` inside a form',
    states: [
      REST('Main button: fill `--btn-bg`, label `--btn-color`, edge `--btn-border`, shadow `--btn-shadow`, corners `--radius-control`, height at least `--target-min`. A second button: no fill, label `--accent-text`, edge `--border-strong`. One main button per screen.'),
      HOVER('Fill `--btn-bg-hover`, shadow `--btn-shadow-hover`, lift `--hover-lift`.'),
      FOCUS,
      { name: 'Pressed', instruction: (p) => (still(p) ? 'Keep its size: this design has no movement. Darken the fill as under the pointer.' : 'On `:active`, `transform: scale(var(--press-scale))`, with a transition of `--dur-fast`.') },
      DISABLED('Fill `--surface-2`, label `--text-muted`, no shadow, `cursor: not-allowed`.'),
      { name: 'Working', instruction: () => 'While its action runs, keep its width and height, show a small turning mark or the words “Sending…” beside the label, set `aria-busy="true"` on the button, and refuse a second press until the first ends, so that nothing is sent or charged twice.' },
    ],
    keys: 'Enter and Space press it. Tab reaches it in the order of the page.',
    floors: ['A4', 'A7', 'A8', 'A9'],
    evidence: 'expert-opinion', sources: [SOURCE], reviewed: WRITTEN,
  },
  {
    id: 'link',
    name: 'Link',
    what: 'Words that go to another page or place. Its words say where it goes.',
    element: '`<a href="…">` with a real address',
    states: [
      REST('Color `--accent-text`, underlined with `text-underline-offset: 0.22em; text-decoration-thickness: 0.07em` inside running text. A link in a menu may drop the underline when its place makes it plain that it is a link.'),
      HOVER('Underline at full strength (`text-decoration-color: currentColor`).'),
      FOCUS,
      { name: 'The current page', instruction: () => 'In a menu, mark the link to the page that is open with `aria-current="page"` and the color `--text` plus a mark that is not color alone (a line under it or heavier letters).' },
      { name: 'Opens a new tab', instruction: () => 'Avoid it. Where it is needed, add `rel="noopener noreferrer"` and say “(opens in a new tab)” in its words or in a visually hidden text.' },
    ],
    keys: 'Enter follows it.',
    floors: ['A4', 'A16', 'Q10', 'Q11', 'S7'],
    evidence: 'expert-opinion', sources: [SOURCE], reviewed: WRITTEN,
  },
  {
    id: 'text-field',
    name: 'Text field',
    what: 'A box where a person types one line: a name, an e-mail address, a telephone number.',
    element: '`<label for>` plus `<input>` with the matching `type`, `autocomplete`, and `maxlength`',
    states: [
      REST('Visible label above the field, never only a placeholder. Field: background `--surface`, edge `--control-border-w` solid `--border-strong`, corners `--radius-control`, height at least `--target-min`, typed text at least 16 px (`--text-base`) so that phones do not zoom. Help text under the label in `--text-muted`, tied with `aria-describedby`.'),
      HOVER('Edge `--text-muted`.'),
      { name: 'In use', instruction: () => 'On `:focus-visible`: outline `--focus-w` solid `--focus` with offset 0, plus a soft halo `box-shadow: 0 0 0 4px color-mix(in oklch, var(--focus) 22%, transparent)`.' },
      { name: 'Wrong or missing answer', instruction: () => 'After the person leaves the field or sends the form, never while they type: `aria-invalid="true"`, edge in an error color that stands 3 to 1 from `--surface`, and a message in words under the field that says what is wrong and how to fix it, tied with `aria-describedby`. The message carries a mark (an icon or the word “Error”) as well as color.' },
      DISABLED('Background `--surface-2`, text `--text-muted`.'),
      { name: 'Read only', instruction: () => 'Use `readonly`, not `disabled`, for a value that a person may read and copy but not change. Keep it in the keyboard order.' },
    ],
    keys: 'Tab reaches it. Typing fills it. The browser may fill it from saved details through `autocomplete`.',
    floors: ['A3', 'A6', 'A16', 'A20', 'S10', 'S11'],
    evidence: 'expert-opinion', sources: [SOURCE], reviewed: WRITTEN,
  },
  {
    id: 'text-area',
    name: 'Box for a longer message',
    what: 'A box where a person types several lines.',
    element: '`<label for>` plus `<textarea>` with `maxlength` and `rows`',
    states: [
      REST('As the text field, with at least 4 lines of room, `resize: vertical`, and corners `min(var(--radius-control), var(--radius-surface))`. Show how many characters are left near the limit, in words that a screen reader announces politely.'),
      FOCUS,
      { name: 'Wrong or missing answer', instruction: () => 'As the text field.' },
    ],
    keys: 'Tab reaches it. Enter starts a new line; it never sends the form.',
    floors: ['A3', 'A6', 'S11'],
    evidence: 'expert-opinion', sources: [SOURCE], reviewed: WRITTEN,
  },
  {
    id: 'select',
    name: 'List to choose from',
    what: 'A closed list that opens to show choices. Use it for a long list; for two to five short choices, show them as round choice buttons instead.',
    element: '`<label for>` plus a native `<select>`',
    states: [
      REST('As the text field: same height, edge, corners, and text size. Draw the arrow with the browser’s own control or a background picture in `--text-muted`; set `accent-color: var(--accent)`.'),
      FOCUS,
      DISABLED('As the text field.'),
    ],
    keys: 'Arrow keys change the choice; typing a letter jumps to it. Do not build a list of your own from `div` elements.',
    floors: ['A3', 'A8'],
    evidence: 'expert-opinion', sources: [SOURCE], reviewed: WRITTEN,
  },
  {
    id: 'checkbox',
    name: 'Check box',
    what: 'A yes-or-no choice that takes effect when the form is sent, or one of several choices that may all be picked.',
    element: '`<input type="checkbox">` inside its `<label>`',
    states: [
      REST('Box of 20 to 24 px with an edge of `--border-strong`; the whole label is part of the target, at least 24 by 24 px. `accent-color: var(--accent)`.'),
      { name: 'Checked', instruction: () => 'Fill `--accent` with a tick in `--on-accent`. The tick shows the state; color alone does not.' },
      { name: 'Partly checked', instruction: () => 'For a box that stands for a group of which some are checked: set the `indeterminate` property in script and draw a bar instead of a tick.' },
      FOCUS,
      DISABLED('Edge and label in `--text-muted`.'),
    ],
    keys: 'Space checks and unchecks it.',
    floors: ['A3', 'A6', 'A9'],
    evidence: 'expert-opinion', sources: [SOURCE], reviewed: WRITTEN,
  },
  {
    id: 'radio-group',
    name: 'Round choice buttons',
    what: 'A small set of choices of which exactly one is picked.',
    element: '`<fieldset>` with a `<legend>`, and `<input type="radio">` inside each `<label>`, all with one `name`',
    states: [
      REST('Circles of 20 to 24 px with an edge of `--border-strong`; the label is part of the target. `accent-color: var(--accent)`. Pick no choice in advance unless one is the safe common answer.'),
      { name: 'Picked', instruction: () => 'A filled dot in `--accent` inside the circle.' },
      FOCUS,
    ],
    keys: 'Tab enters the group once; the arrow keys move between choices and pick them.',
    floors: ['A3', 'A6', 'A9', 'A10'],
    evidence: 'expert-opinion', sources: [SOURCE], reviewed: WRITTEN,
  },
  {
    id: 'switch',
    name: 'On-off switch',
    what: 'A setting that takes effect at once, without a Send button, like a light switch.',
    element: '`<button role="switch" aria-checked>` or `<input type="checkbox" role="switch">`, with a visible label',
    states: [
      REST('Track at least 44 by 24 px in `--surface-2` with an edge of `--border-strong`; knob in `--surface`. The words “On” and “Off”, or the label, say the state; position and color alone do not.'),
      { name: 'On', instruction: (p) => `Track \`--accent\`, knob moved to the end${still(p) ? ' at once' : ' over `--dur-fast`'}; \`aria-checked="true"\`.` },
      FOCUS,
    ],
    keys: 'Space switches it.',
    floors: ['A4', 'A6', 'A9', 'A19'],
    evidence: 'expert-opinion', sources: [SOURCE], reviewed: WRITTEN,
  },
  {
    id: 'dialog',
    name: 'Dialog box',
    what: 'A box over the page that asks for an answer before the person goes on: “Cancel your visit?”. Use one only for a decision that cannot wait; an undo after the action is kinder than a question before it.',
    element: 'native `<dialog>` opened with `showModal()`, with a heading tied by `aria-labelledby`',
    states: [
      REST('Box: background `--card-bg`, corners `--radius-surface`, shadow `--card-shadow`, width up to about 32rem and the full width less `--space-4` on a phone. Behind it: the page darkened by `::backdrop`. The safe choice is the main button only when the action is safe; for a loss, the button that keeps things as they are comes first.'),
      { name: 'Opening', instruction: (p) => (still(p) ? 'Appear at once.' : 'Fade in and rise 4 px over `--dur`, with `--ease-out`; nothing under `prefers-reduced-motion: reduce`.') + ' Move the keyboard into the dialog: to its first field, or to its least harmful button.' },
      { name: 'Closing', instruction: () => 'Escape, the Close button, and each answer close it. Return the keyboard to the control that opened it.' },
    ],
    keys: 'Tab stays inside the dialog while it is open; Escape closes it.',
    floors: ['A4', 'A7', 'A8', 'A19'],
    evidence: 'expert-opinion', sources: [SOURCE], reviewed: WRITTEN,
  },
  {
    id: 'disclosure',
    name: 'Section that opens and closes',
    what: 'A heading that shows or hides the text under it: questions and answers, a menu on a phone, a sub-menu.',
    element: '`<details>` and `<summary>`, or a `<button aria-expanded aria-controls>` that shows the part it controls',
    states: [
      REST('The control shows its state with a turning arrow or a plus and minus, and with `aria-expanded`. The whole heading row is the target, at least `--target-min` tall.'),
      { name: 'Open', instruction: (p) => `\`aria-expanded="true"\`; the arrow turns${still(p) ? ' at once' : ' over `--dur-fast`'}. A sub-menu opens on a click or the Enter key, not under the pointer alone, and stays open while the pointer crosses the gap to it.` },
      FOCUS,
    ],
    keys: 'Enter and Space open and close it. Escape closes an open menu and returns the keyboard to its button.',
    floors: ['A4', 'A8', 'A19'],
    evidence: 'expert-opinion', sources: [SOURCE], reviewed: WRITTEN,
  },
  {
    id: 'tabs',
    name: 'Tabs',
    what: 'A row of labels that switch which panel shows in the same place. Use them for parallel content that a person compares; never to hide the next step of a task.',
    element: '`role="tablist"` with `role="tab"` buttons and `role="tabpanel"` panels, each tied by `aria-controls` and `aria-labelledby`',
    states: [
      REST('Labels in `--text-muted` on a line of `--border`.'),
      { name: 'Picked', instruction: () => 'Label in `--text` with a bar of 2 to 3 px in `--accent` under it; `aria-selected="true"`. The bar, not color alone, marks it.' },
      FOCUS,
    ],
    keys: 'Tab reaches the picked tab once; the left and right arrow keys move between tabs; Tab then goes into the panel.',
    floors: ['A8', 'A16', 'A19'],
    evidence: 'expert-opinion', sources: [SOURCE], reviewed: WRITTEN,
  },
  {
    id: 'tooltip',
    name: 'Tooltip',
    what: 'A short explanation beside a word or a small picture. It never holds anything a person needs in order to act.',
    element: 'a `<button>` that names the term, with the explanation tied by `aria-describedby`; or the `popover` attribute',
    states: [
      REST('Hidden. A small mark (an “i” or a question mark) of at least 24 by 24 px shows that an explanation exists.'),
      { name: 'Shown', instruction: () => 'Appears on pointer rest, on keyboard reach, and on a tap. Box `--text` on `--surface` with edge `--border-strong`, `--text-sm`, corners `--radius-small`. The pointer can move onto it without it closing; it stays until the pointer or the keyboard leaves, or Escape closes it.' },
    ],
    keys: 'Reaching the mark with Tab shows it; Escape hides it.',
    floors: ['A4', 'A8'],
    evidence: 'expert-opinion', sources: [SOURCE], reviewed: WRITTEN,
  },
  {
    id: 'status-message',
    name: 'Message after an action',
    what: 'A short message that confirms what happened: “Your request was sent.” It may stand in place or float at the edge of the screen.',
    element: 'a container with `role="status"` that exists before the message arrives (an urgent error: `role="alert"`)',
    states: [
      REST('Box `--card-bg`, corners `--radius-surface`, shadow `--card-shadow`, text `--text`, with a Close button. On a phone it sits above the browser’s own bar and never covers the control in use.'),
      { name: 'Appearing', instruction: (p) => (still(p) ? 'Appear at once.' : 'Fade in over `--dur`.') + ' Put the words into the container that already exists, so that a screen reader reads them without moving the keyboard.' },
      { name: 'Leaving', instruction: () => 'Stays until closed, or at least as long as a slow reader needs (about 5 seconds plus 1 second per 10 words); it stays while the pointer or the keyboard is on it. A message that offers an action (“Undo”) stays until closed.' },
    ],
    keys: 'The Close button closes it; the keyboard never moves to it by itself.',
    floors: ['A7', 'A18', 'A19'],
    evidence: 'expert-opinion', sources: [SOURCE], reviewed: WRITTEN,
  },
  {
    id: 'table',
    name: 'Table of figures',
    what: 'Rows and columns that people compare: prices, opening hours, a list of orders.',
    element: '`<table>` with `<caption>`, `<th scope="col">` and, where rows have names, `<th scope="row">`',
    states: [
      REST('Header row in `--text` on `--surface-2`; lines `--border`; figures right-aligned with `font-variant-numeric: tabular-nums`; prices never break inside. On a narrow screen the table scrolls sideways inside its own box (`overflow-x: auto`, `tabindex="0"`, and a name), and the page itself never does.'),
      { name: 'Sorted', instruction: () => 'A column that the person sorted carries `aria-sort` and an arrow beside its heading.' },
      { name: 'Empty', instruction: () => 'One row that says in words why the table is empty and what to do next.' },
    ],
    keys: 'Tab reaches the scrolling box; the arrow keys scroll it.',
    floors: ['A10', 'A14'],
    evidence: 'expert-opinion', sources: [SOURCE], reviewed: WRITTEN,
  },
  {
    id: 'card',
    name: 'Box of related content',
    what: 'A box that groups a title, a few lines, and an action: one service, one product, one article.',
    element: '`<article>` or `<li>` with a heading, inside a list of boxes',
    states: [
      REST('Background `--card-bg`, edge `--card-border-w` solid `--card-border`, shadow `--card-shadow`, corners `--radius-surface`, inner space `--space-6`.'),
      HOVER('Where the whole box is a link: shadow one step stronger and lift `--hover-lift`; the heading’s link carries the name, and a `::after` that covers the box makes the box the target.'),
      FOCUS,
    ],
    keys: 'One stop for the keyboard per box: its one link.',
    floors: ['A4', 'A10'],
    evidence: 'expert-opinion', sources: [SOURCE], reviewed: WRITTEN,
  },
  {
    id: 'page-states',
    name: 'A screen that is loading, empty, or broken',
    what: 'Every screen that shows data has three more faces: while the data comes, when there is none, and when it failed. Each needs words of its own.',
    element: 'the screen’s own markup, with `aria-busy` while it loads and a `role="status"` container for the outcome',
    states: [
      { name: 'Loading', instruction: (p) => `Grey shapes of the coming layout in \`--surface-2\`${still(p) ? '' : ', with a slow shimmer that stops under `prefers-reduced-motion: reduce`'}; they keep the final size so that nothing jumps when the data arrives. After 10 seconds, say in words that it is taking longer than usual.` },
      { name: 'Empty', instruction: () => 'A sentence that says why nothing is here, and the one next action as a button. No picture without words.' },
      { name: 'Failed', instruction: () => 'Say what failed in plain words, keep whatever the person typed, and offer “Try again”. Never show a code or a stack trace alone.' },
      { name: 'Saving', instruction: () => 'Show one of five states in words: not saved, saving, saved (with the time), could not save (with “Try again”), or changed elsewhere. Never say “Saved” before the server confirms it.' },
    ],
    keys: 'The keyboard stays where it was while the screen changes; the outcome is announced through the status container.',
    floors: ['P2'],
    evidence: 'expert-opinion', sources: [SOURCE], reviewed: WRITTEN,
  },
];

export const findComponent = (id: string): ComponentRecord | undefined => COMPONENTS.find((c) => c.id === id);

/** The component sheet as Markdown lines, for VISION.md. */
export function componentLines(params: DesignParams, tokens: Values, written: ReadonlySet<string>): string[] {
  const out: string[] = [];
  for (const [index, c] of COMPONENTS.entries()) {
    out.push(`### 9.${String(index + 1)} ${c.name}`, '', c.what, '', `- Build it from: ${c.element}.`);
    for (const state of c.states) out.push(`- ${state.name}: ${state.instruction(params, tokens)}`);
    out.push(`- Keyboard: ${c.keys}`);
    // Only requirements that this very file writes are named: the Floor for people with disabilities is written only under
    // "Fix for me" (decision D13), and a name without its requirement would send the reader looking for nothing.
    const floors = c.floors.filter((id) => written.has(id));
    if (floors.length > 0) out.push(`- Floor requirements that it must meet (section 7): ${floors.join(', ')}.`);
    out.push('');
  }
  return out;
}
