// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..");
const read = (...p: string[]) => readFileSync(join(root, ...p), "utf8");

const cssDir = join(root, "src", "css");
const css = readdirSync(cssDir)
  .filter((f) => f.endsWith(".css"))
  .map((f) => readFileSync(join(cssDir, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, ""))
  .join("\n");
const cssClasses = new Set([...css.matchAll(/\.(au-[a-z0-9_-]+)/g)].map((m) => m[1] as string));

function classTokens(text: string): string[] {
  const found = new Set<string>();
  for (const m of text.matchAll(/class="([^"]*)"/g)) {
    for (const token of (m[1] ?? "").split(/\s+/)) if (token.startsWith("au-")) found.add(token);
  }
  return [...found];
}

describe("style guide", () => {
  const pagesDir = join(root, "styleguide", "pages");
  const files = ["styleguide/shell.html", "styleguide/example.html", ...readdirSync(pagesDir).map((f) => `styleguide/pages/${f}`)];

  it("uses only classes that exist in the stylesheet (no typos)", () => {
    const unknown: string[] = [];
    for (const file of files) {
      for (const token of classTokens(read(file))) if (!cssClasses.has(token)) unknown.push(`${file}: ${token}`);
    }
    expect(unknown).toEqual([]);
  });

  it("the generated index.html is up to date with its fragments", () => {
    const index = read("styleguide", "index.html");
    for (const f of readdirSync(pagesDir)) {
      const fragment = read("styleguide", "pages", f).trim().split("\n")[0] ?? "";
      expect(index).toContain(fragment.trim());
    }
  });

  it("has every page the nav promises, with numbered blocks that have ids", () => {
    const index = read("styleguide", "index.html");
    const pages = [...index.matchAll(/data-page="([a-z-]+)" data-title="([^"]+)"/g)].map((m) => m[1]);
    for (const expected of ["overview", "tokens", "typography", "layout", "buttons", "forms", "status", "navigation", "tables", "overlays", "feedback", "code", "console", "motion"]) {
      expect(pages).toContain(expected);
    }
    const blockIds = [...index.matchAll(/class="sg-block" id="([a-z0-9-]+)"/g)].map((m) => m[1]);
    expect(new Set(blockIds).size).toBe(blockIds.length);
  });

  it("shows every component class group somewhere (live examples)", () => {
    const html = files.map((f) => read(f)).join("\n");
    const used = new Set(classTokens(html));
    const required = ["au-topbar", "au-page-header", "au-panel", "au-stat-grid", "au-list-row", "au-kv", "au-btn", "au-input", "au-select", "au-textarea", "au-check", "au-radio", "au-switch", "au-segmented", "au-search", "au-badge", "au-tabs", "au-table", "au-tag", "au-chip", "au-kbd", "au-tooltip", "au-menu", "au-modal", "au-drawer", "au-toasts", "au-empty", "au-skeleton", "au-code", "au-stepper", "au-timeline", "au-progress", "au-breadcrumb", "au-pagination", "au-cmdk", "au-banner", "au-avatar", "au-node", "au-tree", "au-dropzone", "au-json", "au-editor", "au-hero", "au-section", "au-field"];
    for (const name of required) {
      const hit = [...used].some((u) => u === name || u.startsWith(`${name}__`) || u.startsWith(`${name}--`));
      expect(hit, `no example of ${name}`).toBe(true);
    }
  });

  it("loads the CSS and scripts from dist and never from a CDN", () => {
    for (const file of ["styleguide/shell.html", "styleguide/example.html"]) {
      const html = read(file);
      expect(html).toContain("../dist/css/atliq-ui.css");
      expect(html).toContain("../dist/css/theme.js");
      expect(html).not.toMatch(/(?:src|href)="https?:\/\//);
    }
  });
});

describe("README", () => {
  const readme = existsSync(join(root, "README.md")) ? read("README.md") : "";

  it("exists and documents install, tokens, classes and components", () => {
    for (const heading of ["## Install", "## Tokens", "## Class reference", "## React components", "## Accessibility", "## Contrast"]) {
      expect(readme).toContain(heading);
    }
  });

  it("documents every CSS block (the table is generated from the stylesheet)", () => {
    const blocks = new Set([...cssClasses].map((c) => c.split("__")[0]?.split("--")[0] as string));
    const missing = [...blocks].filter((b) => !readme.includes(b) && !/^au-(col-\d+|tok-|m-0|mt-|mb-|p-|gap-)/.test(b));
    expect(missing).toEqual([]);
  });

  it("documents every export of @atliq/ui with an example", () => {
    const index = read("src", "react", "src", "index.ts");
    const names = [...index.matchAll(/export \{([^}]*)\} from/g)].flatMap((m) => (m[1] ?? "").split(",").map((s) => s.trim()).filter(Boolean));
    expect(names.length).toBeGreaterThan(100);
    const missing = names.filter((n) => !readme.includes(`\`<${n}>\``) && !readme.includes(`\`${n}\``));
    expect(missing).toEqual([]);
  });
});
