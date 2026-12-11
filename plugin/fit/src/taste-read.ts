// The browser part of the taste reading (SPEC.md section 2.33; decision D83). It opens the build at 1280 pixels, reads the signals of
// the default look from the computed styles, takes one picture, and reads a palette and a layout vector from the picture. taste.ts
// decides what the signals mean.
//
// The page is untrusted, as in the Fit check and the look: it is served at the stand-in address of the site, every other request is
// stopped and counted, WebSocket and WebRTC are shut, and the program reads the styles in a world of its own inside the page, which no
// script of the page can reach (a page that replaces `getComputedStyle` changes nothing that the program reads). The pixels are read
// in a blank page of the program's own, which the build never enters.
import { createHash } from 'node:crypto';
import { chromium, type Browser, type BrowserContext, type LaunchOptions, type Page } from 'playwright';
import { readBrief } from './collect.ts';
import { LOOK_LAUNCH_ARGS } from './look.ts';
import { FitError } from './vision.ts';
import { LAYOUT_COLUMNS, LAYOUT_HEIGHT, LAYOUT_ROWS, PALETTE_SIZE, PHONE_WIDTH, STOCK_PHRASES, mainFamily, tellsOf, withVision, type Fingerprint, type FirstScreenText, type Rgb, type TasteSignals, type Tell, type VisionChoices } from './taste.ts';

export interface TasteInput {
  html: string;
  /** A browser to reuse. When it is missing, the program starts one and closes it at the end. */
  browser?: Browser;
  launch?: LaunchOptions;
  /** Run the page's own scripts, as a visitor's browser does. The default is false, as for the look's command line. */
  runScripts?: boolean;
  loadTimeoutMs?: number;
  /**
   * The Vision, when the caller gives it: its choices mark the tells it chose, and its Mockup names the three required texts whose
   * place on a phone the program reads.
   */
  vision?: { choices: VisionChoices; mockup: string };
}

export interface TasteRead {
  sha256: string;
  signals: TasteSignals | null;
  /** Empty when the page could not be read; `failures` then says why. */
  tells: Tell[];
  fingerprint: Fingerprint | null;
  /** Fixed sentences on what could not be read. */
  failures: string[];
  /** How many requests of the page the program stopped. */
  stopped: number;
  /** Where the three required texts first stand at 375 pixels; null without a Vision or when the phone reading failed. */
  firstScreen: FirstScreenText[] | null;
}

export const TASTE_WIDTH = 1280;
const OWN_SITE = 'https://own-site.invalid/page/';
const DEAD_PROXY = { server: 'http://127.0.0.1:1', bypass: '<-loopback>' } as const;
const WORLD = 'frontend-focus-taste';
const BLANK = '<!doctype html><html><head><meta charset="utf-8"><title>The taste reading</title></head><body></body></html>';
// WebRTC sends over UDP, which no route sees; the look shuts it the same way (retest finding R-S03).
const NO_WEBRTC = `(() => {
  const blocked = function () { throw new DOMException('WebRTC is not available during the taste reading.', 'NotSupportedError'); };
  for (const name of ['RTCPeerConnection', 'webkitRTCPeerConnection']) { try { Object.defineProperty(globalThis, name, { value: blocked, writable: false, configurable: false }); } catch (e) {} }
})();`;

async function within<T>(work: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([work, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(what)), ms); })]);
  } finally {
    clearTimeout(timer);
  }
}

/** Runs one expression in a world of the program's own inside the page. */
async function inOwnWorld<T>(page: Page, expression: string, ms: number): Promise<T> {
  const session = await page.context().newCDPSession(page);
  try {
    const { frameTree } = await session.send('Page.getFrameTree');
    const { executionContextId } = await session.send('Page.createIsolatedWorld', { frameId: frameTree.frame.id, worldName: WORLD });
    const { result, exceptionDetails } = await within(session.send('Runtime.evaluate', { expression, contextId: executionContextId, returnByValue: true, awaitPromise: true }), ms, 'the page did not answer');
    if (exceptionDetails) throw new Error('the program could not read the page');
    return result.value as T;
  } finally {
    await session.detach().catch(() => undefined);
  }
}

/** Runs inside the page, in the program's own world. It stands alone: it uses nothing from this file. */
function readSignals(stock: string[]): Omit<TasteSignals, 'width'> & { height: number } {
  const LIMIT = 20000;
  const first = (value: string): string => (value.split(',')[0] ?? '').trim().replace(/^["']|["']$/g, '').toLowerCase();
  const visible = (s: CSSStyleDeclaration, r: DOMRect): boolean => s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
  const alphaOf = (color: string): number => {
    const m = /rgba?\([^)]*?[,/]\s*([\d.]+)\s*\)$/.exec(color);
    if (/^rgba?\(/.test(color) && !m) return 1;
    return m ? Number(m[1]) : color === 'transparent' ? 0 : 1;
  };
  const chars = new Map<string, number>();
  const colors = new Set<string>();
  const gradients: string[] = [];
  let gradientText = 0;
  let blur = 0;
  let panels = 0;
  let shadowed = 0;
  let equalRows = 0;
  const all = document.querySelectorAll('body, body *');
  for (let at = 0; at < all.length && at < LIMIT; at++) {
    const el = all[at] as Element;
    if (/^(script|style|noscript|template)$/i.test(el.localName)) continue;
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (!visible(s, r)) continue;
    let own = 0;
    for (const node of el.childNodes) if (node.nodeType === 3) own += (node.nodeValue ?? '').trim().length;
    if (own > 0) {
      const family = first(s.fontFamily);
      chars.set(family, (chars.get(family) ?? 0) + own);
      if (colors.size < 400) colors.add(s.color);
    }
    if (alphaOf(s.backgroundColor) > 0 && colors.size < 400) colors.add(s.backgroundColor);
    const image = s.backgroundImage;
    const gradient = image.includes('gradient(');
    if (gradient && gradients.length < 50) gradients.push(image.slice(0, 2000));
    const clip = `${s.getPropertyValue('background-clip')} ${s.getPropertyValue('-webkit-background-clip')}`;
    if (gradient && /\btext\b/.test(clip)) gradientText++;
    const filter = `${s.getPropertyValue('backdrop-filter')} ${s.getPropertyValue('-webkit-backdrop-filter')}`;
    if (/blur\(\s*[1-9]/.test(filter) || /blur\(\s*0?\.\d*[1-9]/.test(filter)) blur++;
    if (el !== document.body && r.width >= 120 && r.height >= 60) {
      const bordered = ['Top', 'Right', 'Bottom', 'Left'].some((side) => (Number.parseFloat(s.getPropertyValue(`border-${side.toLowerCase()}-width`)) || 0) > 0 && s.getPropertyValue(`border-${side.toLowerCase()}-style`) !== 'none');
      if (alphaOf(s.backgroundColor) > 0 || image !== 'none' || bordered) {
        panels++;
        let soft = false;
        for (const m of s.boxShadow.matchAll(/(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px/g)) if (Number(m[3]) >= 8) soft = true;
        if (soft) shadowed++;
      }
    }
    if (el.children.length >= 3 && innerWidth >= 900) {
      const boxes: DOMRect[] = [];
      for (const child of el.children) {
        const cs = getComputedStyle(child);
        const cr = child.getBoundingClientRect();
        if (visible(cs, cr) && cs.position !== 'absolute' && cs.position !== 'fixed') boxes.push(cr);
      }
      if (boxes.length === 3) {
        const [a, b, c] = boxes as [DOMRect, DOMRect, DOMRect];
        const sameTop = Math.abs(a.top - b.top) <= 4 && Math.abs(a.top - c.top) <= 4;
        const sameWidth = Math.abs(a.width - b.width) <= 4 && Math.abs(a.width - c.width) <= 4;
        if (sameTop && sameWidth && a.width >= 160 && a.left < b.left && b.left < c.left) equalRows++;
      }
    }
  }
  let heroCentered = false;
  const h1 = document.querySelector('h1');
  if (h1 && innerWidth >= 900) {
    const s = getComputedStyle(h1);
    const r = h1.getBoundingClientRect();
    if (visible(s, r) && r.top + scrollY < 1200) {
      const range = document.createRange();
      range.selectNodeContents(h1);
      let left = Infinity;
      let right = -Infinity;
      for (const line of range.getClientRects()) {
        if (line.width === 0) continue;
        left = Math.min(left, line.left);
        right = Math.max(right, line.right);
      }
      const middle = (left + right) / 2;
      heroCentered = s.textAlign === 'center' || (Number.isFinite(middle) && Math.abs(middle - innerWidth / 2) < 16 && left >= innerWidth * 0.1 && right - left < innerWidth * 0.8);
    }
  }
  const text = (document.body ? document.body.innerText : '').slice(0, 200000);
  const emoji = (text.match(/\p{Emoji_Presentation}/gu) ?? []).length;
  const lower = text.toLowerCase().replace(/[‘’]/g, "'");
  let stockWords = 0;
  for (const phrase of stock) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(^|[^a-z])${escaped}($|[^a-z])`).test(lower)) stockWords++;
  }
  const root = document.documentElement;
  return {
    families: [...chars].map(([family, count]) => ({ family, chars: count })),
    colors: [...colors],
    gradients,
    gradientText,
    blur,
    emoji,
    equalRows,
    heroCentered,
    stockWords,
    panels,
    shadowed,
    height: Math.max(root.scrollHeight, document.body ? document.body.scrollHeight : 0),
  };
}

/** Runs in the program's own blank page. It stands alone. It shrinks the picture to the layout grid and counts the most common colors. */
async function readPixels(input: { png: string; columns: number; rows: number; paletteSize: number }): Promise<{ layout: number[]; palette: [number, number, number][] }> {
  const image = new Image();
  image.src = `data:image/png;base64,${input.png}`;
  await image.decode();
  const shrink = (width: number, height: number): Uint8ClampedArray => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const pen = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
    pen.imageSmoothingEnabled = true;
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(image, 0, 0, image.naturalWidth, image.naturalHeight, 0, 0, width, height);
    return pen.getImageData(0, 0, width, height).data;
  };
  const gray = shrink(input.columns, input.rows);
  const layout: number[] = [];
  for (let i = 0; i < gray.length; i += 4) layout.push(Math.round(0.299 * (gray[i] ?? 0) + 0.587 * (gray[i + 1] ?? 0) + 0.114 * (gray[i + 2] ?? 0)));
  const color = shrink(256, 600);
  const counts = new Map<number, number>();
  const step = (v: number): number => Math.floor(v / 16) * 16 + 8;
  for (let i = 0; i < color.length; i += 4) {
    const key = (step(color[i] ?? 0) << 16) | (step(color[i + 1] ?? 0) << 8) | step(color[i + 2] ?? 0);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const palette = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, input.paletteSize).map(([key]): [number, number, number] => [(key >> 16) & 255, (key >> 8) & 255, key & 255]);
  return { layout, palette };
}

/** Runs inside the page, in the program's own world. It stands alone. The top of the first visible place of each wanted text, in pixels of the page. */
function locateTops(wanted: string[]): (number | null)[] {
  const norm = (t: string): string => t.replace(/\s+/g, ' ').trim().toLowerCase();
  const targets = wanted.map(norm);
  const tops: (number | null)[] = targets.map(() => null);
  const all = document.querySelectorAll('body *');
  for (let at = 0; at < all.length && at < 20000; at++) {
    const el = all[at] as Element;
    if (/^(script|style|noscript|template)$/i.test(el.localName)) continue;
    const raw = el.textContent ?? '';
    if (raw.length > 600) continue;
    const k = targets.indexOf(norm(raw));
    if (k < 0 || targets[k] === '') continue;
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (s.display === 'none' || s.visibility === 'hidden' || r.width === 0 || r.height === 0) continue;
    const top = Math.round(r.top + scrollY);
    const now = tops[k];
    if (now === null || now === undefined || top < now) tops[k] = top;
  }
  return tops;
}

/** Opens one page in a closed context: served at the stand-in site address, every other request stopped and counted. */
async function openAt(browser: Browser, html: string, width: number, runScripts: boolean, ms: number, onStop: () => void): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'reduce', javaScriptEnabled: runScripts, serviceWorkers: 'block', proxy: DEAD_PROXY });
  try {
    await context.addInitScript(NO_WEBRTC);
    let served = false;
    await context.route('**/*', async (route) => {
      if (route.request().url() === OWN_SITE && !served) {
        served = true;
        await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html });
        return;
      }
      onStop();
      await route.abort();
    });
    await context.routeWebSocket(() => true, (socket) => {
      onStop();
      return socket.close();
    });
    const page = await context.newPage();
    await within(page.goto(OWN_SITE, { waitUntil: 'load', timeout: ms }), ms + 1000, 'the page did not finish loading');
    await inOwnWorld<boolean>(page, 'Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, 3000))]).then(() => true)', ms).catch(() => false);
    return { context, page };
  } catch (error) {
    await within(context.close(), 5000, 'close').catch(() => undefined);
    throw error;
  }
}

const FIRST_SCREEN_TEXTS = ['business name', 'headline', 'primary action'] as const;

/** Reads the three required texts from the Mockup (scripts off; the Mockup has none), then where each first stands in the build at 375 pixels. */
async function readFirstScreen(browser: Browser, html: string, mockup: string, runScripts: boolean, ms: number, onStop: () => void): Promise<FirstScreenText[]> {
  const shown = await openAt(browser, mockup, 1280, false, ms, () => undefined);
  let wanted: string[];
  try {
    const brief = await inOwnWorld<Record<string, unknown>>(shown.page, `(${readBrief.toString()})()`, ms);
    wanted = [brief['business'], brief['headline'], brief['primaryAction']].map((t) => (typeof t === 'string' ? t.slice(0, 500) : ''));
  } finally {
    await within(shown.context.close(), 5000, 'close').catch(() => undefined);
  }
  const phone = await openAt(browser, html, PHONE_WIDTH, runScripts, ms, onStop);
  try {
    const tops = await inOwnWorld<unknown[]>(phone.page, `(${locateTops.toString()})(${JSON.stringify(wanted)})`, ms);
    return FIRST_SCREEN_TEXTS.map((text, at) => {
      const top = Array.isArray(tops) ? tops[at] : null;
      return { text, top: typeof top === 'number' && Number.isFinite(top) && top >= 0 ? Math.round(top) : null };
    });
  } finally {
    await within(phone.context.close(), 5000, 'close').catch(() => undefined);
  }
}

function failureSentence(error: unknown, ms: number): string {
  const message = error instanceof Error ? `${error.name} ${error.message}` : '';
  const late = /Timeout|did not finish loading|did not answer/.test(message);
  return late ? `The page did not finish loading or answering within ${String(ms)} milliseconds; nothing was read.` : 'The page could not be read; nothing was read.';
}

const asCount = (v: unknown): number => Math.max(0, Math.round(Number(v) || 0));

export async function readTaste(input: TasteInput): Promise<TasteRead> {
  if (input.html.trim() === '') throw new FitError('The build is empty.');
  if (!/<(?:!doctype|html|body)\b/i.test(input.html)) throw new FitError('The build is not an HTML page.');
  const ms = input.loadTimeoutMs ?? 10_000;
  const sha256 = createHash('sha256').update(input.html).digest('hex');
  const browser = input.browser ?? (await chromium.launch({ ...input.launch, args: [...LOOK_LAUNCH_ARGS] }));
  let stopped = 0;
  try {
    let signals: TasteSignals;
    let png: Buffer;
    let opened: { context: BrowserContext; page: Page } | undefined;
    try {
      opened = await openAt(browser, input.html, TASTE_WIDTH, input.runScripts ?? false, ms, () => {
        stopped++;
      });
      const page = opened.page;
      const read = await inOwnWorld<Record<string, unknown>>(page, `(${readSignals.toString()})(${JSON.stringify(STOCK_PHRASES)})`, ms);
      const strings = (v: unknown, max: number): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, max).map((x) => x.slice(0, 2000)) : []);
      const families = Array.isArray(read['families']) ? (read['families'] as unknown[]).slice(0, 200).flatMap((f) => (typeof f === 'object' && f !== null && typeof (f as { family?: unknown }).family === 'string' ? [{ family: ((f as { family: string }).family).slice(0, 200), chars: asCount((f as { chars?: unknown }).chars) }] : [])) : [];
      signals = {
        width: TASTE_WIDTH,
        families,
        colors: strings(read['colors'], 400),
        gradients: strings(read['gradients'], 50),
        gradientText: asCount(read['gradientText']),
        blur: asCount(read['blur']),
        emoji: asCount(read['emoji']),
        equalRows: asCount(read['equalRows']),
        heroCentered: read['heroCentered'] === true,
        stockWords: asCount(read['stockWords']),
        panels: asCount(read['panels']),
        shadowed: asCount(read['shadowed']),
      };
      const height = Math.max(1, Math.min(LAYOUT_HEIGHT, asCount(read['height'])));
      png = await within(page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide', clip: { x: 0, y: 0, width: TASTE_WIDTH, height }, timeout: ms }), ms + 1000, 'the page did not answer');
    } catch (error) {
      return { sha256, signals: null, tells: [], fingerprint: null, failures: [failureSentence(error, ms)], stopped, firstScreen: null };
    } finally {
      if (opened) await within(opened.context.close(), 5000, 'close').catch(() => undefined);
    }
    const failures: string[] = [];
    const main = mainFamily(signals);
    const tells = input.vision ? withVision(tellsOf(signals), input.vision.choices, main) : tellsOf(signals);
    let firstScreen: FirstScreenText[] | null = null;
    if (input.vision) {
      try {
        firstScreen = await readFirstScreen(browser, input.html, input.vision.mockup, input.runScripts ?? false, ms, () => {
          stopped++;
        });
      } catch {
        failures.push('The phone reading (375 pixels) failed, so the first screen was not read.');
      }
    }
    const own = await browser.newContext({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1, serviceWorkers: 'block', proxy: DEAD_PROXY });
    try {
      await own.route('**/*', (route) => route.abort());
      const page = await own.newPage();
      await page.setContent(BLANK);
      const pixels = await within(page.evaluate(readPixels, { png: png.toString('base64'), columns: LAYOUT_COLUMNS, rows: LAYOUT_ROWS, paletteSize: PALETTE_SIZE }), ms, 'the pixels could not be read');
      const fingerprint: Fingerprint = { sha256, family: main, palette: pixels.palette as Rgb[], layout: pixels.layout };
      return { sha256, signals, tells, fingerprint, failures, stopped, firstScreen };
    } catch {
      return { sha256, signals, tells, fingerprint: null, failures: [...failures, 'The picture could not be read, so the palette and the layout were not measured.'], stopped, firstScreen };
    } finally {
      await within(own.close(), 5000, 'close').catch(() => undefined);
    }
  } finally {
    if (!input.browser) await browser.close().catch(() => undefined);
  }
}
