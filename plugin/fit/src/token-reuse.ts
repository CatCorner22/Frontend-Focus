// Token reuse: how much of a build's styling comes from design tokens (custom properties) instead of literal values.
// Source: "Frontend Everything", fifth edition, chapter 39f, plan step 6. On 18 builder pages, 73 to 97 percent of color
// declarations used tokens, but 0 to 22 percent of spacing and type-size declarations did; no page reached 90 percent for both.
// The function reads only the text of <style> elements. It never runs the page and never parses style="" attributes.

/** One count: declarations whose value uses var(--...), and declarations whose value is a literal of that kind. */
export interface ReuseCount {
  readonly tokens: number;
  readonly literals: number;
}

/** The result for one build. A share is null when the build has no declaration of that kind. */
export interface TokenReuse {
  readonly colors: ReuseCount;
  readonly sizes: ReuseCount;
  readonly colorShare: number | null;
  readonly sizeShare: number | null;
}

const COLOR_PROPERTY =
  /^(color|background|background-color|border|border-(top|right|bottom|left)|border(-(top|right|bottom|left))?-color|outline|outline-color|fill|stroke|box-shadow|text-decoration-color|caret-color|accent-color)$/;
const SIZE_PROPERTY = /^(font-size|gap|row-gap|column-gap|margin(-(top|right|bottom|left|inline|block)(-(start|end))?)?|padding(-(top|right|bottom|left|inline|block)(-(start|end))?)?)$/;
const COLOR_LITERAL = /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch|oklab|lab|lch)\(|\b(white|black)\b/i;
const SIZE_LITERAL = /\b\d*\.?\d+(px|rem|em)\b/;

const share = (c: ReuseCount): number | null => (c.tokens + c.literals === 0 ? null : c.tokens / (c.tokens + c.literals));

/** Counts token and literal declarations in the build's <style> elements. Rules whose selector contains :root define tokens and are not counted. */
export function tokenReuse(html: string): TokenReuse {
  const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)]
    .map((m) => m[1] ?? '')
    .join(' ')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  const colors = { tokens: 0, literals: 0 };
  const sizes = { tokens: 0, literals: 0 };
  for (const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = rule[1] ?? '';
    if (selector.includes(':root')) continue;
    for (const decl of (rule[2] ?? '').matchAll(/([a-z-]+)\s*:\s*([^;]+)/g)) {
      const property = decl[1] ?? '';
      const value = decl[2] ?? '';
      const usesToken = value.includes('var(--');
      if (COLOR_PROPERTY.test(property)) {
        if (usesToken) colors.tokens++;
        else if (COLOR_LITERAL.test(value)) colors.literals++;
      } else if (SIZE_PROPERTY.test(property)) {
        if (usesToken) sizes.tokens++;
        else if (SIZE_LITERAL.test(value)) sizes.literals++;
      }
    }
  }
  return { colors, sizes, colorShare: share(colors), sizeShare: share(sizes) };
}

/** The proposed rule: at least `minimum` (default 0.9) of color declarations and of size declarations use tokens. A kind with no declarations passes. */
export function tokenReuseHolds(result: TokenReuse, minimum = 0.9): boolean {
  return (result.colorShare === null || result.colorShare >= minimum) && (result.sizeShare === null || result.sizeShare >= minimum);
}
