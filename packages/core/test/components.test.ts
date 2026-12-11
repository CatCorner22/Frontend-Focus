import { describe, expect, it } from 'vitest';
import { COMPONENTS, componentLines, findComponent } from '../src/catalog/components.js';
import { FLOOR_RULES } from '../src/catalog/floors.js';
import { DEFAULT_PARAMS, type DesignParams } from '../src/params.js';
import { deriveTokens } from '../src/tokens.js';
import { DIRECTIONS } from '../src/catalog/directions.js';
import { EVIDENCE_GRADES } from '../src/catalog/types.js';

const tokens = (p: DesignParams) => deriveTokens(p, 'advise').css;
const ALL = new Set(FLOOR_RULES.map((rule) => rule.id));

describe('The component sheet (decision D84): parts and states that the Mockup does not draw', () => {
  it('holds twenty-eight complete records, each with a native element, states, keys, a source, a grade, and a date', () => {
    expect(COMPONENTS.map((c) => c.id)).toEqual(['button', 'link', 'text-field', 'text-area', 'select', 'checkbox', 'radio-group', 'switch', 'dialog', 'disclosure', 'tabs', 'tooltip', 'status-message', 'table', 'card', 'page-states', 'error-summary', 'date-field', 'file-upload', 'slider', 'menu', 'alert-banner', 'badge', 'progress', 'pagination', 'steps', 'icon', 'media-player']);
    expect(new Set(COMPONENTS.map((c) => c.name)).size).toBe(COMPONENTS.length);
    for (const c of COMPONENTS) {
      expect(findComponent(c.id)).toBe(c);
      for (const text of [c.name, c.what, c.element, c.keys]) expect(text.trim().length, c.id).toBeGreaterThan(3);
      expect(c.states.length, c.id).toBeGreaterThanOrEqual(2);
      expect(new Set(c.states.map((s) => s.name)).size, `${c.id}: state names`).toBe(c.states.length);
      expect(EVIDENCE_GRADES).toContain(c.evidence);
      // The sheet is the judgment of the assistant that wrote it; it may not claim more.
      expect(c.evidence).toBe('expert-opinion');
      expect(c.sources.every((s) => s.basis === 'builder' && s.record === undefined)).toBe(true);
      expect(c.reviewed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const id of c.floors) expect(ALL.has(id), `${c.id}: Floor ${id} exists`).toBe(true);
    }
  });

  it('names only design values that tokens.css carries, for every built-in Direction', () => {
    for (const d of [{ id: 'plain', params: DEFAULT_PARAMS }, ...DIRECTIONS]) {
      const values = tokens(d.params);
      const text = componentLines(d.params, values, ALL).join('\n');
      for (const name of text.match(/--[a-z][a-z0-9-]*/g) ?? []) expect(values[name], `${d.id}: ${name}`).toBeDefined();
    }
  });

  it('follows the design: no movement is asked of a design without motion', () => {
    const still = componentLines({ ...DEFAULT_PARAMS, motion: 'none' }, tokens({ ...DEFAULT_PARAMS, motion: 'none' }), ALL).join('\n');
    const moving = componentLines(DEFAULT_PARAMS, tokens(DEFAULT_PARAMS), ALL).join('\n');
    expect(still).not.toMatch(/transition of `--dur|over `--dur|scale\(var\(--press-scale\)\)|shimmer/);
    expect(moving).toMatch(/scale\(var\(--press-scale\)\)/);
  });

  it('names only Floor requirements that the file writes, and makes no claim of compliance (hard rule 8)', () => {
    const withoutPeople = new Set([...ALL].filter((id) => !id.startsWith('A')));
    const text = componentLines(DEFAULT_PARAMS, tokens(DEFAULT_PARAMS), withoutPeople).join('\n');
    expect(text).not.toMatch(/\bA\d+\b/);
    expect(text).toMatch(/\bQ10\b/);
    expect(componentLines(DEFAULT_PARAMS, tokens(DEFAULT_PARAMS), ALL).join('\n')).not.toMatch(/\baccessib|\bcomplian|\bADA\b/);
  });
});
