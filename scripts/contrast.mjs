// Prints the contrast ratio of every text/background pairing in both themes and exits 1 if any fails WCAG AA.
// Usage: npm run contrast
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { evaluate, parseThemeBlocks } from "./lib/contrast.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = await readFile(join(root, "src", "css", "01-tokens.css"), "utf8");
const themes = parseThemeBlocks(css);
let failures = 0;

for (const name of ["dark", "light"]) {
  console.log(`\n${name.toUpperCase()}`);
  console.log("pairing".padEnd(58), "tokens".padEnd(40), "ratio   need  result");
  for (const row of evaluate(themes[name])) {
    if (!row.pass) failures++;
    console.log(
      row.label.padEnd(58),
      `${row.fg} / ${row.bg}`.padEnd(40),
      `${row.ratio.toFixed(2).padStart(5)}:1`,
      `${row.min.toString().padStart(4)}  `,
      row.pass ? "pass" : "FAIL",
    );
  }
}
console.log(failures ? `\n${failures} pairing(s) below WCAG AA` : "\nAll pairings meet WCAG AA in both themes");
process.exit(failures ? 1 : 0);
