// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ICON_NAMES } from "../src/components/Icon";
import { NODE_TYPES } from "../src/components/NodeCard";
import { STATUS_LABELS } from "../src/components/Badge";

const here = dirname(fileURLToPath(import.meta.url));
const srcDir = join(here, "..", "src");
const cssDir = join(here, "..", "..", "css");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const cssClasses = (() => {
  const set = new Set<string>();
  for (const file of readdirSync(cssDir).filter((f) => f.endsWith(".css"))) {
    const text = readFileSync(join(cssDir, file), "utf8");
    for (const match of text.matchAll(/\.(au-[a-z0-9_-]+)/g)) {
      if (match[1]) set.add(match[1]);
    }
  }
  return set;
})();

// Static class names appear as string literals; custom properties (--au-*) are not classes.
const CLASS_TOKEN = /(?<![-\w])au-[a-z0-9]+(?:(?:--|__|-)[a-z0-9]+)*/g;

describe("css contract: every au-* class the components render exists in src/css", () => {
  const sources = walk(srcDir).filter((f) => /\.tsx?$/.test(f));

  it("finds the stylesheet and the sources", () => {
    expect(cssClasses.size).toBeGreaterThan(300);
    expect(sources.length).toBeGreaterThan(30);
  });

  it("has a CSS rule for each static class name used in the sources", () => {
    const missing: string[] = [];
    for (const file of sources) {
      // Comments may mention wildcards such as au-tok-*; only code counts.
      const text = readFileSync(file, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/(^|[^:])\/\/.*$/gm, "$1");
      for (const token of new Set(text.match(CLASS_TOKEN) ?? [])) {
        if (!cssClasses.has(token)) missing.push(`${file.slice(srcDir.length + 1)}: ${token}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("has a CSS rule for every glyph in ICON_NAMES", () => {
    for (const name of ICON_NAMES) expect(cssClasses.has(`au-ic--${name}`), `au-ic--${name}`).toBe(true);
  });

  it("has CSS for every node type and status", () => {
    for (const type of NODE_TYPES) {
      expect(cssClasses.has(`au-node--${type}`), `au-node--${type}`).toBe(true);
      expect(cssClasses.has(`au-ic--node-${type}`), `au-ic--node-${type}`).toBe(true);
    }
    for (const status of Object.keys(STATUS_LABELS)) {
      expect(cssClasses.has(`au-badge--${status}`), `au-badge--${status}`).toBe(true);
      expect(cssClasses.has(`au-timeline__item--${status}`), `au-timeline__item--${status}`).toBe(true);
    }
  });
});
