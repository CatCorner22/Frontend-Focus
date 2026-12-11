// The Fit check of a build that is a folder of files (finding TR5-01, decision D90). A built site is often an HTML page beside its
// style sheets, fonts, and pictures. Without the option, the program stops every request, also one for a file at the page's own
// address, so such a page is measured unstyled. With `--with-folder`, the program serves the files of the build's own folder, and
// only those: it reads them before the browser starts, and a request for any other address is stopped as before.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Browser } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createProject, writeVision } from '@refraction/core';
import { built } from './built.ts';
import { fit, type Receipt } from '../src/fit.ts';

const LOCAL_BROWSER = process.env['PW_CHROMIUM'] ? { executablePath: process.env['PW_CHROMIUM'] } : {};
let browser: Browser;
beforeAll(async () => {
  browser = await chromium.launch({ ...LOCAL_BROWSER });
});
afterAll(async () => {
  await browser.close();
});

const files: Record<string, string> = { ...writeVision(createProject('Folder')) };
const reference = built(files['mockup.html'] ?? '');
const styleOf = (html: string): string => {
  const match = /<style>([\s\S]*?)<\/style>/.exec(html);
  if (!match?.[1]) throw new Error('The reference build has no style element.');
  return match[1];
};
/** The reference build with its style sheet moved into `css/site.css`, as a site folder holds it. */
const split = (): { html: string; css: string } => {
  const css = styleOf(reference);
  let html = reference.replace(`<style>${css}</style>`, '<link rel="stylesheet" href="css/site.css">');
  html = html.replace("style-src 'unsafe-inline'", "style-src 'self'");
  expect(html).toContain('href="css/site.css"');
  expect(html).toContain("style-src 'self'");
  return { html, css };
};
const measure = (receipt: Receipt, id: string) => receipt.measured.find((m) => m.id === id);

describe('Fit check: a build that is a folder of files (decision D90)', () => {
  it('measures the page unstyled without the folder, and as built with it', async () => {
    const { html, css } = split();
    const without = await fit({ files, html, browser });
    expect(without.status).toBe(1);
    expect(measure(without.receipt, 'requests')?.information.join('\n')).toContain('/page/css/site.css');
    expect(without.receipt.siteFiles).toBeUndefined();
    const siteFiles = new Map([['css/site.css', new TextEncoder().encode(css)]]);
    const withFolder = await fit({ files, html, browser, siteFiles });
    expect(withFolder.receipt.measured.filter((m) => m.id !== 'contrast').map((m) => `${m.id}: ${String(m.deviations)}`)).toEqual(withFolder.receipt.measured.filter((m) => m.id !== 'contrast').map((m) => `${m.id}: 0`));
    expect(withFolder.status).toBe(0);
    expect(measure(withFolder.receipt, 'requests')?.information).toEqual([]);
    expect(withFolder.receipt.siteFiles).toMatchObject({ count: 1, bytes: new TextEncoder().encode(css).length });
    expect(withFolder.receipt.siteFiles?.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(withFolder.markdown).toContain('1 file of the build’s folder was served');
  });

  it('serves only names that the folder holds; a name that it does not hold stays stopped and listed', async () => {
    const { html, css } = split();
    const probe = html.replace('<link rel="stylesheet" href="css/site.css">', '<link rel="stylesheet" href="css/site.css"><link rel="stylesheet" href="../secret.css"><link rel="stylesheet" href="css/%2e%2e/%2e%2e/secret.css"><link rel="stylesheet" href="css/missing.css">');
    const siteFiles = new Map([['css/site.css', new TextEncoder().encode(css)], ['secret.css', new TextEncoder().encode('body{background:#f0f}')]]);
    const { receipt } = await fit({ files, html: probe, browser, siteFiles });
    const listed = measure(receipt, 'requests')?.information.join('\n') ?? '';
    expect(listed).toContain('/page/css/missing.css');
    // `../secret.css` from /page/ resolves to /secret.css: the site's root, where the folder's own `secret.css` stands. A browser
    // resolves the dots before it asks; the program never sees a name that leaves the folder, and it looks names up, it reads no path.
    expect(measure(receipt, 'colors')?.items.join('\n')).toContain('#ff00ff');
  });

  it('reads the folder on the command line with --with-folder, follows no link, and names the served files in the receipt', () => {
    const folder = mkdtempSync(join(tmpdir(), 'fit-folder-'));
    const vision = join(folder, 'vision');
    mkdirSync(vision);
    for (const [name, text] of Object.entries(files)) writeFileSync(join(vision, name), text);
    const site = join(folder, 'site');
    mkdirSync(join(site, 'css'), { recursive: true });
    const { html, css } = split();
    writeFileSync(join(site, 'index.html'), html);
    writeFileSync(join(site, 'css', 'site.css'), css);
    const outside = join(folder, 'outside.css');
    writeFileSync(outside, 'body{background:#f0f}');
    symlinkSync(outside, join(site, 'css', 'linked.css'));
    const cli = join(process.cwd(), 'plugin/fit/src/cli.ts');
    const run = (extra: string[]) => spawnSync(process.execPath, [cli, ...extra, join(site, 'index.html'), vision, join(folder, 'out')], { encoding: 'utf8', env: process.env });
    expect(run([]).status).toBe(1);
    const served = run(['--with-folder']);
    expect(served.status, served.stderr).toBe(0);
    const receipt = JSON.parse(readFileSync(join(folder, 'out', 'receipt.json'), 'utf8')) as Receipt;
    // Two files: the page itself and its style sheet. The link is not followed and not counted.
    expect(receipt.siteFiles?.count).toBe(2);
    expect(readFileSync(join(folder, 'out', 'RECEIPT.md'), 'utf8')).toContain('A link in the folder was not followed: css/linked.css');
  });
});
