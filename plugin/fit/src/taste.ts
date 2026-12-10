// The taste reading's arithmetic (SPEC.md section 2.33; decision D83). It stands alone: no browser, no file system, so that unit tests
// can check every decision it makes. The browser part (taste-read.ts) reads the signals; this file decides what they mean.
//
// What the taste reading is. A model that builds a page from a loose prompt lands, run after run, on the same page: the "default
// look" of that model at that time (mode collapse; the research behind it is listed in SPEC.md section 2.33). The Fit check asks
// "does the build follow the Vision?". The taste reading asks two other questions:
//   1. Does the build show the tells of the long-standing default look (a default typeface, the stock purple, a glass blur, a row of
//      three equal cards, a centered hero, emoji used as icons, stock marketing words, soft shadows on most boxes)?
//   2. When a default-look file is given (the pages that a plain prompt built for the same Brief, sampled by
//      `/frontend-focus-fitter:fit-sample-default`), how far does the build stand from those pages?
// The reading is advice. A tell is a sign of the default, not a fault: a Vision may choose a centered hero on purpose. Nothing here
// says that a page is good; that stays with a person and with the critic rubric (plugin/fit/taste/RUBRIC.md).
import { parseRgba } from './color.ts';
import { FitError } from './vision.ts';

export type Rgb = [number, number, number];

/** What the browser part reads from the build at one window width. Every field is a count or a computed style value. */
export interface TasteSignals {
  width: number;
  /** Each first-named typeface, with how many letters of the page's own text it carries. */
  families: { family: string; chars: number }[];
  /** The computed text and background colors of the visible elements. */
  colors: string[];
  /** The computed `background-image` values that hold a gradient. */
  gradients: string[];
  /** Elements whose letters are filled with a gradient (`background-clip: text`). */
  gradientText: number;
  /** Elements that blur what lies behind them (`backdrop-filter: blur()`). */
  blur: number;
  /** Characters that a browser draws as an emoji by default. */
  emoji: number;
  /** Elements that hold exactly three boxes side by side of the same width. */
  equalRows: number;
  /** True when the first main heading is centered on a wide window. */
  heroCentered: boolean;
  /** How many of the listed stock marketing phrases the page's text holds. */
  stockWords: number;
  /** Boxes with a background or a border of at least 120 by 60 pixels, and how many of them carry a soft shadow. */
  panels: number;
  shadowed: number;
}

/** The tells, in the order of every report. */
export const TELL_IDS = ['default-typeface', 'purple-accent', 'purple-gradient', 'gradient-text', 'glass-blur', 'emoji-icons', 'three-equal-cards', 'centered-hero', 'stock-copy', 'soft-shadows'] as const;
export type TellId = (typeof TELL_IDS)[number];

export interface Tell {
  id: TellId;
  found: boolean;
  /** One fixed sentence on what the tell is. */
  sentence: string;
  /** The count behind the answer, in fixed words and numbers only. */
  evidence: string;
  /** True when the tell was found and the Vision chose it (its typeface, or a purple among its colors): it does not count against the build. */
  chosen: boolean;
}

/** What the Vision chose that a tell may name: the first family of each typeface token and the opaque colors, in lower case. */
export interface VisionChoices {
  typefaces: ReadonlySet<string>;
  colors: ReadonlySet<string>;
}

/**
 * The typefaces that models and component kits reach for when nothing else is said: the long-standing defaults. The current default
 * of a model moves (in late 2026 it was a cream page with a grotesque headline face, not Inter on white), which is why the sampler
 * exists; this list catches the older defaults that never left.
 */
const DEFAULT_TYPEFACES = ['Inter', 'Roboto', 'Open Sans', 'Lato', 'Poppins', 'Montserrat', 'Nunito', 'Raleway', 'Source Sans Pro', 'Source Sans 3', 'Space Grotesk', 'DM Sans', 'Plus Jakarta Sans', 'Manrope', 'Geist', 'Arial', 'Helvetica', 'Helvetica Neue', 'Segoe UI', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif', 'ui-sans-serif'] as const;
const DEFAULT_BY_KEY = new Map<string, string>(DEFAULT_TYPEFACES.map((name) => [name.toLowerCase(), name]));

/** The stock phrases of generated marketing text. The browser part counts how many of them the page holds (whole words, any case). */
export const STOCK_PHRASES = ['seamless', 'seamlessly', 'elevate', 'unlock', 'empower', 'revolutionize', 'cutting-edge', 'game-changer', 'game-changing', 'supercharge', 'next-level', 'effortless', 'effortlessly', 'transform your', "in today's", 'unleash', 'world-class', 'take it to the next level', 'all-in-one', 'streamline'] as const;

export const EMOJI_LEAST = 3;
export const STOCK_LEAST = 2;
export const SHADOWED_LEAST = 4;
/** Soft shadows count as a tell when at least this share of the boxes carries one. */
export const SHADOWED_SHARE = 0.5;

export function isDefaultTypeface(family: string): boolean {
  return DEFAULT_BY_KEY.has(family.trim().toLowerCase());
}

/**
 * The name of a typeface as the report may print it: only a name from the list of defaults, in the list's own spelling. A page can
 * name its typeface anything, an instruction included; the report repeats no text that the page chose.
 */
export function safeFamily(family: string | null): string | null {
  return family === null ? null : (DEFAULT_BY_KEY.get(family.trim().toLowerCase()) ?? null);
}

/** The hue (0 to 360), saturation, and lightness (0 to 1) of a color. */
function hsl([r, g, b]: Rgb): { h: number; s: number; l: number } {
  const [x, y, z] = [r / 255, g / 255, b / 255];
  const max = Math.max(x, y, z);
  const min = Math.min(x, y, z);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === x ? ((y - z) / d) % 6 : max === y ? (z - x) / d + 2 : (x - y) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return { h, s, l };
}

/**
 * True for the purples, violets, and indigos of the common component kits (for example #8b5cf6, #6366f1, #a855f7): hue 235 to 300,
 * clearly colored, neither near-black nor near-white. Blue (#3b82f6, hue 217) is not purple.
 */
export function isPurple(rgb: Rgb): boolean {
  const { h, s, l } = hsl(rgb);
  return h >= 235 && h <= 300 && s >= 0.4 && l >= 0.25 && l <= 0.82;
}

/** The colors written inside a gradient value, as a browser computes it (`rgb()` and `rgba()` forms). */
function colorsInGradient(value: string): Rgb[] {
  const out: Rgb[] = [];
  for (const match of value.matchAll(/rgba?\([^)]*\)/g)) {
    const rgba = parseRgba(match[0]);
    if (rgba && rgba.a > 0.2) out.push([rgba.r, rgba.g, rgba.b]);
  }
  return out;
}

function opaque(value: string): Rgb | null {
  const rgba = parseRgba(value);
  return rgba && rgba.a > 0.2 ? [rgba.r, rgba.g, rgba.b] : null;
}

/** The typeface that carries the most letters of the page, or null when the page has no text. */
export function mainFamily(signals: TasteSignals): string | null {
  let best: { family: string; chars: number } | null = null;
  for (const entry of signals.families) if (!best || entry.chars > best.chars) best = entry;
  return best ? best.family : null;
}

/** A count and its noun, in the singular for 1. */
const count = (n: number, noun: string, plural = `${noun}s`): string => `${String(n)} ${n === 1 ? noun : plural}`;
const one = (n: number): string => n.toFixed(1);

export function tellsOf(signals: TasteSignals): Tell[] {
  const main = mainFamily(signals);
  const gradientColors = signals.gradients.flatMap(colorsInGradient);
  const flatColors = signals.colors.map(opaque).filter((rgb): rgb is Rgb => rgb !== null);
  const purpleFlat = flatColors.filter(isPurple).length;
  const purpleGradients = signals.gradients.filter((value) => colorsInGradient(value).some(isPurple)).length;
  const purpleAny = purpleFlat + gradientColors.filter(isPurple).length;
  const shadowShare = signals.panels === 0 ? 0 : signals.shadowed / signals.panels;
  const tell = (id: TellId, found: boolean, sentence: string, evidence: string): Tell => ({ id, found, sentence, evidence, chosen: false });
  return [
    tell('default-typeface', main !== null && isDefaultTypeface(main), 'The typeface that carries the most letters is one of the long-standing defaults (Inter, Roboto, the system face, and others).', main === null ? 'the page has no text' : isDefaultTypeface(main) ? `it is ${safeFamily(main) ?? 'a listed default'}` : 'it is not on the list'),
    tell('purple-accent', purpleAny > 0, 'A color of the stock purple-to-indigo range of the component kits appears in the page.', `${count(purpleAny, 'purple color')} among the text, background, and gradient colors`),
    tell('purple-gradient', purpleGradients > 0, 'A gradient runs through purple, the most common generated hero background.', `${count(purpleGradients, 'gradient')} with a purple`),
    tell('gradient-text', signals.gradientText > 0, 'Letters are filled with a gradient.', count(signals.gradientText, 'element')),
    tell('glass-blur', signals.blur > 0, 'A box blurs what lies behind it ("glass").', count(signals.blur, 'element')),
    tell('emoji-icons', signals.emoji >= EMOJI_LEAST, `The page uses emoji as icons (${String(EMOJI_LEAST)} or more).`, count(signals.emoji, 'emoji', 'emoji')),
    tell('three-equal-cards', signals.equalRows > 0, 'A row of exactly three boxes of the same width, the stock "features" row.', count(signals.equalRows, 'row')),
    tell('centered-hero', signals.heroCentered, 'The main heading is centered on a wide window, the stock hero.', signals.heroCentered ? 'centered' : 'not centered'),
    tell('stock-copy', signals.stockWords >= STOCK_LEAST, `The text uses stock marketing words such as "seamless" or "elevate" (${String(STOCK_LEAST)} or more).`, count(signals.stockWords, 'listed phrase')),
    tell('soft-shadows', signals.shadowed >= SHADOWED_LEAST && shadowShare >= SHADOWED_SHARE, 'Most boxes carry a soft shadow.', `${String(signals.shadowed)} of ${count(signals.panels, 'box', 'boxes')}`),
  ];
}

const hexRgb = (hex: string): Rgb | null => {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  return m ? [Number.parseInt(m[1] as string, 16), Number.parseInt(m[2] as string, 16), Number.parseInt(m[3] as string, 16)] : null;
};

/**
 * Marks the found tells that the Vision chose. `main` is the typeface that carries the most letters of the page (`mainFamily`). A Vision that names Inter, or that holds a purple, chose that on purpose: the owner
 * picked it in the Studio, and the build follows it. Only the typeface tell and the two purple tells can be chosen; a glass blur or a
 * row of three equal cards is never written in a Vision's values.
 */
export function withVision(tells: readonly Tell[], vision: VisionChoices, main: string | null): Tell[] {
  const purple = [...vision.colors].some((hex) => {
    const rgb = hexRgb(hex);
    return rgb !== null && isPurple(rgb);
  });
  const typefaceChosen = main !== null && vision.typefaces.has(main.trim().toLowerCase());
  return tells.map((tell) => {
    if (!tell.found) return { ...tell, chosen: false };
    if (tell.id === 'default-typeface') return { ...tell, chosen: typefaceChosen };
    if (tell.id === 'purple-accent' || tell.id === 'purple-gradient') return { ...tell, chosen: purple };
    return { ...tell, chosen: false };
  });
}

/**
 * A phone shows roughly 550 to 750 pixels of a page before the visitor scrolls, depending on the phone and the browser's own bars.
 * A required text whose top stands within this many pixels counts as on the first screen. Information only.
 */
export const FIRST_SCREEN_PX = 600;
/** The width of the phone reading, in pixels. */
export const PHONE_WIDTH = 375;

/** Where one required text of the Brief first stands on a phone: the top of its first place, in pixels, or null when the page does not hold it. */
export interface FirstScreenText {
  text: 'business name' | 'headline' | 'primary action';
  top: number | null;
}

/** The layout vector: the first 3,000 pixels of the page at 1280 pixels, shrunk to 48 by 112 gray cells. */
export const LAYOUT_COLUMNS = 48;
export const LAYOUT_ROWS = 112;
export const LAYOUT_CELLS = LAYOUT_COLUMNS * LAYOUT_ROWS;
export const LAYOUT_HEIGHT = 3000;
/** How many of the most common colors make a page's palette. */
export const PALETTE_SIZE = 6;
/**
 * A build stands near the default look when its palette stands within this many RGB units of a sample's. In the first experiment
 * (one Brief, 2026-12-09) three plain-prompt pages stood 3.2 to 4.2 apart, two directed pages 41 to 72 from them, and unrelated
 * pages 42.7 to 119.3 apart. One Brief is thin evidence; the number is a starting point and SPEC.md section 2.33 says so.
 */
export const NEAR_PALETTE = 20;

/** The Pearson correlation of two layout vectors: 1 is the same light and dark, 0 is unrelated. A flat vector correlates 0. */
export function pearson(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length || a.length === 0) throw new FitError('Two layouts of different sizes cannot be compared.');
  const n = a.length;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < n; i++) {
    ma += a[i] as number;
    mb += b[i] as number;
  }
  ma /= n;
  mb /= n;
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  for (let i = 0; i < n; i++) {
    const x = (a[i] as number) - ma;
    const y = (b[i] as number) - mb;
    sab += x * y;
    saa += x * x;
    sbb += y * y;
  }
  return saa === 0 || sbb === 0 ? 0 : sab / Math.sqrt(saa * sbb);
}

const distance = (p: Rgb, q: Rgb): number => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
const nearestMean = (from: readonly Rgb[], to: readonly Rgb[]): number => from.reduce((sum, p) => sum + Math.min(...to.map((q) => distance(p, q))), 0) / from.length;

/** The mean distance from each color to the nearest color of the other palette, taken both ways and averaged, in RGB units. */
export function paletteDistance(p: readonly Rgb[], q: readonly Rgb[]): number {
  if (p.length === 0 || q.length === 0) throw new FitError('An empty palette cannot be compared.');
  return (nearestMean(p, q) + nearestMean(q, p)) / 2;
}

/** What the sampler keeps of one page, and what the taste reading compares. */
export interface Fingerprint {
  sha256: string;
  /** The typeface that carries the most letters, as the page names it. It is compared, never printed. */
  family: string | null;
  palette: Rgb[];
  layout: number[];
}

export const DEFAULT_LOOK_KIND = 'frontend-focus-default-look' as const;
export const SAMPLES_MAX = 20;

export interface DefaultLook {
  kind: typeof DEFAULT_LOOK_KIND;
  version: 1;
  made?: string;
  pages: Fingerprint[];
}

const isChannel = (n: unknown): boolean => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 255;

/** Reads a default-look file and refuses anything that the sampler did not write. */
export function readDefaultLook(text: string): DefaultLook {
  const refuse = (why: string): never => {
    throw new FitError(`The default-look file cannot be used: ${why}. Write it again with fit-sample-default.`);
  };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return refuse('it is not JSON');
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return refuse('it is not an object');
  const file = data as Record<string, unknown>;
  if (file['kind'] !== DEFAULT_LOOK_KIND) return refuse('its kind is wrong');
  if (file['version'] !== 1) return refuse('its version is not 1');
  const pages = file['pages'];
  if (!Array.isArray(pages) || pages.length === 0 || pages.length > SAMPLES_MAX) return refuse(`it must hold 1 to ${String(SAMPLES_MAX)} pages`);
  const read: Fingerprint[] = pages.map((page: unknown, at) => {
    const where = `page ${String(at + 1)}`;
    if (typeof page !== 'object' || page === null) return refuse(`${where} is not an object`);
    const p = page as Record<string, unknown>;
    if (typeof p['sha256'] !== 'string' || !/^[0-9a-f]{64}$/.test(p['sha256'])) return refuse(`${where} has no SHA-256 sum`);
    const family = p['family'];
    if (family !== null && (typeof family !== 'string' || family.length > 200)) return refuse(`${where} has a wrong typeface entry`);
    const palette = p['palette'];
    if (!Array.isArray(palette) || palette.length === 0 || palette.length > PALETTE_SIZE || !palette.every((c: unknown) => Array.isArray(c) && c.length === 3 && c.every(isChannel))) return refuse(`${where} has a wrong palette`);
    const layout = p['layout'];
    if (!Array.isArray(layout) || layout.length !== LAYOUT_CELLS || !layout.every((v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 255)) return refuse(`${where} has a wrong layout`);
    return { sha256: p['sha256'], family: family as string | null, palette: palette as Rgb[], layout: layout as number[] };
  });
  const made = typeof file['made'] === 'string' ? file['made'].slice(0, 40) : undefined;
  return { kind: DEFAULT_LOOK_KIND, version: 1, ...(made !== undefined ? { made } : {}), pages: read };
}

export interface DefaultComparison {
  rows: { palette: number; layout: number; sameTypeface: boolean }[];
  nearestPalette: number;
  /** The largest palette distance between two samples, or null with one sample. Above `NEAR_PALETTE`, the samples disagree. */
  spread: number | null;
  near: boolean;
}

const sameFamily = (a: string | null, b: string | null): boolean => a !== null && b !== null && a.trim().toLowerCase() === b.trim().toLowerCase();

export function compareToDefault(build: Fingerprint, look: DefaultLook): DefaultComparison {
  const rows = look.pages.map((page) => ({ palette: paletteDistance(build.palette, page.palette), layout: pearson(build.layout, page.layout), sameTypeface: sameFamily(build.family, page.family) }));
  const nearestPalette = Math.min(...rows.map((row) => row.palette));
  let spread: number | null = null;
  for (let i = 0; i < look.pages.length; i++) {
    for (let j = i + 1; j < look.pages.length; j++) {
      const d = paletteDistance((look.pages[i] as Fingerprint).palette, (look.pages[j] as Fingerprint).palette);
      spread = spread === null ? d : Math.max(spread, d);
    }
  }
  return { rows, nearestPalette, spread, near: nearestPalette <= NEAR_PALETTE };
}

export interface TasteReport {
  tells: Tell[];
  /** The main typeface as the report may print it (`safeFamily`), or null. */
  family: string | null;
  comparison: DefaultComparison | null;
  /** Fixed sentences on what could not be read. */
  failures: string[];
  sha256: string;
  /** Where the three required texts first stand at 375 pixels; null when no Vision was given. */
  firstScreen: FirstScreenText[] | null;
}


/** The report for the owner and the model: `TASTE.md`. It holds fixed sentences, counts, and numbers; no text that the page chose. */
export function tasteMarkdown(report: TasteReport): string {
  const lines: string[] = [];
  const found = report.tells.filter((t) => t.found);
  lines.push('# Taste reading', '');
  lines.push(`Build: SHA-256 \`${report.sha256}\`, read at 1280 pixels.`, '');
  lines.push('This reading is advice. It is not a judgment of quality: a page with no tell can still be dull, and a Vision may choose a tell on purpose. It changes no status of the Fit check.', '');
  lines.push('## Measured', '');
  const chosen = found.filter((t) => t.chosen).length;
  lines.push(`### Tells of the long-standing default look: ${String(found.length)} of ${String(report.tells.length)} found${chosen > 0 ? `; ${String(chosen)} of them chosen by the Vision` : ''}`, '');
  lines.push('| Tell | Found | What it is | Count |', '|---|---|---|---|');
  for (const t of report.tells) lines.push(`| ${t.id} | ${t.found ? (t.chosen ? 'yes, chosen by the Vision' : 'yes') : 'no'} | ${t.sentence} | ${t.evidence} |`);
  if (chosen > 0) lines.push('', 'A tell chosen by the Vision follows the owner\'s own Decision in the Studio. It does not count against the build.');
  lines.push('');
  lines.push(report.family !== null ? `The typeface that carries the most letters is ${report.family}.` : 'The typeface that carries the most letters is not on the list of defaults, or the page has no text. The report does not repeat a name that the page chose.', '');
  lines.push('### Distance from the default look', '');
  const c = report.comparison;
  if (c === null) {
    lines.push('No default-look file was given. The tells above catch the old defaults only; the current default of a model moves. Run `/frontend-focus-fitter:fit-sample-default` for this Brief and read again with `--default`.', '');
  } else {
    lines.push('| Sample | Palette distance (RGB units) | Layout correlation | Same main typeface |', '|---|---|---|---|');
    c.rows.forEach((row, at) => lines.push(`| ${String(at + 1)} | ${one(row.palette)} | ${row.layout.toFixed(2)} | ${row.sameTypeface ? 'yes' : 'no'} |`));
    lines.push('');
    lines.push(c.near ? `The build stands near the default look: its palette is ${one(c.nearestPalette)} RGB units from the nearest sample, within ${String(NEAR_PALETTE)}. A plain prompt would have given much the same colors.` : `The build stands away from the default look: its palette is ${one(c.nearestPalette)} RGB units from the nearest sample, more than ${String(NEAR_PALETTE)}.`);
    if (c.spread !== null && c.spread > NEAR_PALETTE) lines.push(`The samples themselves stand up to ${one(c.spread)} RGB units apart, so the model has no tight default for this Brief, and this distance says less.`);
    else if (c.spread === null) lines.push('The file holds one sample only, so nobody can tell whether the model keeps to one look. Sample at least three pages.');
    lines.push('Layout correlation is information only: in the first experiment it caught the shared structure only partly, because sections stood in other orders.', '');
  }
  lines.push("### The customer's first screen (375 pixels)", '');
  if (report.firstScreen === null) {
    lines.push('Give the Vision with --vision to read where the business name, the headline, and the primary action first stand on a phone.', '');
  } else {
    lines.push(`A phone shows roughly 550 to 750 pixels before the visitor scrolls; this reading counts the first ${String(FIRST_SCREEN_PX)} pixels. In the first experiment a blind judge preferred the plain page for the customer in 6 of 6 pairs, so a directed page must still put its action where a hurried customer sees it. Information only.`, '');
    lines.push('| Required text | Top (pixels) | On the first screen |', '|---|---|---|');
    for (const f of report.firstScreen) lines.push(`| ${f.text} | ${f.top === null ? 'not found' : String(f.top)} | ${f.top !== null && f.top < FIRST_SCREEN_PX ? 'yes' : 'no'} |`);
    lines.push('');
  }
  if (report.failures.length > 0) {
    lines.push('## Not measured', '');
    for (const f of report.failures) lines.push(`- ${f}`);
    lines.push('');
  }
  lines.push('## Still needs a person', '');
  lines.push('- Whether the page is good: concept, hierarchy, composition, color, imagery, craft, and whether a customer finds the promise, the price, and the action at once. The critic rubric (`plugin/fit/taste/RUBRIC.md`) structures a model\'s review; a model\'s taste agrees with designers little better than chance in published studies, so a person decides.');
  lines.push('- Whether a found tell was chosen on purpose by the Vision.');
  lines.push('- The tells at the phone width: the taste reading counts the tells at 1280 pixels only; the Fit check and the look read 375 and 768.');
  lines.push('');
  return lines.join('\n');
}
