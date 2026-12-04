// @vitest-environment node
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain ES module without types
import { declaredPairs, evaluate, MIN, PAIRS, parseThemeBlocks, ratio, parseColor, verifiedKeys } from "../scripts/lib/contrast.mjs";

const cssDir = join(__dirname, "..", "src", "css");
const tokensCss = readFileSync(join(cssDir, "01-tokens.css"), "utf8");
const themes = parseThemeBlocks(tokensCss) as Record<string, Record<string, string>>;

interface Row {
  fg: string;
  bg: string;
  label: string;
  ratio: number;
  min: number;
  pass: boolean;
}

describe("design tokens match the brief", () => {
  const brief: Record<string, [string, string]> = {
    bg: ["#111110", "#f6f6f2"],
    surface: ["#1a1a19", "#ffffff"],
    "surface-2": ["#252524", "#ededeb"],
    line: ["rgb(246 246 242 / 0.14)", "rgb(17 17 16 / 0.17)"],
    "line-strong": ["rgb(246 246 242 / 0.32)", "rgb(17 17 16 / 0.35)"],
    fg: ["#f6f6f2", "#111110"],
    "fg-2": ["#c4c4bd", "#3a3a38"],
    "fg-3": ["#8e8e87", "#6b6862"],
    "inverse-bg": ["#f6f6f2", "#111110"],
    "inverse-fg": ["#111110", "#f6f6f2"],
    focus: ["#f6f6f2", "#111110"],
    scrim: ["rgb(0 0 0 / 0.6)", "rgb(17 17 16 / 0.35)"],
  };
  for (const [token, [dark, light]] of Object.entries(brief)) {
    it(`--au-${token} keeps its final value in both themes`, () => {
      expect(themes["dark"]?.[token]).toBe(dark);
      expect(themes["light"]?.[token]).toBe(light);
    });
  }

  it("the system-light block is identical to the light block", () => {
    expect(themes["system-light"]).toEqual(themes["light"]);
  });

  it("both themes define the same set of tokens", () => {
    expect(Object.keys(themes["dark"] ?? {}).sort()).toEqual(Object.keys(themes["light"] ?? {}).sort());
  });

  it("has no accent colour: every token is a neutral or warm grey (channel spread of 12 or less)", () => {
    for (const theme of ["dark", "light"]) {
      for (const [name, value] of Object.entries(themes[theme] ?? {})) {
        if (!/^(#|rgb)/.test(value)) continue;
        const c = parseColor(value) as { r: number; g: number; b: number };
        const spread = Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
        expect(spread, `${theme} --au-${name} ${value}`).toBeLessThanOrEqual(12);
      }
    }
  });
});

describe("WCAG AA contrast", () => {
  for (const theme of ["dark", "light", "system-light"]) {
    describe(`${theme} theme`, () => {
      const rows = evaluate(themes[theme]) as Row[];
      for (const row of rows) {
        it(`${row.label}: ${row.fg} on ${row.bg} is at least ${row.min}:1`, () => {
          expect(row.ratio, `${row.ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(row.min);
        });
      }
    });
  }

  it("covers text, secondary text, labels, inverse and non-text pairings", () => {
    expect(PAIRS.length).toBeGreaterThanOrEqual(20);
    expect(MIN.text).toBe(4.5);
    expect(MIN.ui).toBe(3);
  });

  it("uses the WCAG formula (black on white is 21:1)", () => {
    expect(ratio(parseColor("#000000"), parseColor("#ffffff"))).toBeCloseTo(21, 5);
  });
});

describe("every text/background pairing declared together in the stylesheet was verified", () => {
  const sources: Record<string, string> = {};
  for (const file of readdirSync(cssDir).filter((f) => f.endsWith(".css") && f !== "01-tokens.css" && f !== "00-fonts.css")) {
    sources[file] = readFileSync(join(cssDir, file), "utf8");
  }
  const pairs = declaredPairs(sources) as Map<string, string>;
  const verified = verifiedKeys() as Set<string>;

  it("finds the pairings (sanity)", () => {
    expect(pairs.size).toBeGreaterThan(3);
  });

  for (const [key, where] of pairs) {
    it(`${key.replace("|", " on ")} (${where})`, () => {
      expect(verified.has(key), `add [${key.split("|").join(", ")}] to PAIRS in scripts/lib/contrast.mjs`).toBe(true);
    });
  }
});
