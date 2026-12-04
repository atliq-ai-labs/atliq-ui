// WCAG contrast maths over the Atliq UI tokens. Used by scripts/contrast.mjs and tests/contrast.test.ts.
// It reads the colour blocks of src/css/01-tokens.css (comment-delimited: `/* @theme dark */ ... /* @end */`).

export function parseColor(input) {
  const str = String(input).trim();
  let m = str.match(/^#([0-9a-f]{6})$/i);
  if (m) {
    return { r: parseInt(m[1].slice(0, 2), 16), g: parseInt(m[1].slice(2, 4), 16), b: parseInt(m[1].slice(4, 6), 16), a: 1 };
  }
  m = str.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:\s*[/,]\s*([\d.]+))?\s*\)$/i);
  if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
  throw new Error(`Unsupported colour: ${str}`);
}

/** Composite a (possibly translucent) colour over an opaque background. */
export function over(fg, bg) {
  return {
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  };
}

export function luminance(c) {
  const f = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}

export function ratio(a, b) {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** Returns { dark, light, "system-light" } as maps of token name (without --au-) to raw value. */
export function parseThemeBlocks(css) {
  const themes = {};
  const re = /\/\*\s*@theme\s+([a-z-]+)\s*\*\/([\s\S]*?)\/\*\s*@end\s*\*\//g;
  let m;
  while ((m = re.exec(css))) {
    const vars = {};
    for (const decl of m[2].matchAll(/--au-([a-z0-9-]+)\s*:\s*([^;]+);/g)) vars[decl[1]] = decl[2].trim();
    themes[m[1]] = vars;
  }
  return themes;
}

/**
 * Every text/background pairing the kit uses.
 * kind "text": normal text, 4.5:1 (WCAG 1.4.3 AA). kind "ui": control borders and focus rings, 3:1 (1.4.11).
 * Backgrounds are the page, panels, hover/selected/code surfaces and inverse blocks.
 */
export const PAIRS = [
  // Primary text on every surface.
  ["fg", "bg", "text", "Text on page"],
  ["fg", "surface", "text", "Text on panels and inputs"],
  ["fg", "surface-2", "text", "Text on hover, selected rows and code"],
  // Secondary text.
  ["fg-2", "bg", "text", "Secondary text on page"],
  ["fg-2", "surface", "text", "Secondary text on panels (kbd, segmented, menu hints)"],
  ["fg-2", "surface-2", "text", "Secondary text on hover and code strings"],
  // Labels and captions.
  ["fg-3", "bg", "text", "Labels and captions on page"],
  ["fg-3", "surface", "text", "Labels, placeholders, table headers on panels"],
  ["fg-3", "surface-2", "text", "Labels on selected rows, code comments"],
  // Inverse blocks (primary button, selected tab, tooltip, error block, active menu item).
  ["inverse-fg", "inverse-bg", "text", "Text on inverse"],
  ["inverse-fg-2", "inverse-bg", "text", "Secondary text on inverse"],
  // Inverse blocks with the diagonal hatch pattern (failed badge, hatch banner): worst case is on a hatch line.
  ["inverse-fg", "inverse-bg+hatch-inverse", "text", "Text on hatched inverse (failed badge)"],
  ["inverse-fg-2", "inverse-bg+hatch-inverse", "text", "Secondary text on hatched inverse (hatch banner)"],
  // Non-text.
  ["control", "bg", "ui", "Control border on page"],
  ["control", "surface", "ui", "Control border on panels and inputs"],
  ["control", "surface-2", "ui", "Control border on hover and read-only fields"],
  ["focus", "bg", "ui", "Focus ring on page"],
  ["focus", "surface", "ui", "Focus ring on panels"],
  ["focus", "surface-2", "ui", "Focus ring on hover and selected surfaces"],
  ["inverse-bg", "bg", "ui", "Inverse selection bar and filled controls on page"],
  ["inverse-bg", "surface", "ui", "Inverse selection bar and filled controls on panels"],
];

export const MIN = { text: 4.5, ui: 3 };

function resolve(vars, spec, base) {
  if (spec.includes("+")) {
    const [bgName, overlayName] = spec.split("+");
    return over(parseColor(vars[overlayName]), over(parseColor(vars[bgName]), base ?? parseColor(vars.bg)));
  }
  return parseColor(vars[spec]);
}

/** Evaluate every pair for a theme. Returns [{ fg, bg, kind, label, ratio, min, pass }]. */
export function evaluate(vars) {
  const page = parseColor(vars.bg);
  return PAIRS.map(([fg, bg, kind, label]) => {
    const bgColor = over(resolve(vars, bg, page), page);
    const fgColor = over(resolve(vars, fg, bgColor), bgColor);
    const r = ratio(fgColor, bgColor);
    return { fg, bg, kind, label, ratio: r, min: MIN[kind], pass: r >= MIN[kind] };
  });
}

const TEXT_TOKENS = new Set(["fg", "fg-2", "fg-3", "inverse-fg", "inverse-fg-2"]);
const BG_TOKENS = new Set(["bg", "surface", "surface-2", "inverse-bg"]);

/**
 * Finds `color: var(--au-X)` and `background(-color): var(--au-Y)` declared in the same CSS rule and returns
 * the pairs, so a test can assert that every pairing used in the stylesheet is one that was verified.
 */
export function declaredPairs(cssSources) {
  const found = new Map();
  for (const [file, css] of Object.entries(cssSources)) {
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
    const ruleRe = /([^{}]+)\{([^{}]*)\}/g;
    let m;
    while ((m = ruleRe.exec(stripped))) {
      const selector = m[1].trim();
      const body = m[2];
      if (/^(:root|\[data-theme)/.test(selector)) continue;
      const fg = body.match(/(?:^|[;\s])color\s*:\s*var\(--au-([a-z0-9-]+)\)/);
      const bg = body.match(/background(?:-color)?\s*:\s*var\(--au-([a-z0-9-]+)\)/);
      if (fg && bg && TEXT_TOKENS.has(fg[1]) && BG_TOKENS.has(bg[1])) {
        const key = `${fg[1]}|${bg[1]}`;
        if (!found.has(key)) found.set(key, `${file}: ${selector.replace(/\s+/g, " ").slice(0, 80)}`);
      }
    }
  }
  return found;
}

export function verifiedKeys() {
  return new Set(PAIRS.filter((p) => p[2] === "text").map((p) => `${p[0]}|${p[1]}`));
}
