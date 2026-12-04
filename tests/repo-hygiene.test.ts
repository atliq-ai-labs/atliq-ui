// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..");
const SKIP_DIRS = new Set(["node_modules", "dist", "coverage", ".git"]);
const TEXT_EXT = /\.(css|js|mjs|ts|tsx|json|md|html|txt|yml|yaml)$/i;
// The kit is a commercial product: it must not refer to any teaching context.
const FORBIDDEN = /\b(training|courses?|cohorts?|learners?|instructors?|simulations?|bootcamps?|curriculum|students?|classroom|lessons?)\b/i;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    const info = statSync(full);
    if (info.isDirectory()) walk(full, out);
    else if (TEXT_EXT.test(name) && name !== "package-lock.json" && info.size < 2_000_000) out.push(full);
  }
  return out;
}

describe("repository hygiene", () => {
  const files = walk(root).filter((f) => !f.endsWith("repo-hygiene.test.ts"));

  it("scans a meaningful number of files", () => {
    expect(files.length).toBeGreaterThan(30);
  });

  it("contains no references to training, courses, cohorts, learners, instructors or simulations", () => {
    const hits: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      text.split("\n").forEach((line, i) => {
        const m = FORBIDDEN.exec(line);
        if (m) hits.push(`${relative(root, file)}:${i + 1}: ${m[0]}`);
      });
    }
    expect(hits).toEqual([]);
  });

  it("uses only fictional brand names in examples (Northwind Outfitters)", () => {
    const real = /\b(amazon|walmart|shopify|stripe|salesforce|zendesk|acme)\b/i;
    const hits: string[] = [];
    for (const file of files) {
      if (/package\.json$/.test(file)) continue;
      const text = readFileSync(file, "utf8");
      const m = real.exec(text);
      if (m) hits.push(`${relative(root, file)}: ${m[0]}`);
    }
    expect(hits).toEqual([]);
  });

  it("vendors fonts locally: no CDN or remote stylesheet is referenced", () => {
    const hits: string[] = [];
    for (const file of files.filter((f) => /\.(css|html)$/.test(f))) {
      const text = readFileSync(file, "utf8");
      if (/fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|unpkg\.com|cdnjs/i.test(text)) hits.push(relative(root, file));
    }
    expect(hits).toEqual([]);
  });

  it("the stylesheet has no border-radius except circles and no shadows", () => {
    const all = readdirSync(join(root, "src", "css"))
      .filter((f) => f.endsWith(".css"))
      .map((f) => readFileSync(join(root, "src", "css", f), "utf8"))
      .join("\n");
    expect(all).not.toMatch(/box-shadow\s*:(?!\s*none)/);
    expect(all).not.toMatch(/text-shadow\s*:(?!\s*none)/);
    expect(all).not.toMatch(/filter\s*:\s*drop-shadow/);
    const radii = [...all.matchAll(/border-radius\s*:\s*([^;]+);/g)].map((m) => (m[1] ?? "").trim());
    expect(radii.length).toBeGreaterThan(0);
    for (const r of radii) expect(["0", "50%"]).toContain(r);
  });
});
