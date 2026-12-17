// Usage: node scripts/cross-browser.mjs <built page.html> <tag>. Renders the page in Chromium, Firefox, and WebKit and writes
// <tag>.json and one picture per engine: sideways scrolling at 320 to 1280 pixels, fonts, focus rings, the first Tab stops, and
// the three modes (forced colors, more contrast, print). A measurement for a person, not a test (decision D87).
// Renders one built page in Chromium, Firefox, and WebKit and measures what a browser difference can break.
import pw from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
const [file, tag] = process.argv.slice(2);
const html = readFileSync(file, 'utf8');
const out = {};
const launchers = { chromium: () => pw.chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), firefox: () => pw.firefox.launch(), webkit: () => pw.webkit.launch() };
const LOOK = (el) => {
  const draw = (o, part) => { const s = getComputedStyle(o, part); const v = (n) => s.getPropertyValue(n);
    const ol = v('outline-style') === 'none' || parseFloat(v('outline-width')) === 0 ? 'none' : `${v('outline-style')} ${v('outline-width')} ${v('outline-color')}`;
    return [ol, v('box-shadow'), v('background-color'), v('color'), v('text-decoration-line'), ...['top','right','bottom','left'].map((d) => (parseFloat(v(`border-${d}-width`)) === 0 || v(`border-${d}-style`) === 'none' ? 'none' : v(`border-${d}-color`)))].join('|'); };
  const r = el.getBoundingClientRect();
  return [el, el.parentElement].flatMap((o) => (o ? [null, '::before', '::after'].map((p) => draw(o, p)) : [])).join('#') + `@${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}`;
};
for (const [name, launch] of Object.entries(launchers)) {
  const b = await launch(); const r = { version: b.version() };
  for (const w of [320, 375, 768, 1280]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } });
    await p.setContent(html, { waitUntil: 'load' });
    r[`overflow${w}`] = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (w === 1280) {
      await p.evaluate(() => document.fonts.ready);
      r.fonts = await p.evaluate(() => ['Literata Variable', 'Instrument Sans Variable'].map((f) => `${f}: ${document.fonts.check(`16px "${f}"`)}`));
      r.h1 = await p.evaluate(() => { const h = document.querySelector('h1'); const s = getComputedStyle(h); return `${s.fontFamily.split(',')[0]} ${s.fontSize} ${Math.round(h.getBoundingClientRect().height)}px tall`; });
      r.focus = await p.evaluate(`(() => { const LOOK = ${LOOK.toString()}; const els = [...document.querySelectorAll('a[href], button, input, select, textarea')].filter((e) => e.getClientRects().length > 0);
        let visibleMatch = 0, changed = 0; const none = [];
        for (const el of els) { const a = LOOK(el); el.focus({ preventScroll: true }); if (el.matches(':focus-visible')) visibleMatch++; if (LOOK(el) !== a) changed++; else none.push(el.tagName + '.' + el.className + ' ' + (el.textContent || el.name || '').trim().slice(0, 20)); el.blur(); }
        return { focusable: els.length, focusVisibleMatched: visibleMatch, lookChanged: changed, unchanged: none }; })()`);
      // Keyboard: press Tab from the top and list the first stops.
      await p.keyboard.press('Tab');
      const stops = [];
      for (let i = 0; i < 6; i++) { stops.push(await p.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName}${a.className ? '.' + a.className.split(' ')[0] : ''} fv=${a.matches(':focus-visible')}` : 'none'; })); await p.keyboard.press('Tab'); }
      r.tabStops = stops;
      await p.screenshot({ path: `${tag}-${name}-1280.png`, fullPage: true });
      for (const [k, media] of [['forcedColors', { forcedColors: 'active' }], ['contrastMore', { contrast: 'more' }], ['print', { media: 'print' }]]) {
        try {
          await p.emulateMedia(media);
          r[k] = await p.evaluate(() => { const c = document.querySelector('.card'); const s = getComputedStyle(c); const nav = document.querySelector('.site-header nav');
            return { cardBorder: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`, cardShadow: s.boxShadow, muted: getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim(), navDisplay: nav ? getComputedStyle(nav).display : 'n/a', bodyBg: getComputedStyle(document.body).backgroundColor,
              forced: matchMedia('(forced-colors: active)').matches, more: matchMedia('(prefers-contrast: more)').matches }; });
          await p.emulateMedia({ media: 'screen', forcedColors: 'none', contrast: 'no-preference' });
        } catch (e) { r[k] = `not emulated: ${String(e).split('\n')[0].slice(0, 160)}`; }
      }
    }
    await p.close();
  }
  out[name] = r; await b.close();
}
writeFileSync(`${tag}.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 1));
