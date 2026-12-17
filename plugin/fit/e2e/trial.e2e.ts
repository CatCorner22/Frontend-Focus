// The build trials (SPEC.md sections 2.11 and 2.12): the stored records of the runs in which a helper agent built a page.
// Trial 001: the helper received the seven files. Trial 002: the helper received the same project in plain words and no file.
// Trial 003: the helper received seven files for the same project with Contrast checks "Fix for me", so that VISION.md carried the Floors (first draft).
// These tests do not run a helper. They check that each stored record is whole, that it belongs to today's files, and that the
// stored page still measures to the stored receipt.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Browser } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MODE_CSS, MODE_RULES, PHONE_FIRST_SCREEN_CSS, VISION_FILES, writeVision } from '@refraction/core';
import { fit, type Receipt } from '../src/fit.ts';
import { TRIAL_DECISIONS, trialProject } from './trial-project.ts';

const LOCAL_BROWSER = process.env['PW_CHROMIUM'] ? { executablePath: process.env['PW_CHROMIUM'] } : {};
let browser: Browser;
beforeAll(async () => {
  browser = await chromium.launch({ ...LOCAL_BROWSER });
});
afterAll(async () => {
  await browser.close();
});

/** The Mockup's sample texts that decision D91 changed: [today's text, the text that the stored trials hold]. */
const D91_TEXTS: readonly (readonly [string, string])[] = [
  ['We call you back during our opening hours.', 'We call on working days between 8 and 5.'],
  ['Every price includes <span class="ov-term" aria-describedby="ov-tip">tax</span>.</p><span class="ov-tip" id="ov-tip" role="tooltip">The price that you see is the price that you pay; nothing is added when you pay.', 'We accept most <span class="ov-term" aria-describedby="ov-tip">dental plans</span>.</p><span class="ov-tip" id="ov-tip" role="tooltip">A plan pays part of the cost of a visit. Bring your card; we check it for you.'],
  ['<h3>Cancel your order for Tuesday?</h3><p>We give the time to someone else. You cannot take this back.</p><div class="ov-actions"><span class="btn btn-primary">Cancel the order</span><span class="btn ov-quiet">Keep the order</span>', '<h3>Cancel your visit on Tuesday?</h3><p>We give the time to another patient. You cannot take this back.</p><div class="ov-actions"><span class="btn btn-primary">Cancel the visit</span><span class="btn ov-quiet">Keep the visit</span>'],
];
const readIn = (id: string, ...parts: string[]): string => readFileSync(join(process.cwd(), 'plugin/fit/trials', id, ...parts), 'utf8');
const receiptOf = (id: string): Receipt => JSON.parse(readIn(id, 'receipt.json')) as Receipt;

// Today's VISION.md without the three craft rules of decision D84, each removed from its heading to the next heading. Fails unless
// each stands exactly once and the three are the last rules of section 4, in their order.
const withoutModeRules = (text: string): string => {
  const lines = text.split('\n');
  const total = lines.filter((line) => /^### 4\.\d+ /.test(line)).length;
  for (const [offset, rule] of MODE_RULES.entries()) {
    const heading = `### 4.${String(total - MODE_RULES.length + offset + 1)} ${rule.name}`;
    expect(lines.filter((line) => line === heading), heading).toHaveLength(1);
  }
  const kept: string[] = [];
  let skipping = false;
  for (const line of lines) {
    if (line.startsWith('### ') || line.startsWith('## ')) skipping = MODE_RULES.some((rule) => line.endsWith(` ${rule.name}`) && /^### 4\.\d+ /.test(line));
    if (!skipping) kept.push(line);
  }
  return kept.join('\n');
};

for (const id of ['001', '002', '003']) {
  const read = (...parts: string[]): string => readIn(id, ...parts);
  describe(`Build trial ${id}: the stored record`, () => {
    it('holds the instruction, the helper’s page, the receipt in two forms, the record, and the seven files', () => {
      for (const name of ['INSTRUCTION.md', 'index.html', 'receipt.json', 'RECEIPT.md', 'RECORD.md']) expect(existsSync(join(process.cwd(), 'plugin/fit/trials', id, name)), name).toBe(true);
      expect(readdirSync(join(process.cwd(), 'plugin/fit/trials', id, 'files')).sort()).toEqual([...VISION_FILES].sort());
    });

    it('keeps the files that the builder writes today for the fixed project, letter for letter', () => {
      expect(TRIAL_DECISIONS).toHaveLength(6);
      const today = writeVision(trialProject(id === '003' ? 'enforce' : undefined));
      // The trials ran before the Floors existed (SPEC.md section 2.18). The six files of design values are the same today, letter for letter.
      // One exception, added on 2026-12-11 (decision D85): since the trials, the Mockup's style sheet ends with the rules for three modes of
      // the person's computer (`MODE_CSS`, decision D84). Today's `mockup.html` must hold that text exactly once; without it, the file must
      // equal the stored one letter for letter. Every other file of design values must equal the stored one as it stands.
      for (const name of VISION_FILES) {
        if (name === 'VISION.md') continue;
        const now = today[name] ?? '';
        if (name === 'mockup.html') {
          expect(now.split(MODE_CSS), 'the mode rules appear exactly once').toHaveLength(2);
          // A third exception, added on 2026-12-11 (decision D91): three sample texts of the Mockup changed, because they spoke of a
          // dental practice or of fixed hours in every project. Each new text must stand in today's file at most once, and the old
          // text never; with each new text put back to the old one, the file must equal the stored one letter for letter.
          // A fourth exception, added on 2026-12-17 (decision D96): the phone block of the Mockup's style sheet gained the rules for the
          // customer's first screen (`PHONE_FIRST_SCREEN_CSS`, SPEC.md section 2.35). Today's file must hold that text exactly once.
          expect(now.split(PHONE_FIRST_SCREEN_CSS), 'the first-screen phone rules appear exactly once').toHaveLength(2);
          let then = now.replace(MODE_CSS, '').replace(PHONE_FIRST_SCREEN_CSS, '');
          for (const [text, old] of D91_TEXTS) {
            expect(then.split(text).length, text).toBeLessThanOrEqual(2);
            expect(then).not.toContain(old);
            then = then.replace(text, old);
          }
          expect(read('files', name), name).toBe(then);
        } else expect(read('files', name), name).toBe(now);
      }
      // `VISION.md` is the file that the helper received. Trial 003 ran with the first draft of the Floors: the stored file and today's
      // file are the same outside section 7 (the Floors), and the stored one holds 48 requirements.
      const stored = read('files', 'VISION.md');
      // The second exception of decision D85: since the trials, section 4 ends with three craft rules for the same three modes
      // (`MODE_RULES`). Each must stand in today's file exactly once, as one of the last three rules of section 4; the comparison below
      // runs on today's file without them.
      const current = withoutModeRules(today['VISION.md'] ?? '');
      if (id === '003') {
        // One line of section 8 also changed since the helper's file: on 2026-11-17 the Fit check began to check a part of some Floor
        // requirements, and the line that said "it measures no requirement of section 7" says so now (decision D76). That line is left out.
        // A second line of section 8 changed at the join of 2026-11-17 (decision D77): the line on structured data no longer says "The
        // owner decides"; it says that the data stays out (decision D70). The stored file keeps what the helper received, so that line
        // is left out too; each file must still hold exactly one such line.
        // A third line of section 8 changed on 2026-12-11 (decision D86): the line that said how an Overlay behaves is left out now
        // points to the component sheet, the new section 9, which today's file appends after section 8. Each file must hold exactly
        // one such line; the stored file holds no section 9, and the comparison runs on today's file without it.
        const sheet = (line: string): boolean => line.startsWith('- How an Overlay opens, closes, and behaves') || line.startsWith('- A program that checks a built page against the component sheet');
        const program = (line: string): boolean => !sheet(line) && (line.startsWith('- A program that checks ') || line.startsWith('- Structured data for the business (JSON-LD)'));
        const nine = (text: string): string => (text.includes('\n## 9. ') ? text.slice(0, text.indexOf('\n## 9. ')) : text);
        const outside = (text: string): string => (text.slice(0, text.indexOf('## 7. Floors')) + nine(text).slice(text.indexOf('## 8. '))).split('\n').filter((line) => !program(line) && !sheet(line)).join('\n');
        expect(stored.split('\n').filter(program)).toHaveLength(2);
        expect(current.split('\n').filter(program)).toHaveLength(2);
        expect(stored.split('\n').filter(sheet)).toHaveLength(1);
        expect(current.split('\n').filter(sheet)).toHaveLength(1);
        expect(stored).not.toContain('\n## 9. ');
        expect(current.match(/^## 9\. Components and their states$/gm)).toHaveLength(1);
        expect(outside(stored)).toBe(outside(current));
        expect(stored.match(/^- \*\*[ASHQP]\d+\.\*\*/gm)).toHaveLength(48);
        return;
      }
      // Trials 001 and 002: before the Floors, the file ended with section 7, "What this first part leaves out". Today's file holds the same
      // text before its section 7 ("Floors"), except the introduction's last words (a line that the Floors changed). Both heads are equal,
      // line for line; nothing else in sections 1 to 6 may differ.
      const introduction = (line: string): boolean => line.startsWith('This file is an instruction for an AI coding tool.');
      const head = (text: string, marker: string): string[] => text.slice(0, text.indexOf(marker)).split('\n').filter((line) => !introduction(line));
      expect(head(stored, '## 7. What this first part leaves out')).toEqual(head(current, '## 7. Floors'));
      expect(stored.match(/^## 7\. What this first part leaves out$/gm)).toHaveLength(1);
      expect(stored).not.toContain('## 7. Floors');
    });

    it('names the fingerprint of those files in the receipt', () => {
      const fingerprint = (JSON.parse(read('files', 'tokens.json')) as { $extensions: Record<string, string> }).$extensions['refraction.fingerprint'];
      expect(fingerprint).toMatch(/^[0-9a-f]{8}$/);
      expect(receiptOf(id).fingerprint).toBe(fingerprint);
      expect(read('RECEIPT.md')).toContain(`\`${String(fingerprint)}\``);
    });

    it('measures the stored page to the stored receipt, byte for byte', async () => {
      const files = Object.fromEntries(VISION_FILES.map((name) => [name, read('files', name)]));
      const { receipt, markdown } = await fit({ files, html: read('index.html'), browser });
      expect(`${JSON.stringify(receipt, null, 2)}\n`).toBe(read('receipt.json'));
      expect(markdown).toBe(read('RECEIPT.md'));
    });

    it('says in the record what the run shows and what it does not show', () => {
      const record = read('RECORD.md');
      for (const words of ['one run', 'not a rate', 'cannot be held', 'What the run shows', 'What the run does not show', 'Instruction']) expect(record, words).toContain(words);
      expect(record).not.toMatch(/\baccessib|\bcomplian/i);
      expect(read('INSTRUCTION.md').length).toBeGreaterThan(100);
    });
  });
}

describe('Build trial 002: the comparison', () => {
  it('gives the second helper no file: its instruction names none of the seven files as something to read', () => {
    const instruction = readIn('002', 'INSTRUCTION.md');
    // The instruction is kept word for word as the helper received it, before the Vision got its name (it was called the Prescription; decision D75).
    expect(instruction).toContain('without the Prescription');
    const parts = instruction.split('---\n');
    expect(parts.length, 'the instruction has a header and a body').toBeGreaterThan(1);
    for (const name of VISION_FILES) expect(parts.slice(1).join('---\n'), name).not.toContain(name);
  });

  it('carries every text of the sample content and all six chosen Options in the instruction, so that the project is the same', () => {
    const body = readIn('002', 'INSTRUCTION.md');
    const today = writeVision(trialProject())['mockup.html'];
    for (const text of ['Harbor Street Dental', 'Dental care that explains itself before it begins.', 'Book a visit', 'Name centered, links below', 'Text and photo side by side', 'Roomy', 'Soft headings with small feet', 'Dark green', 'Clearly rounded (14 px)', 'A calm green, so that the practice does not feel clinical.']) expect(body, text).toContain(text);
    expect(today).toContain('Harbor Street Dental');
  });

  it('has a table in its record that gives, for each measure, the deviation counts of both receipts exactly as the receipts state them', () => {
    const record = readIn('002', 'RECORD.md');
    const first = receiptOf('001');
    const second = receiptOf('002');
    for (const m of first.measured) {
      const other = second.measured.find((x) => x.id === m.id);
      expect(other, m.id).toBeDefined();
      expect(record, m.id).toContain(`| ${m.title.split(':')[0] ?? ''} | ${String(m.deviations)} | ${String(other?.deviations)} |`);
    }
    expect(record).toContain('does not say which page looks better');
    expect(record).toContain('two measurements');
  });
});
