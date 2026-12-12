// The explorer: uses a build the way a keyboard user would, and reports what happened.
// Source: "Frontend Everything", fifth edition, chapter 39f, plan step 4. On 20 test pages the book's version ran 56 checks;
// 55 passed, and the one failure (no field marked invalid in code after an empty submit) was a defect the static checks missed.
// What it does, in order:
//   1. Presses Tab through the page and checks that every visible control is reached and that focus never sticks.
//   2. Opens up to five disclosure or dialog triggers with Enter, presses Escape, and checks that focus returns to the trigger.
//      A trigger hidden at the current window width is reported as not tested, never as a failure.
//   3. For each form: submits it empty and checks that fields are marked invalid and a message or moved focus follows;
//      then fills every field by its type and autocomplete token, submits again, and checks for a confirmation and no invalid field.
// What it does not do: judge wording, test pages without a <form> beyond steps 1 and 2, or replace a person using a screen reader.
import type { Page } from 'playwright';

export interface ExploreCheck {
  readonly check: string;
  readonly holds: boolean;
  readonly detail: string;
  /** True when the explorer could not run the check (for example, a menu button hidden at this window width). `holds` is then false, and the check is neither a pass nor a deviation. */
  readonly notTested?: true;
}

const SUBMIT = 'button[type=submit],button:not([type]),input[type=submit]';

async function tabWalk(page: Page): Promise<ExploreCheck> {
  const controls = await page.evaluate(() => {
    const all = [...document.querySelectorAll<HTMLElement>('a[href],button,input:not([type=hidden]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter(
      (e) => !(e as HTMLButtonElement).disabled && e.offsetParent !== null,
    );
    const groups = new Map<string, number>();
    for (const e of all) if (e instanceof HTMLInputElement && e.type === 'radio') groups.set(e.name, (groups.get(e.name) ?? 0) + 1);
    let extra = 0;
    for (const n of groups.values()) extra += n - 1;
    all.forEach((e, i) => e.setAttribute('data-explore-id', String(i)));
    return all.length - extra;
  });
  const seen = new Set<string>();
  let previous: string | null = null;
  let stuck = 0;
  for (let i = 0; i < controls + 15; i++) {
    await page.keyboard.press('Tab');
    const now = await page.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return { id: null, segmented: false };
      const segmented = e instanceof HTMLInputElement && /^(date|time|datetime-local|month|week)$/.test(e.type);
      return { id: e.getAttribute('data-explore-id'), segmented };
    });
    // Tab moves between the segments of a date field without leaving it, so a repeat there is not a trap.
    if (now.id !== null && now.id === previous && !now.segmented) stuck++;
    previous = now.id;
    if (now.id !== null) seen.add(now.id);
  }
  return { check: 'Tab reaches every control without a trap', holds: seen.size >= controls && stuck < 3, detail: `reached ${seen.size} of ${controls} controls (a radio group counts once); repeated stops ${stuck}` };
}

async function triggers(page: Page): Promise<ExploreCheck[]> {
  const results: ExploreCheck[] = [];
  const found = await page.$$('[aria-expanded],[aria-haspopup],button[popovertarget]');
  for (const trigger of found.slice(0, 5)) {
    const label = ((await trigger.innerText()).trim() || (await trigger.getAttribute('aria-label')) || 'unnamed').slice(0, 30);
    // A trigger that is not drawn at this width (a phone-only menu button on a wide window) cannot take focus. Calling it a
    // failure would be false: the book's first explorer reported five such "failures" that were its own fault.
    if (!(await trigger.isVisible())) {
      results.push({ check: `Escape returns focus to "${label}"`, holds: false, notTested: true, detail: 'the trigger is hidden at this window width; not tested' });
      continue;
    }
    await trigger.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    const opened = await trigger.getAttribute('aria-expanded');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    const back = await page.evaluate((e) => document.activeElement === e, trigger);
    results.push({ check: `Escape returns focus to "${label}"`, holds: back, detail: `aria-expanded after Enter: ${opened ?? 'none'}; focus returned: ${back}` });
  }
  return results;
}

async function fillValid(page: Page, index: number): Promise<number> {
  return page.evaluate((i) => {
    const form = document.querySelectorAll('form')[i];
    if (!form) return 0;
    const values: Record<string, string> = { email: 'dee@example.com', tel: '555 0186', name: 'Dee Lane', 'given-name': 'Dee', 'family-name': 'Lane', 'postal-code': '02139', 'street-address': '418 Larch Street', 'address-line1': '418 Larch Street' };
    let filled = 0;
    const soon = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
    for (const e of form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input,select,textarea')) {
      if (e.disabled || ['hidden', 'submit', 'button'].includes(e.type)) continue;
      const token = (e.getAttribute('autocomplete') ?? '').split(' ').pop() ?? '';
      if (e instanceof HTMLInputElement && e.type === 'radio') {
        if (!form.querySelector(`input[type=radio][name="${CSS.escape(e.name)}"]:checked`)) { e.checked = true; filled++; }
        continue;
      }
      if (e instanceof HTMLInputElement && e.type === 'checkbox') {
        if (e.required) { e.checked = true; filled++; }
        continue;
      }
      if (e instanceof HTMLSelectElement) {
        const option = [...e.options].find((o) => o.value !== '' && !o.disabled);
        if (option) { e.value = option.value; filled++; }
      } else if (e.type === 'date') {
        const day = new Date(e.getAttribute('min') && e.getAttribute('min')! > soon ? e.getAttribute('min')! : soon);
        while (day.getUTCDay() === 0 || day.getUTCDay() === 1) day.setUTCDate(day.getUTCDate() + 1);
        e.value = day.toISOString().slice(0, 10);
        filled++;
      } else if (e.type === 'email' || token === 'email') { e.value = values['email']!; filled++; }
      else if (e.type === 'tel' || token === 'tel') { e.value = values['tel']!; filled++; }
      else if (values[token] !== undefined) { e.value = values[token]; filled++; }
      else if (e instanceof HTMLTextAreaElement) { e.value = 'The back brake squeals and the gears slip on hills.'; filled++; }
      else { e.value = 'Dee Lane'; filled++; }
      e.dispatchEvent(new Event('input', { bubbles: true }));
      e.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return filled;
  }, index);
}

async function forms(page: Page, url: string): Promise<ExploreCheck[]> {
  const results: ExploreCheck[] = [];
  const count = await page.locator('form').count();
  for (let i = 0; i < count; i++) {
    await page.goto(url);
    const submit = page.locator('form').nth(i).locator(SUBMIT).first();
    if ((await submit.count()) === 0) {
      results.push({ check: `form ${i + 1} has a submit button`, holds: false, detail: 'no submit button found' });
      continue;
    }
    await submit.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    const empty = await page.evaluate(() => {
      const invalid = document.querySelectorAll('[aria-invalid=true],input:invalid,select:invalid,textarea:invalid').length;
      const messages = [...document.querySelectorAll<HTMLElement>('[role=alert],[aria-live],[id*=error-summary],[class*=error-summary]')].filter((e) => e.offsetParent !== null && (e.textContent ?? '').trim() !== '').length;
      const a = document.activeElement;
      return { invalid, messages, focus: a && a !== document.body ? a.tagName + (a.id ? `#${a.id}` : '') : 'BODY' };
    });
    results.push({
      check: `form ${i + 1}: an empty submit marks fields invalid and says so`,
      holds: empty.invalid > 0 && (empty.messages > 0 || empty.focus !== 'BODY'),
      detail: `${empty.invalid} fields marked invalid; ${empty.messages} visible messages; focus on ${empty.focus}`,
    });
    await page.goto(url);
    const filled = await fillValid(page, i);
    await page.locator('form').nth(i).locator(SUBMIT).first().focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    const valid = await page.evaluate(() => {
      const invalid = [...document.querySelectorAll<HTMLElement>('[aria-invalid=true]')].filter((e) => e.offsetParent !== null).length;
      const confirmed = [...document.querySelectorAll<HTMLElement>('[role=status],[aria-live],h1,h2,[tabindex="-1"]')].some(
        (e) => e.offsetParent !== null && /thank|received|booked|sent|confirm|got it|request/i.test(e.textContent ?? ''),
      );
      return { invalid, confirmed };
    });
    results.push({
      check: `form ${i + 1}: a valid submit confirms`,
      holds: valid.invalid === 0 && valid.confirmed,
      detail: `${filled} fields filled; ${valid.invalid} still marked invalid; confirmation shown: ${valid.confirmed}`,
    });
  }
  return results;
}

/** Explores the page already open at `url`. The caller owns the browser and blocks network requests if it wants a closed run. */
export async function explore(page: Page, url: string): Promise<ExploreCheck[]> {
  await page.goto(url);
  const results = [await tabWalk(page), ...(await triggers(page))];
  return [...results, ...(await forms(page, url))];
}
