// The explorer (proposed check; see plugin/fit/src/explore.ts). Two planted pages: one that handles the keyboard and its
// form well, and one whose form marks nothing invalid after an empty submit (the defect the book's run caught on 1 of 20 pages).
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { explore } from '../src/explore.ts';

const GOOD = `<!doctype html><html lang="en"><head><title>Book a repair</title></head><body><main>
<h1 id="top">Book a repair</h1>
<button type="button" id="more" aria-expanded="false" aria-controls="hours">Opening hours</button>
<div id="hours" hidden>Tuesday to Saturday, 9 to 5.</div>
<form id="f" novalidate>
<label for="name">Name</label><input id="name" name="name" autocomplete="name" required>
<label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" required>
<p id="summary" role="alert"></p>
<button>Send request</button>
</form>
<h2 id="done" tabindex="-1" hidden>Thank you, we received your request.</h2>
</main><script>
const more = document.getElementById('more'), hours = document.getElementById('hours');
more.addEventListener('click', () => { const open = more.getAttribute('aria-expanded') !== 'true'; more.setAttribute('aria-expanded', String(open)); hours.hidden = !open; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !hours.hidden) { hours.hidden = true; more.setAttribute('aria-expanded', 'false'); more.focus(); } });
const form = document.getElementById('f');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const bad = [...form.querySelectorAll('input')].filter((i) => !i.checkValidity());
  for (const i of form.querySelectorAll('input')) i.setAttribute('aria-invalid', String(bad.includes(i)));
  if (bad.length) { document.getElementById('summary').textContent = 'Fill in ' + bad.length + ' fields.'; bad[0].focus(); return; }
  form.hidden = true; const done = document.getElementById('done'); done.hidden = false; done.focus();
});
</script></body></html>`;

// The same form with novalidate, no required fields, and no aria-invalid: an empty submit changes nothing.
const SILENT = `<!doctype html><html lang="en"><head><title>Book a repair</title></head><body><main>
<h1>Book a repair</h1>
<form novalidate onsubmit="event.preventDefault()">
<label for="name">Name</label><input id="name" name="name">
<button>Send request</button>
</form></main></body></html>`;

// A menu button that is drawn only on a narrow window, and a form with no script: a submit reloads the page.
const HIDDEN_MENU = `<!doctype html><html lang="en"><head><title>Studio</title><style>#menu{display:none}@media (max-width:600px){#menu{display:inline-block}}</style></head><body><main>
<h1>Studio</h1>
<button type="button" id="menu" aria-expanded="false">Menu</button>
<form><label for="name">Name</label><input id="name" name="name"><button>Send</button></form>
</main></body></html>`;

let browser: Browser;
const dir = mkdtempSync(join(tmpdir(), 'fit-explore-'));
const url = (name: string, html: string): string => {
  const file = join(dir, `${name}.html`);
  writeFileSync(file, html);
  return pathToFileURL(file).href;
};

beforeAll(async () => {
  browser = await chromium.launch(process.env['PW_CHROMIUM'] ? { executablePath: process.env['PW_CHROMIUM'] } : {});
});
afterAll(async () => {
  await browser.close();
});

describe('the explorer', () => {
  it('passes every check on a page that handles the keyboard and its form', async () => {
    const page = await browser.newPage();
    const results = await explore(page, url('good', GOOD));
    await page.close();
    expect(results.map((r) => r.check)).toEqual([
      'Tab reaches every control without a trap',
      'Escape returns focus to "Opening hours"',
      'form 1: an empty submit marks fields invalid and says so',
      'form 1: a valid submit confirms',
    ]);
    expect(results.filter((r) => !r.holds)).toEqual([]);
  });

  it('reports a trigger hidden at this width as not tested, and survives a form whose submit reloads the page', async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const results = await explore(page, url('hidden', HIDDEN_MENU));
    await page.close();
    const menu = results.find((r) => r.check.includes('"Menu"'));
    expect(menu).toMatchObject({ holds: false, notTested: true });
    // The run reaches both form checks instead of stopping at the reload, and it reports the silent form as it is.
    expect(results.filter((r) => r.check.startsWith('form 1')).map((r) => r.holds)).toEqual([false, false]);
  });

  it('tests the same trigger when the window is narrow enough to draw it', async () => {
    const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
    const results = await explore(page, url('hidden-phone', HIDDEN_MENU));
    await page.close();
    const menu = results.find((r) => r.check.includes('"Menu"'));
    expect(menu?.notTested).toBeUndefined();
    expect(menu?.holds).toBe(true);
  });

  it('fails the empty-submit check when the form marks nothing invalid', async () => {
    const page = await browser.newPage();
    const results = await explore(page, url('silent', SILENT));
    await page.close();
    const empty = results.find((r) => r.check.includes('empty submit'));
    expect(empty?.holds).toBe(false);
    expect(empty?.detail).toMatch(/^0 fields marked invalid/);
  });
});
