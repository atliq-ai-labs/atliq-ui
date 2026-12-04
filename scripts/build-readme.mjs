// Generates README.md from docs/README.template.md plus tables derived from the real sources:
// tokens and contrast (src/css/01-tokens.css), classes (src/css/*.css) and the React API (TypeScript types).
// It fails when a CSS class block or an exported symbol is not documented.
import { readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { evaluate, parseThemeBlocks } from "./lib/contrast.mjs";
import { CLASS_GROUPS, STATE_HOOKS } from "./lib/class-docs.mjs";
import { DESCRIPTIONS, EXAMPLES, GROUPS } from "./lib/react-docs.mjs";
import { extractApi, extractTypeShapes, extractTypeNames } from "./lib/react-api.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const esc = (s) => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ");
const code = (s) => (s ? `\`${esc(s)}\`` : "");

/* ---------- Tokens ---------- */
const TOKEN_USE = {
  bg: "Page",
  surface: "Panels, inputs",
  "surface-2": "Hover, selected rows, code",
  line: "Hairlines",
  "line-strong": "Panel borders, dividers that matter",
  control: "Input and control borders (3:1 or better)",
  fg: "Text",
  "fg-2": "Secondary text",
  "fg-3": "Labels, captions",
  "inverse-bg": "Primary buttons, selected tabs, tooltips, error blocks",
  "inverse-fg": "Text on inverse",
  "inverse-fg-2": "Secondary text on inverse",
  "inverse-hover": "Primary button hover",
  focus: "Focus outline colour",
  scrim: "Modal backdrop",
  hatch: "Skeleton and pending hatch lines (8%)",
  "hatch-inverse": "Hatch lines on inverse blocks",
};

function tokensSection(themes) {
  const rows = Object.keys(TOKEN_USE).map((name) => `| \`--au-${name}\` | \`${themes.dark[name]}\` | \`${themes.light[name]}\` | ${TOKEN_USE[name]} |`);
  return `## Tokens

Every value is a CSS custom property prefixed \`--au-\`. The colour tokens are final (see [DESIGN.md](DESIGN.md)); \`control\`, \`inverse-fg-2\`, \`inverse-hover\`, \`hatch\` and \`hatch-inverse\` are additions that keep control borders at 3:1 and give inverse blocks a secondary text colour.

| Token | Dark | Light | Use |
|---|---|---|---|
${rows.join("\n")}

| Token | Value |
|---|---|
| \`--au-font-display\` | \`"Instrument Serif", Georgia, "Times New Roman", serif\` (titles, usually italic) |
| \`--au-font-ui\` | \`"Inter", system-ui, -apple-system, "Segoe UI", sans-serif\` (body, tables, forms) |
| \`--au-font-mono\` | \`"Space Mono", ui-monospace, SFMono-Regular, Consolas, monospace\` (labels, buttons, nav, ids, code) |
| \`--au-fs-label\`, \`-mono\`, \`-dense\`, \`-body\`, \`-16\`, \`-20\`, \`-28\`, \`-44\`, \`-hero\` | 11, 12, 13, 14, 16, 20, 28, 44 and 52 to 96 px (fluid) |
| \`--au-space-1\` to \`--au-space-9\` | 4, 8, 12, 16, 24, 32, 48, 72, 112 px |
| \`--au-max\`, \`--au-gutter\`, \`--au-gap\` | 1280px, 24px (16px on phones), 24px (16px on phones) |
| \`--au-topbar-h\`, \`--au-control-h\`, \`--au-control-h-sm\`, \`--au-row-h\` | 48px, 36px, 32px, 40px |
| \`--au-dur-fast\`, \`--au-dur\`, \`--au-dur-slow\`, \`--au-ease\` | 120ms, 140ms, 160ms, \`cubic-bezier(.2,.7,.2,1)\` (ease-out) |

Radius is 0 everywhere (the mark, the theme dot and avatars are the only circles), borders are 1px hairlines, and there are no shadows: depth is a border or a surface step.
`;
}

/* ---------- Contrast ---------- */
function contrastSection(themes) {
  const dark = evaluate(themes.dark);
  const light = evaluate(themes.light);
  const rows = dark.map((d, i) => `| ${esc(d.label)} | \`${d.fg}\` on \`${d.bg}\` | ${d.ratio.toFixed(2)}:1 | ${light[i].ratio.toFixed(2)}:1 | ${d.min}:1 |`);
  return `## Contrast

\`tests/contrast.test.ts\` reads \`src/css/01-tokens.css\` (all three colour blocks, including the system-light one), composites translucent tokens over their background and asserts WCAG AA for every text and background pairing the stylesheet uses. It also scans the CSS for rules that set a token colour and a token background together and fails if the pairing is not in the verified list. Run \`npm run contrast\` for the full table; current values:

| Pairing | Tokens | Dark | Light | Needs |
|---|---|---|---|---|
${rows.join("\n")}
`;
}

/* ---------- Classes ---------- */
async function classInventory() {
  const dir = join(root, "src", "css");
  const blocks = new Map();
  for (const file of (await readdir(dir)).filter((f) => f.endsWith(".css")).sort()) {
    if (file.startsWith("00-") || file.startsWith("01-")) continue;
    const css = (await readFile(join(dir, file), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
    for (const m of css.matchAll(/\.(au-[a-z0-9]+(?:-[a-z0-9]+)*)((?:__[a-z0-9]+(?:-[a-z0-9]+)*)?)((?:--[a-z0-9]+(?:-[a-z0-9]+)*)?)/g)) {
      const [, block, element, modifier] = m;
      if (!blocks.has(block)) blocks.set(block, { elements: new Set(), modifiers: new Set() });
      const entry = blocks.get(block);
      if (element) entry.elements.add(element + modifier);
      else if (modifier) entry.modifiers.add(modifier);
    }
  }
  return blocks;
}

function classesSection(blocks) {
  const assigned = new Set();
  const out = [];
  for (const group of CLASS_GROUPS) {
    const lines = [`### ${group.title}`, "", "| Class | Elements | Modifiers | Use |", "|---|---|---|---|"];
    for (const row of group.rows) {
      let names;
      let label;
      let note;
      if (Array.isArray(row)) {
        [label, note] = row;
        if (label === "au-col-N") names = [...blocks.keys()].filter((b) => /^au-col-\d+$/.test(b));
        else if (label === "au-tok-*") names = [...blocks.keys()].filter((b) => b.startsWith("au-tok-"));
        else names = blocks.has(label) ? [label] : [];
        if (names.length === 0) throw new Error(`class-docs: ${label} does not exist in the CSS`);
      } else {
        names = [...blocks.keys()].filter((b) => row.pattern.test(b));
        label = row.label;
        note = row.note;
        if (names.length === 0) throw new Error(`class-docs: pattern for ${row.label} matches nothing`);
      }
      const elements = new Set();
      const modifiers = new Set();
      for (const n of names) {
        assigned.add(n);
        blocks.get(n).elements.forEach((e) => elements.add(e));
        blocks.get(n).modifiers.forEach((e) => modifiers.add(e));
      }
      const shown = Array.isArray(row) && !/-N$|\*$/.test(label) ? `\`${label}\`` : `\`${esc(label)}\``;
      lines.push(`| ${shown} | ${[...elements].sort().map((e) => `\`${e}\``).join(" ")} | ${[...modifiers].sort().map((e) => `\`${e}\``).join(" ")} | ${esc(note)} |`);
    }
    out.push(lines.join("\n"));
  }
  const missing = [...blocks.keys()].filter((b) => !assigned.has(b));
  if (missing.length) throw new Error(`class-docs: CSS blocks without documentation: ${missing.join(", ")}`);
  return out.join("\n\n");
}

/* ---------- React API ---------- */
const SHAPES = [
  "StatusKey", "StepStatus", "StepperStep", "TimelineEvent", "DataTableColumn", "SortState", "MenuItemEntry", "MenuEntry", "CommandItem",
  "FileTreeNode", "BreadcrumbItem", "TabItem", "SegmentedOption", "KeyValueItem", "NavItem", "NavLinkRenderProps", "EditorDiagnostic",
  "ToastOptions", "ToastApi", "UseSortResult", "UseThemeResult", "NodeType", "HalftoneVariant", "EditorLanguage",
];

function propsTable(props) {
  if (!props.length) return "_No props of its own beyond the native element attributes._\n";
  const lines = ["| Prop | Type | Description |", "|---|---|---|"];
  for (const p of props) lines.push(`| \`${p.name}${p.optional ? "?" : ""}\` | ${code(p.type.replace(/ \| undefined$/, ""))} | ${esc(p.doc)} |`);
  return lines.join("\n") + "\n";
}

function fence(example) {
  return "```tsx\n" + example + "\n```\n";
}

function reactSection() {
  const { api } = extractApi();
  const byName = new Map(api.map((e) => [e.name, e]));
  const documented = new Set();
  const parts = [];
  parts.push(`## React components

\`@atliq/ui\` renders the classes above. Components accept every native attribute of the element they render (\`className\` is merged, refs are forwarded where it makes sense); the tables list only the props the library adds. Controlled and uncontrolled forms follow one pattern: \`value\` / \`defaultValue\` / \`onValueChange\`. Everything is SSR-safe (no \`window\` access during render).

Import the stylesheet once (\`import "@atliq/ui/styles.css"\`). The package exports ${api.length} runtime symbols and ${extractTypeNames().length} types; each is documented below.
`);
  for (const group of GROUPS) {
    parts.push(`### ${group.title}\n`);
    for (const entry of group.entries) {
      const item = byName.get(entry.name);
      if (!item) throw new Error(`react-docs: ${entry.name} is not exported`);
      documented.add(entry.name);
      const example = EXAMPLES[entry.name];
      if (!example) throw new Error(`react-docs: no example for ${entry.name}`);
      const description = item.doc || DESCRIPTIONS[entry.name] || "";
      if (item.kind === "component") {
        parts.push(`#### \`<${entry.name}>\`\n\n${description}\n\n${propsTable(item.props)}\n${fence(example)}`);
      } else if (item.kind === "hook") {
        parts.push(`#### \`${entry.name}\`\n\n${description}\n\n\`\`\`ts\n${item.signature}\n\`\`\`\n\n${fence(example)}`);
      } else if (item.kind === "function") {
        parts.push(`#### \`${entry.name}\`\n\n${description}\n\n\`\`\`ts\n${item.signature}\n\`\`\`\n\n${fence(example)}`);
      } else {
        parts.push(`#### \`${entry.name}\`\n\n${description}\n\n${fence(example)}`);
      }
      for (const helperName of entry.helpers ?? []) {
        const helper = byName.get(helperName);
        if (!helper) throw new Error(`react-docs: helper ${helperName} is not exported`);
        documented.add(helperName);
        const ex = EXAMPLES[helperName];
        if (!ex) throw new Error(`react-docs: no example for ${helperName}`);
        const sig = helper.signature ?? `const ${helper.name}: ${helper.type}`;
        const text = helper.doc ? `${helper.doc}\n\n` : "";
        parts.push(`##### \`${helperName}\`\n\n${text}\`\`\`ts\n${sig.length > 220 ? sig.slice(0, 217) + "..." : sig}\n\`\`\`\n\n${fence(ex)}`);
      }
    }
  }
  const missing = api.map((e) => e.name).filter((n) => !documented.has(n));
  if (missing.length) throw new Error(`react-docs: exports without a README entry: ${missing.join(", ")}`);

  const shapes = extractTypeShapes(SHAPES);
  const shapeParts = ["### Item and option shapes\n", "The array props above take these shapes.\n"];
  for (const s of shapes) {
    if (s.members) {
      shapeParts.push(`#### \`${s.name}\`\n\n${s.doc ? s.doc + "\n\n" : ""}${propsTable(s.members)}`);
    } else {
      shapeParts.push(`#### \`${s.name}\`\n\n\`\`\`ts\ntype ${s.name} = ${s.definition};\n\`\`\`\n`);
    }
  }
  parts.push(shapeParts.join("\n"));

  parts.push(`### Using with React Router

\`AppShell\` and \`Breadcrumb\` take a render prop so links go through your router:

\`\`\`tsx
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { AppShell } from "@atliq/ui";

export function Layout() {
  const { pathname } = useLocation();
  return (
    <AppShell
      product="AgentBuilder"
      navItems={[{ id: "agents", label: "Agents", href: "/agents" }, { id: "runs", label: "Runs", href: "/runs" }]}
      activePath={pathname}
      renderLink={({ item, className, children }) => (
        <NavLink to={item.href} className={className}>{children}</NavLink>
      )}
    >
      <Outlet />
    </AppShell>
  );
}
\`\`\`

\`className\` already contains \`is-active\` for the current item and \`children\` is the label inside the span that carries the underline.
`);
  return parts.join("\n");
}

/* ---------- Assemble ---------- */
const tokensCss = await readFile(join(root, "src", "css", "01-tokens.css"), "utf8");
const themes = parseThemeBlocks(tokensCss);
let readme = (await readFile(join(root, "docs", "README.template.md"), "utf8")).replace(/\r\n/g, "\n");

const blocks = await classInventory();
const replacements = {
  "<!-- GENERATED:TOKENS -->": tokensSection(themes),
  "<!-- GENERATED:CLASSES -->": classesSection(blocks),
  "<!-- GENERATED:STATE_HOOKS -->": STATE_HOOKS.map(([hook, use]) => `| ${hook} | ${esc(use)} |`).join("\n"),
  "<!-- GENERATED:REACT -->": reactSection(),
  "<!-- GENERATED:CONTRAST -->": contrastSection(themes),
};
for (const [marker, text] of Object.entries(replacements)) {
  if (!readme.includes(marker)) throw new Error(`README template is missing ${marker}`);
  readme = readme.replace(marker, () => text.trimEnd());
}
await writeFile(join(root, "README.md"), readme.trimEnd() + "\n", "utf8");
console.log(`README.md written (${(readme.length / 1024).toFixed(0)} KB)`);
