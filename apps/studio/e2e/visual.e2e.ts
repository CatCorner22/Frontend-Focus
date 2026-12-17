// Visual tests of the Mockup (the M3 exit test and decision D8). They render the Mockup in a real browser and check three things:
// 1. Every Option of a Step looks different from its sibling Options (a card that changes nothing would make "1 or 2?" meaningless).
// 2. One variable: a Step that changes paint only (color, finish) moves no element by even one pixel.
// 3. No look changes by accident: each curated Direction is compared with a stored picture.
//    After a deliberate change of look, store new pictures with `npm run visual:update` and review them before committing.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_PARAMS, DIRECTIONS, FONTS, ITEM_LIMITS, LIST_LIMITS, NAV_WORD_MAX, SAMPLE_CONTENT, STEPS, TEXT_LIMITS,
  addContentItem, canAddContentItem, canRemoveContentItem, deriveTokens, removeContentItem, renderSmallBusiness, resolvePatch, setContentItem, setContentText, setNavWord,
  type ContentList, type ContentTextKey, type DesignParams, type FontId, type MockupFocus, type SiteContent,
} from '@refraction/core';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const baselineDir = fileURLToPath(new URL('./baselines/', import.meta.url));
const UPDATE = process.env['UPDATE_BASELINES'] === '1';

// The same font files that the Studio bundles, read from the installed packages.
const FONT_FILES: Partial<Record<FontId, string>> = {
  'bricolage-grotesque': 'bricolage-grotesque', 'dm-sans': 'dm-sans', fraunces: 'fraunces', 'instrument-sans': 'instrument-sans', inter: 'inter', 'jetbrains-mono': 'jetbrains-mono',
  manrope: 'manrope', newsreader: 'newsreader', outfit: 'outfit', playfair: 'playfair', 'public-sans': 'public-sans', literata: 'literata', 'space-grotesk': 'space-grotesk',
};
const fontCache = new Map<FontId, string>();
function fontFace(id: FontId): string {
  const hit = fontCache.get(id);
  if (hit !== undefined) return hit;
  const name = FONT_FILES[id];
  let css = '';
  if (name) {
    // Playfair ships with its size axis, as in the Studio (apps/studio/src/fonts.ts).
    const file = require.resolve(`@fontsource-variable/${name}/files/${name}-latin-${name === 'playfair' ? 'opsz' : 'wght'}-normal.woff2`);
    const family = FONTS[id].stack.split(',')[0]!.replace(/"/g, '').trim();
    css = `@font-face{font-family:"${family}";src:url("data:font/woff2;base64,${readFileSync(file).toString('base64')}") format("woff2");font-weight:100 900;font-style:normal}`;
  }
  fontCache.set(id, css);
  return css;
}

function mockup(params: DesignParams, focus: MockupFocus, content: SiteContent = SAMPLE_CONTENT): string {
  const fonts: FontId[] = [params.fontHeading, params.fontBody, ...(params.numerals === 'mono' ? (['jetbrains-mono'] as FontId[]) : [])];
  return renderSmallBusiness({ params, tokens: deriveTokens(params, 'advise').css, content, focus, still: true, links: 'inert', fontFaceCss: [...new Set(fonts)].map(fontFace).join('\n') });
}

// A machine whose installed browser is older than this Playwright version names its browser here; CI sets nothing.
const LOCAL_BROWSER = process.env['PW_CHROMIUM'] ? { executablePath: process.env['PW_CHROMIUM'] } : {};
let browser: Browser;
let page: Page;
beforeAll(async () => {
  // Pin how the browser draws text, so that the same picture comes out on every machine. By default the browser takes font "hinting" from the
  // machine's own settings; with hinting on, it also rounds each letter's width to whole pixels, so lines wrap at different words (CI runs 11 and 27).
  browser = await chromium.launch({ ...LOCAL_BROWSER, args: ['--font-render-hinting=none', '--disable-lcd-text'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  page = await context.newPage();
});
afterAll(async () => {
  await browser.close();
});

async function show(html: string): Promise<void> {
  await page.setContent(html, { waitUntil: 'load' });
  // Load every declared typeface before any picture or measurement. Waiting for `document.fonts.ready` alone is not enough:
  // a browser starts to load a typeface only when it first lays the page out, so a slow machine could take the picture too early.
  await page.evaluate(async () => {
    await Promise.all([...document.fonts].map((face) => face.load()));
    await document.fonts.ready;
  });
}
const shot = async (html: string): Promise<Buffer> => {
  await show(html);
  return page.screenshot({ type: 'png' });
};
/** The position and size of every element, to a tenth of a pixel. */
const geometry = async (html: string): Promise<string[]> => {
  await show(html);
  return page.evaluate(() =>
    [...document.querySelectorAll('body *')].map((el) => {
      const r = el.getBoundingClientRect();
      return `${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).split(' ')[0] : ''} ${r.x.toFixed(1)},${r.y.toFixed(1)} ${r.width.toFixed(1)}x${r.height.toFixed(1)}`;
    }),
  );
};

/** Two designs to try every Option on: the plain start, and a dark, decorated Direction. */
const BASES: { label: string; params: DesignParams }[] = [
  { label: 'plain start', params: DEFAULT_PARAMS },
  { label: 'Midnight Aurora', params: DIRECTIONS.find((d) => d.id === 'midnight-aurora')!.params },
];

/** Options that cannot differ in a still picture, with the reason. The Studio tells the owner the same thing on these cards. */
const STILL_TWINS: Record<string, string> = {
  motion: 'Motion shows only while the page moves; the three stills are identical by design.',
};
/** Steps that change paint only: nothing may move. */
const PAINT_ONLY = ['neutral', 'accent', 'color-strategy', 'theme', 'contrast', 'atmosphere', 'button-finish', 'display-treatment', 'radius'];

describe('Mockup: every Option shows (M3 exit test)', () => {
  for (const step of STEPS) {
    it(`"${step.name}": each Option looks different from the others`, async () => {
      if (STILL_TWINS[step.id]) {
        // The exception is real: the stills are in fact identical, so the note on the card is true.
        const first = await shot(mockup({ ...DEFAULT_PARAMS, ...resolvePatch(step.options[0]!, DEFAULT_PARAMS) }, step.focus));
        for (const option of step.options.slice(1)) expect((await shot(mockup({ ...DEFAULT_PARAMS, ...resolvePatch(option, DEFAULT_PARAMS) }, step.focus))).equals(first), `${option.id} differs in a still after all: remove the exception`).toBe(true);
        expect(step.thumb?.note, 'the card must say that a still cannot show the difference').toBeTruthy();
        return;
      }
      for (const base of BASES) {
        const seen = new Map<string, string>();
        for (const option of step.options) {
          const params = { ...base.params, ...resolvePatch(option, base.params) };
          // Each Option is judged where the Studio shows it: at its own region when it has one, and also at the Step's region.
          const picture = Buffer.concat([await shot(mockup(params, option.focus ?? step.focus)), await shot(mockup(params, step.focus))]).toString('base64');
          const twin = seen.get(picture);
          expect(twin, `on the ${base.label}, "${option.label}" looks exactly like "${twin}"`).toBeUndefined();
          seen.set(picture, option.label);
        }
      }
    });
  }
});

describe('Mockup: one variable per Step, measured in the browser', () => {
  for (const id of PAINT_ONLY) {
    it(`"${id}" changes paint only: no element moves or changes size`, async () => {
      const step = STEPS.find((s) => s.id === id)!;
      for (const base of BASES) {
        for (const focus of ['top', 'services', 'contact'] as const) {
          const reference = await geometry(mockup({ ...base.params, ...resolvePatch(step.options[0]!, base.params) }, focus));
          for (const option of step.options.slice(1)) {
            const now = await geometry(mockup({ ...base.params, ...resolvePatch(option, base.params) }, focus));
            const moved = now.filter((line, i) => line !== reference[i]);
            expect(moved.slice(0, 3), `on the ${base.label}, region ${focus}: "${option.label}" moved ${moved.length} of ${now.length} elements`).toEqual([]);
          }
        }
      }
    });
  }
});

describe('Mockup: targets and structure in the browser', () => {
  it('gives every link, button, and field a target of at least 24 by 24 pixels, at phone and desktop widths', async () => {
    for (const viewport of [{ width: 375, height: 800 }, { width: 1280, height: 800 }]) {
      await page.setViewportSize(viewport);
      for (const params of [DEFAULT_PARAMS, ...['midnight-aurora', 'control-room', 'sticker-pop', 'quiet-luxury'].map((id) => DIRECTIONS.find((d) => d.id === id)!.params)]) {
        await show(mockup(params, 'top'));
        const small = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>('a, button, input, textarea')]
            .filter((el) => el.getClientRects().length > 0 && !el.classList.contains('skip'))
            .map((el) => ({ el: `${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 30)}"`, w: el.getBoundingClientRect().width, h: el.getBoundingClientRect().height }))
            .filter((t) => t.w < 24 || t.h < 24)
            .map((t) => `${t.el} ${t.w.toFixed(0)}x${t.h.toFixed(0)}`),
        );
        expect(small, `${viewport.width} px wide`).toEqual([]);
      }
    }
    await page.setViewportSize({ width: 1280, height: 800 });
  });
});

describe('Mockup: fits a phone, and keeps the headline the largest text (campaign 4, findings F-5 and F-6)', () => {
  /** Every design that the sliders and the Options of the two type Steps can reach from a starting design, one change at a time, plus both slider ends at once. */
  /** The Steps whose Options change how wide the page's parts are: sizes, capitals, the first screen, the sections, the top bar, the special touch. */
  const WIDTH_STEPS = ['size-scale', 'heading-treatment', 'hero', 'emphasis', 'sections', 'nav', 'signature'];
  it('names Steps that exist', () => {
    for (const id of WIDTH_STEPS) expect(STEPS.some((step) => step.id === id), id).toBe(true);
  });

  function reachable(base: DesignParams, steps = WIDTH_STEPS): { label: string; params: DesignParams }[] {
    const out: { label: string; params: DesignParams }[] = [{ label: 'as it is', params: base }];
    const low: Record<string, number> = {};
    const high: Record<string, number> = {};
    for (const step of STEPS) {
      for (const tunable of step.tunables ?? []) {
        low[tunable.key] = tunable.min;
        high[tunable.key] = tunable.max;
      }
      if (steps.includes(step.id)) {
        for (const option of step.options) out.push({ label: `Option “${option.label}”`, params: { ...base, ...resolvePatch(option, base) } });
      }
    }
    out.push({ label: 'every slider at its lowest', params: { ...base, ...low } as DesignParams }, { label: 'every slider at its highest', params: { ...base, ...high } as DesignParams });
    return out;
  }

  it('never makes the page wider than a phone, whatever the Direction, the type Options, or the slider ends', async () => {
    await page.setViewportSize({ width: 375, height: 800 });
    const wide: string[] = [];
    for (const direction of [{ name: 'plain start', params: DEFAULT_PARAMS }, ...DIRECTIONS]) {
      for (const design of reachable(direction.params)) {
        await show(mockup(design.params, 'top'));
        const report = await page.evaluate(() => {
          const limit = document.documentElement.clientWidth;
          if (document.documentElement.scrollWidth <= limit) return null;
          const culprits = [...document.querySelectorAll<HTMLElement>('body *')]
            .filter((el) => el.getClientRects().length > 0 && el.getBoundingClientRect().right > limit + 0.5 && !el.classList.contains('skip'))
            .slice(0, 4)
            .map((el) => `${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).split(' ')[0] : ''}→${Math.round(el.getBoundingClientRect().right)}`);
          return `${document.documentElement.scrollWidth} px (${culprits.join(', ')})`;
        });
        if (report) wide.push(`${direction.name}, ${design.label}: ${report}`);
      }
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    expect(wide).toEqual([]);
    // The time limit grows with the Catalog: this test draws every start with every width-changing Option (about 1,400 pages
    // with 38 Directions). Alone it takes about 140 seconds on the builder's machine; inside a full run it once passed the
    // earlier limit of 240 seconds (2026-11-15). The limit is a budget for the machine, not part of what the test asserts.
  }, 480_000);

  /**
   * The owner's content at the ends of what the Brief allows (SPEC.md section 2.7): the fewest items with every optional
   * text empty; the most items with every text at its limit; and one long word without a break in every place that takes one.
   */
  function briefCases(): [string, SiteContent][] {
    type Holder = { content: SiteContent };
    const lists: ContentList[] = ['services', 'facts', 'fees'];
    const texts = Object.keys(TEXT_LIMITS) as ContentTextKey[];
    const words = (max: number): string => 'Clear words about the work that we do for you. '.repeat(20).slice(0, max).trim();
    const fields = (list: ContentList): [string, number][] => Object.entries(ITEM_LIMITS[list]);

    let fewest: Holder = { content: SAMPLE_CONTENT };
    for (const key of texts) fewest = setContentText(fewest, key, '');
    for (const list of lists) while (canRemoveContentItem(fewest, list)) fewest = removeContentItem(fewest, list, 0);

    let most: Holder = { content: SAMPLE_CONTENT };
    for (const key of texts) most = setContentText(most, key, key === 'headlineEmphasis' ? 'Clear words' : words(TEXT_LIMITS[key]));
    for (const list of lists) {
      while (canAddContentItem(most, list)) most = addContentItem(most, list);
      most.content[list].forEach((_, index) => { for (const [field, max] of fields(list)) most = setContentItem(most, list, index, field as never, list === 'fees' && field === 'price' ? '$1,234,567.00/yr' : list === 'facts' && field === 'value' ? '1,234,567 km' : words(max)); });
    }
    most.content.nav.forEach((_, index) => { most = setNavWord(most, index, words(NAV_WORD_MAX)); });

    const word = 'Rechtsschutzversicherungsgesellschaftenverband';
    let long: Holder = { content: SAMPLE_CONTENT };
    for (const key of ['business', 'headline', 'tag', 'lede', 'primaryAction', 'secondaryAction', 'phone', 'servicesTitle', 'feesTitle', 'aboutTitle', 'promise', 'contactTitle', 'address', 'hours', 'footerNote'] as ContentTextKey[]) long = setContentText(long, key, word);
    for (const list of lists) for (const [field] of fields(list)) long = setContentItem(long, list, 0, field as never, word);
    long.content.nav.forEach((_, index) => { long = setNavWord(long, index, word); });

    expect(fewest.content.services).toHaveLength(LIST_LIMITS.services.min);
    expect(most.content.services).toHaveLength(LIST_LIMITS.services.max);
    return [['the fewest items and no optional text', fewest.content], ['the most items and every text at its limit', most.content], ['one long word everywhere', long.content]];
  }

  it('holds the owner’s content at the ends of what the Brief allows, on every Direction, at phone and desktop width: no page wider than its window, and the headline the largest text', async () => {
    const faults: string[] = [];
    const cases = briefCases();
    for (const width of [375, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      for (const direction of [{ name: 'plain start', params: DEFAULT_PARAMS }, ...DIRECTIONS]) {
        for (const [label, content] of cases) {
          await show(mockup(direction.params, 'top', content));
          const report = await page.evaluate(() => {
            const limit = document.documentElement.clientWidth;
            const out: string[] = [];
            if (document.documentElement.scrollWidth > limit) {
              const culprits = [...document.querySelectorAll<HTMLElement>('body *')]
                .filter((el) => el.getClientRects().length > 0 && el.getBoundingClientRect().right > limit + 0.5 && !el.classList.contains('skip'))
                .slice(0, 4)
                .map((el) => `${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).split(' ')[0] : ''}→${Math.round(el.getBoundingClientRect().right)}`);
              out.push(`wider than its window: ${document.documentElement.scrollWidth} px (${culprits.join(', ')})`);
            }
            const size = (el: Element): number => parseFloat(getComputedStyle(el).fontSize);
            const headline = document.querySelector('h1');
            // As in the test of the headline below: the headline stands above the reading text and above every section heading.
            // A figure of the facts may be larger; two Directions draw it so on purpose.
            const shown = [...document.querySelectorAll<HTMLElement>('h2, h3, p')].filter((el) => el.getClientRects().length > 0);
            const larger = headline ? shown.filter((el) => size(el) > size(headline) + 0.5).slice(0, 2).map((el) => `${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).split(' ')[0] : ''} at ${size(el)} px over ${size(headline)} px`) : ['no headline'];
            if (larger.length > 0) out.push(`the headline is not the largest text: ${larger.join(', ')}`);
            return out.length > 0 ? out.join('; ') : null;
          });
          if (report) faults.push(`${String(width)} px, ${direction.name}, ${label}: ${report}`);
        }
      }
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    expect(faults).toEqual([]);
    // 39 starts, 3 contents, 2 widths: 234 pages. The limit is a budget for the machine, not part of what the test asserts.
  }, 240_000);

  it('fits the window at other widths as well: a small phone, the width at which two columns begin, and wider (code review of 2026-11-13, finding "tokens 4")', async () => {
    const wide: string[] = [];
    for (const width of [320, 860, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      for (const direction of [{ name: 'plain start', params: DEFAULT_PARAMS }, ...DIRECTIONS]) {
        // Four designs for each start: as it is, both slider ends, and the Catalog's largest type Option. One region is
        // enough: the page holds the same parts whichever region is on show.
        const designs = reachable(direction.params, ['size-scale']).filter((design) => !design.label.startsWith('Option') || design.label.includes('Very large'));
        for (const design of designs) {
          for (const focus of ['top'] as const) {
            await show(mockup(design.params, focus));
            const over = await page.evaluate(() => {
              const limit = document.documentElement.clientWidth;
              const by = document.documentElement.scrollWidth - limit;
              if (by <= 0) return null;
              const culprits = [...document.querySelectorAll<HTMLElement>('body *')]
                .filter((el) => el.getClientRects().length > 0 && el.getBoundingClientRect().right > limit + 0.5 && !el.classList.contains('skip'))
                .slice(0, 3)
                .map((el) => `${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).split(' ')[0] : ''}`);
              return `${by} px too wide (${culprits.join(', ')})`;
            });
            if (over) wide.push(`${direction.name}, ${design.label}, ${width} px, region "${focus}": ${over}`);
          }
        }
      }
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    expect(wide).toEqual([]);
  }, 600_000);

  it('shows the telephone number in the contact part on a phone, whatever the menu (code review of 2026-11-13, finding "tokens 1")', async () => {
    await page.setViewportSize({ width: 375, height: 800 });
    const nav = STEPS.find((step) => step.id === 'nav')!;
    for (const base of [DEFAULT_PARAMS, ...['midnight-aurora', 'galactic-goth'].map((id) => DIRECTIONS.find((d) => d.id === id)!.params)]) {
      for (const option of nav.options) {
        await show(mockup({ ...base, ...resolvePatch(option, base) }, 'contact'));
        const shown = await page.evaluate(() => {
          const phone = document.querySelector<HTMLElement>('address .phone');
          return phone !== null && phone.getClientRects().length > 0 && (phone.textContent ?? '').trim().length > 0;
        });
        expect(shown, `menu “${option.label}”`).toBe(true);
      }
    }
    await page.setViewportSize({ width: 1280, height: 800 });
  });

  it('keeps each figure of the facts band on one line, and gives the quoted promise room to read, on every Direction at phone and desktop widths (the builder’s look of 2026-11-15)', async () => {
    const faults: string[] = [];
    for (const viewport of [{ width: 375, height: 800 }, { width: 1280, height: 800 }]) {
      await page.setViewportSize(viewport);
      for (const d of DIRECTIONS) {
        await show(mockup(d.params, 'top'));
        const found = await page.evaluate(() => {
          const out: string[] = [];
          // A figure such as "45 min" that breaks into two lines reads as two facts.
          for (const figure of document.querySelectorAll<HTMLElement>('.facts .fact-list dt')) {
            const lineHeight = parseFloat(getComputedStyle(figure).lineHeight) || parseFloat(getComputedStyle(figure).fontSize) * 1.2;
            if (figure.getBoundingClientRect().height > lineHeight * 1.5) out.push(`the figure “${figure.textContent}” takes more than one line`);
          }
          // The promise is one sentence in heading letters. On the three Directions with a narrow page it stood in a box so
          // narrow that it broke into six to eight short lines; elsewhere it takes three or four.
          const promise = document.querySelector<HTMLElement>('.promise p');
          if (promise) {
            const lines = Math.round(promise.getBoundingClientRect().height / parseFloat(getComputedStyle(promise).lineHeight));
            if (lines > 5) out.push(`the promise breaks into ${lines} lines`);
          }
          return out;
        });
        for (const fault of found) faults.push(`${d.id} at ${viewport.width} px: ${fault}`);
      }
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    expect(faults).toEqual([]);
  }, 240_000);

  it('gives the price list the full width of a narrow page in the two-column list of services, so that no item breaks into two lines', async () => {
    const d = DIRECTIONS.find((x) => x.params.contentWidth === 'narrow' && x.params.sections === 'ledger')!;
    await show(mockup(d.params, 'top'));
    const lines = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.fees th')].map((th) => Math.round(th.getBoundingClientRect().height / parseFloat(getComputedStyle(th).lineHeight))));
    expect(lines.length).toBeGreaterThan(0);
    // Each row is one line of text, plus its padding (under one further line).
    expect(Math.max(...lines), d.id).toBeLessThan(3);
    const widths = await page.evaluate(() => ({ fees: document.querySelector<HTMLElement>('.fees')!.getBoundingClientRect().width, list: document.querySelector<HTMLElement>('.service-list')!.getBoundingClientRect().width }));
    expect(widths.fees, d.id).toBeGreaterThan(widths.list);
  });

  it('keeps the main headline the largest text: above the reading text and above every section heading, at phone, tablet, and desktop widths', async () => {
    const small: string[] = [];
    for (const viewport of [{ width: 375, height: 800 }, { width: 768, height: 900 }, { width: 1280, height: 800 }]) {
      await page.setViewportSize(viewport);
      for (const direction of [{ name: 'plain start', params: DEFAULT_PARAMS }, ...DIRECTIONS]) {
        for (const design of reachable(direction.params, ['size-scale', 'heading-treatment', 'hero', 'emphasis'])) {
          // A size does not depend on the font file, so this test draws the page without its fonts, which is several times faster.
          await page.setContent(renderSmallBusiness({ params: design.params, tokens: deriveTokens(design.params, 'advise').css, content: SAMPLE_CONTENT, focus: 'top', still: true, links: 'inert' }), { waitUntil: 'domcontentloaded' });
          const sizes = await page.evaluate(() => {
            const size = (el: Element): number => parseFloat(getComputedStyle(el).fontSize);
            return { h1: size(document.querySelector('.hero h1')!), text: size(document.querySelector('.lede')!), heading: Math.max(...[...document.querySelectorAll('h2, h3')].map(size)) };
          });
          const where = `${direction.name}, ${design.label}, ${viewport.width} px`;
          if (sizes.h1 < sizes.text * 1.1) small.push(`${where}: headline ${sizes.h1.toFixed(1)} px, reading text ${sizes.text.toFixed(1)} px`);
          // Campaign 4, finding F-13: on three Directions the headline (26 px) stood below the section headings (32 px) on a phone.
          if (sizes.h1 < sizes.heading * 1.1) small.push(`${where}: headline ${sizes.h1.toFixed(1)} px, largest section heading ${sizes.heading.toFixed(1)} px`);
        }
      }
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    expect(small).toEqual([]);
  }, 600_000);
});

describe('Mockup: no look changes by accident (decision D8)', () => {
  /** Shrink a screenshot to a small picture inside the browser, and return it as a PNG. Small pictures forgive one-pixel differences in text rendering. */
  const shrink = async (png: Buffer): Promise<Buffer> => {
    const dataUrl = await page.evaluate(async (source) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 200;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(image, 0, 0, 320, 200);
      return canvas.toDataURL('image/png');
    }, `data:image/png;base64,${png.toString('base64')}`);
    return Buffer.from(dataUrl.split(',')[1]!, 'base64');
  };
  /**
   * How far apart two small pictures are: the mean difference per color channel (0 to 255), the share of pixels that differ
   * clearly, and `tile`: the most clearly different pixels in any one square of 20 by 20 pixels. The first two measure the whole
   * picture, so a change in one small place hides in them: one changed line of small text in the contact part passed them in 38
   * of 39 Directions (finding VT-01). The third measures the place where a change is most concentrated.
   */
  const difference = (a: Buffer, b: Buffer): Promise<{ mean: number; share: number; tile: number }> =>
    page.evaluate(async ([one, two]) => {
      const load = async (source: string): Promise<Uint8ClampedArray> => {
        const image = new Image();
        image.src = source;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 200;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(image, 0, 0);
        return ctx.getImageData(0, 0, 320, 200).data;
      };
      const [x, y] = [await load(one!), await load(two!)];
      let total = 0;
      let clear = 0;
      const tiles = new Array<number>(16 * 10).fill(0);
      for (let i = 0; i < x.length; i += 4) {
        const d = (Math.abs(x[i]! - y[i]!) + Math.abs(x[i + 1]! - y[i + 1]!) + Math.abs(x[i + 2]! - y[i + 2]!)) / 3;
        total += d;
        if (d > 24) {
          clear++;
          const pixel = i / 4;
          tiles[Math.floor(pixel / 320 / 20) * 16 + Math.floor((pixel % 320) / 20)]!++;
        }
      }
      return { mean: total / (x.length / 4), share: clear / (x.length / 4), tile: Math.max(...tiles) };
    }, [`data:image/png;base64,${a.toString('base64')}`, `data:image/png;base64,${b.toString('base64')}`]);

  /**
   * At most this many clearly different pixels in one square of 20 by 20 (finding VT-01). The smallest real change measured, the
   * phone hint of decision D91 in the contact part, reached 8 to 178 such pixels in its densest square; all 117 stored pictures,
   * drawn again on the same machine, stayed under 5 in two full runs (measured on 2026-12-11; see PROGRESS.md).
   */
  const TILE_LIMIT = 5;

  for (const direction of [{ id: 'plain-start', params: DEFAULT_PARAMS }, ...DIRECTIONS]) {
    // Three parts of the page: the top, the services, and the contact part. The services part was added after a review found
    // that no stored picture showed it (code review of 2026-11-13, finding "gaps 2").
    for (const focus of ['top', 'services', 'contact'] as const) {
      it(`${direction.id}, region "${focus}" matches its stored picture`, async () => {
        const current = await shrink(await shot(mockup(direction.params, focus)));
        const file = `${baselineDir}${direction.id}-${focus}.png`;
        if (UPDATE || !existsSync(file)) {
          expect(UPDATE, `no stored picture for ${direction.id}-${focus}; run "npm run visual:update" and review the new picture`).toBe(true);
          mkdirSync(baselineDir, { recursive: true });
          writeFileSync(file, current);
          return;
        }
        const { mean, share, tile } = await difference(readFileSync(file), current);
        expect(mean, `mean difference per channel ${mean.toFixed(2)}; share of clearly different pixels ${(share * 100).toFixed(2)}%`).toBeLessThan(1.5);
        expect(share).toBeLessThan(0.012);
        expect(tile, `${String(tile)} clearly different pixels in one square of 20 by 20`).toBeLessThan(TILE_LIMIT);
      });
    }
  }

  /**
   * A second measure beside the pictures. A shrunk picture forgives small local changes: the review found that 46 of 192
   * one-Option changes stayed under the picture test's limits, for example square corners in place of round ones. This test
   * reads the browser's own computed values (corner rounding, lines, shadows, colors, sizes, letter styles) for the main parts
   * of the page and compares them with stored values, exactly. A changed value fails until someone stores it on purpose.
   */
  const PARTS: Record<string, string> = {
    page: 'body', topBar: '.site-header', brand: '.brand', headline: '.hero h1', openingText: '.lede', button: '.btn-primary',
    band: '.facts', sectionHeading: '.section-head h2', box: '.service', boxHeading: '.service h3', field: '.field input', promise: '.promise',
  };
  const VALUES: string[] = ['color', 'backgroundColor', 'backgroundImage', 'borderTopLeftRadius', 'borderTopWidth', 'borderTopStyle', 'borderTopColor', 'boxShadow', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'textTransform', 'paddingTop', 'paddingLeft'];
  const stylesFile = `${baselineDir}styles.json`;
  const measureStyles = async (params: DesignParams): Promise<Record<string, Record<string, string> | null>> => {
    await show(mockup(params, 'top'));
    return page.evaluate(([parts, values]) => {
      const out: Record<string, Record<string, string> | null> = {};
      for (const [name, selector] of Object.entries(parts as Record<string, string>)) {
        const el = document.querySelector(selector);
        if (!el) {
          out[name] = null;
          continue;
        }
        const style = getComputedStyle(el);
        out[name] = Object.fromEntries((values as string[]).map((value) => [value, String((style as unknown as Record<string, string>)[value])]));
      }
      return out;
    }, [PARTS, VALUES] as [Record<string, string>, string[]]);
  };

  it('keeps the measured style of the main parts of every Direction: corners, lines, shadows, colors, sizes, letters', async () => {
    const current: Record<string, Record<string, Record<string, string> | null>> = {};
    for (const direction of [{ id: 'plain-start', params: DEFAULT_PARAMS }, ...DIRECTIONS]) current[direction.id] = await measureStyles(direction.params);
    if (UPDATE || !existsSync(stylesFile)) {
      expect(UPDATE, 'no stored styles; run "npm run visual:update" and review the new file').toBe(true);
      writeFileSync(stylesFile, `${JSON.stringify(current, null, 1)}\n`);
      return;
    }
    const stored = JSON.parse(readFileSync(stylesFile, 'utf8')) as typeof current;
    expect(Object.keys(current).sort()).toEqual(Object.keys(stored).sort());
    for (const id of Object.keys(current)) expect(current[id], `the measured style of “${id}” changed; if that is intended, run "npm run visual:update" and review the difference`).toEqual(stored[id]);
  });

  it('would notice square corners in place of round ones, which the pictures alone would let pass', async () => {
    const round = DIRECTIONS.find((d) => d.params.radius > 6 && d.params.radius < 999)!;
    const before = await measureStyles(round.params);
    const after = await measureStyles({ ...round.params, radius: 0 });
    expect(after['button']!['borderTopLeftRadius']).not.toBe(before['button']!['borderTopLeftRadius']);
    expect(after).not.toEqual(before);
  });

  it('would notice a changed look: one Direction against another fails the comparison', async () => {
    const a = await shrink(await shot(mockup(DIRECTIONS[0]!.params, 'top')));
    // A change of one Step is enough to fail: the same Direction with a different opening layout.
    const b = await shrink(await shot(mockup({ ...DIRECTIONS[0]!.params, hero: 'text-left' }, 'top')));
    const { mean, share } = await difference(a, b);
    expect(mean > 1.5 || share > 0.012).toBe(true);
  });

  it('would notice one changed line of small text, which the whole-picture measures let pass (finding VT-01)', async () => {
    const page1 = mockup(DEFAULT_PARAMS, 'contact');
    const hint = 'We call you back during our opening hours.';
    expect(page1.split(hint)).toHaveLength(2);
    const a = await shrink(await shot(page1));
    const b = await shrink(await shot(page1.replace(hint, 'We call on working days between 8 and 5.')));
    const { mean, share, tile } = await difference(a, b);
    // The old measures alone would pass this change; the square measure does not.
    expect(mean < 1.5 && share < 0.012).toBe(true);
    expect(tile).toBeGreaterThanOrEqual(TILE_LIMIT);
  });
});

describe('Contrast: what the browser itself draws (finding T3-01)', () => {
  it('draws every color pair that the Studio calls passing at or above its requirement, measured from pixels in the browser', async () => {
    // The Studio writes each measured color to the page as six hexadecimal digits. This test hands those same texts to the
    // browser, lets the browser paint them (a see-through color over its background included), reads the pixels back, and
    // measures the contrast from the pixels. It measures the page, where the unit tests measure a model of the page.
    let seed = 20261113;
    const rand = (): number => {
      seed = (seed + 0x6d2b79f5) | 0;
      let v = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
      return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
    };
    const designs: { label: string; params: DesignParams }[] = [{ label: 'plain start', params: DEFAULT_PARAMS }, ...DIRECTIONS.map((d) => ({ label: d.id, params: d.params }))];
    for (let i = 0; i < 400; i++) {
      let params: DesignParams = i % 3 === 0 ? DEFAULT_PARAMS : DIRECTIONS[Math.floor(rand() * DIRECTIONS.length)]!.params;
      for (const step of STEPS) {
        params = { ...params, ...resolvePatch(step.options[Math.floor(rand() * step.options.length)]!, params) };
        for (const tunable of step.tunables ?? []) {
          const roll = rand();
          if (roll < 0.5) params = { ...params, [tunable.key]: roll < 0.1 ? tunable.min : roll < 0.2 ? tunable.max : tunable.min + Math.round((rand() * (tunable.max - tunable.min)) / tunable.step) * tunable.step };
        }
      }
      designs.push({ label: `random design ${i}`, params });
    }
    interface Job { label: string; fg: string; bg: string; ground: string; alpha: number; wash: boolean; required: number; passes: boolean }
    const jobs: Job[] = [];
    for (const design of designs) {
      for (const profile of ['advise', 'enforce'] as const) {
        const tokens = deriveTokens(design.params, profile);
        for (const pair of tokens.pairs) {
          jobs.push({ label: `${design.label} (${profile}): ${pair.id}`, fg: tokens.css[pair.fgToken]!, bg: tokens.css[pair.bgToken]!, ground: tokens.css['--hero-bg']!, alpha: pair.alpha, wash: pair.kind === 'wash', required: pair.required, passes: pair.passes });
        }
      }
    }
    // Every color handed to the browser is six hexadecimal digits: nothing is left for the browser to convert.
    for (const job of jobs) for (const color of [job.fg, job.bg, job.ground]) expect(color, job.label).toMatch(/^#[0-9a-f]{6}$/);
    const result = await page.evaluate((list) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      const paint = (layers: [string, number][]): [number, number, number] => {
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, 1, 1);
        for (const [color, alpha] of layers) {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, 1, 1);
        }
        const pixel = ctx.getImageData(0, 0, 1, 1).data;
        return [pixel[0]!, pixel[1]!, pixel[2]!];
      };
      const luminance = (rgb: [number, number, number]): number => {
        const linear = (step: number): number => (step / 255 <= 0.04045 ? step / 255 / 12.92 : ((step / 255 + 0.055) / 1.055) ** 2.4);
        return 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2]);
      };
      const contrast = (a: [number, number, number], b: [number, number, number]): number => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);
      const short: string[] = [];
      let passing = 0;
      for (const job of list) {
        // A wash: solid text over a see-through layer on the first screen. Otherwise: a color, possibly see-through, over its background.
        const drawn = job.wash ? contrast(paint([[job.fg, 1]]), paint([[job.ground, 1], [job.bg, job.alpha]])) : contrast(paint([[job.bg, 1], [job.fg, job.alpha]]), paint([[job.bg, 1]]));
        if (job.passes) {
          passing++;
          if (drawn < job.required) short.push(`${job.label}: the browser draws ${drawn.toFixed(4)} to 1, the requirement is ${job.required}`);
        }
      }
      return { short, passing };
    }, jobs);
    expect(result.short.slice(0, 5)).toEqual([]);
    expect(result.passing).toBeGreaterThan(10000);
  }, 120000);
});

// The customer's first screen (SPEC.md section 2.35): a phone shows roughly 550 to 750 pixels before the visitor scrolls. The taste
// reading of 2026-12-10 found the trial project's main button at 697 pixels on a phone 375 pixels wide, below the first screen.
describe('The first screen on a phone', () => {
  const FIRST_SCREEN = 600;
  const designs = [{ label: 'plain start', params: DEFAULT_PARAMS }, ...DIRECTIONS.map((d) => ({ label: d.id, params: d.params }))];

  it('puts the main button of the start and of every Direction within the first 600 pixels at 375 pixels wide', async () => {
    await page.setViewportSize({ width: 375, height: 667 });
    const late: string[] = [];
    try {
      for (const design of designs) {
        await show(mockup(design.params, 'top'));
        const top = await page.evaluate(() => {
          // The first place where the main button is drawn: the hero, or the top bar of a design that carries it there too.
          const tops = [...document.querySelectorAll<HTMLElement>('.site-header .btn-primary, .hero .btn-primary')].filter((el) => el.getBoundingClientRect().height > 0).map((el) => el.getBoundingClientRect().top + scrollY);
          return tops.length > 0 ? Math.round(Math.min(...tops)) : null;
        });
        if (top === null || top >= FIRST_SCREEN) late.push(`${design.label}: ${top === null ? 'no main button' : `${String(top)} px`}`);
      }
    } finally {
      await page.setViewportSize({ width: 1280, height: 800 });
    }
    expect(late).toEqual([]);
  });

  it('keeps every link of the top bar within reach: with the longest menu words, none starts left of the screen at 375 pixels wide', async () => {
    // The longest menu words make the row wider than the screen in every design, which is when a centered row can lose its first link.
    let longMenu: { content: SiteContent } = { content: SAMPLE_CONTENT };
    longMenu.content.nav.forEach((_, index) => { longMenu = setNavWord(longMenu, index, 'Clear words about the work'.slice(0, NAV_WORD_MAX)); });
    await page.setViewportSize({ width: 375, height: 667 });
    const cut: string[] = [];
    try {
      for (const design of designs) {
        await show(mockup(design.params, 'top', longMenu.content));
        // A link that starts left of the screen while its row is scrolled to the start can never be reached by a swipe.
        const left = await page.evaluate(() => {
          const lefts = [...document.querySelectorAll<HTMLElement>('.nav li')].filter((el) => el.getBoundingClientRect().height > 0).map((el) => el.getBoundingClientRect().left);
          return lefts.length > 0 ? Math.round(Math.min(...lefts)) : 0;
        });
        if (left < 0) cut.push(`${design.label}: first link at ${String(left)} px`);
      }
    } finally {
      await page.setViewportSize({ width: 1280, height: 800 });
    }
    expect(cut).toEqual([]);
  });

  it('draws the whole focus ring of a menu link inside the sideways-scrolling row at 375 pixels wide', async () => {
    await page.setViewportSize({ width: 375, height: 667 });
    const clipped: string[] = [];
    try {
      for (const design of designs) {
        await show(mockup(design.params, 'top'));
        // A row that scrolls sideways clips whatever is drawn outside its own box, the outline of a focused link included.
        const short = await page.evaluate(() => {
          const row = document.querySelector<HTMLElement>('.nav ul');
          const link = document.querySelector<HTMLElement>('.nav li a');
          if (row === null || link === null || getComputedStyle(row).overflowX === 'visible') return 0;
          link.focus();
          const style = getComputedStyle(link);
          const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
          const r = row.getBoundingClientRect();
          const a = link.getBoundingClientRect();
          return Math.max(0, r.left - (a.left - ring), r.top - (a.top - ring), a.bottom + ring - r.bottom);
        });
        if (short > 0.5) clipped.push(`${design.label}: ${short.toFixed(1)} px of the ring cut off`);
      }
    } finally {
      await page.setViewportSize({ width: 1280, height: 800 });
    }
    expect(clipped).toEqual([]);
  });

  it('leaves the close-up of the buttons as it was: the phone rules do not reach it', async () => {
    const statement = DIRECTIONS.filter((d) => d.params.hero === 'statement');
    expect(statement.length).toBeGreaterThan(0);
    const moved: string[] = [];
    try {
      for (const d of statement) for (const width of [290, 700]) {
        await page.setViewportSize({ width, height: 400 });
        await show(mockup(d.params, 'buttons'));
        const gaps = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.hero-sub')!); return `${s.marginTop} ${s.paddingTop}`; });
        if (gaps !== '0px 0px') moved.push(`${d.id} at ${String(width)} px: ${gaps}`);
      }
    } finally {
      await page.setViewportSize({ width: 1280, height: 800 });
    }
    expect(moved).toEqual([]);
  });
});
