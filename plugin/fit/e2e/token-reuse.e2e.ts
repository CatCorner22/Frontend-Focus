// Token reuse (proposed check; see plugin/fit/src/token-reuse.ts). Pure text tests: no browser.
import { describe, expect, it } from 'vitest';
import { tokenReuse, tokenReuseHolds } from '../src/token-reuse.ts';

const page = (css: string): string => `<!doctype html><html><head><style>${css}</style></head><body></body></html>`;

describe('token reuse', () => {
  it('counts token and literal declarations, and skips the :root rule that defines the tokens', () => {
    const result = tokenReuse(page(':root{--ink:#111;--space:16px} body{color:var(--ink);background:#fff;padding:var(--space);margin:8px;gap:1rem}'));
    expect(result.colors).toEqual({ tokens: 1, literals: 1 });
    expect(result.sizes).toEqual({ tokens: 1, literals: 2 });
    expect(result.colorShare).toBe(0.5);
    expect(result.sizeShare).toBeCloseTo(1 / 3);
  });

  it('ignores comments, unrelated properties, and keywords that are neither tokens nor literals', () => {
    const result = tokenReuse(page('/* color:#000 */ a{display:flex;color:inherit;margin:0 auto;font-size:var(--step-1)}'));
    expect(result.colors).toEqual({ tokens: 0, literals: 0 });
    expect(result.colorShare).toBeNull();
    expect(result.sizes).toEqual({ tokens: 1, literals: 0 });
  });

  it('reads every <style> element and never a style attribute', () => {
    const html = '<style>a{color:#00f}</style><p style="color:#f00">x</p><style>b{color:var(--ink)}</style>';
    expect(tokenReuse(html).colors).toEqual({ tokens: 1, literals: 1 });
  });

  it('holds at 90 percent or more for both kinds, and a kind with no declarations passes', () => {
    const tokens = Array.from({ length: 9 }, (_, i) => `.t${i}{color:var(--ink);padding:var(--space)}`).join('');
    expect(tokenReuseHolds(tokenReuse(page(tokens + '.x{color:#123456}')))).toBe(true);
    expect(tokenReuseHolds(tokenReuse(page(tokens + '.x{color:#123;margin:4px}.y{margin:2px}')))).toBe(false);
    expect(tokenReuseHolds(tokenReuse(page('')))).toBe(true);
  });
});
