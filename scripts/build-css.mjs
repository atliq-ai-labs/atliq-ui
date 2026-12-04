// Builds dist/css: one stylesheet (no build-time dependencies for consumers), theme.js, halftone.js,
// vendored woff2 fonts and LICENSE-FONTS.txt.
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = join(root, "src", "css");
const outDir = join(root, "dist", "css");
const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"));

export const FONT_FILES = [
  ["@fontsource/instrument-serif", "instrument-serif-latin-400-normal.woff2"],
  ["@fontsource/instrument-serif", "instrument-serif-latin-400-italic.woff2"],
  ["@fontsource/space-mono", "space-mono-latin-400-normal.woff2"],
  ["@fontsource/space-mono", "space-mono-latin-400-italic.woff2"],
  ["@fontsource/space-mono", "space-mono-latin-700-normal.woff2"],
  ["@fontsource-variable/inter", "inter-latin-wght-normal.woff2"],
];

export async function buildCss() {
  await rm(outDir, { recursive: true, force: true });
  await mkdir(join(outDir, "fonts"), { recursive: true });

  // 1. One stylesheet: every src/css/*.css in filename order.
  const files = (await readdir(srcDir)).filter((f) => f.endsWith(".css")).sort();
  const parts = [];
  for (const file of files) {
    const text = (await readFile(join(srcDir, file), "utf8")).replace(/\r\n/g, "\n").trimEnd();
    parts.push(`/* ==== ${file} ==== */\n${text}\n`);
  }
  const banner = `/*! Atliq UI ${pkg.version} | black and white editorial design system | (c) Atliq AI, all rights reserved | fonts: SIL OFL 1.1 (LICENSE-FONTS.txt) */\n`;
  const css = banner + parts.join("\n");
  await writeFile(join(outDir, "atliq-ui.css"), css, "utf8");

  // 2. Scripts.
  for (const name of ["theme.js", "halftone.js"]) {
    const text = (await readFile(join(srcDir, name), "utf8")).replace(/\r\n/g, "\n");
    await writeFile(join(outDir, name), text, "utf8");
  }

  // 3. Fonts (vendored from @fontsource, OFL).
  for (const [pkgName, file] of FONT_FILES) {
    const from = join(root, "node_modules", pkgName, "files", file);
    if (!existsSync(from)) throw new Error(`Missing font file: ${from} (run npm install)`);
    await copyFile(from, join(outDir, "fonts", file));
  }

  // 4. Font licences.
  const licences = [];
  for (const pkgName of ["@fontsource/instrument-serif", "@fontsource/space-mono", "@fontsource-variable/inter"]) {
    const text = await readFile(join(root, "node_modules", pkgName, "LICENSE"), "utf8");
    licences.push(`==== ${pkgName.replace("@fontsource-variable/", "Inter (variable) / ").replace("@fontsource/", "")} ====\n\n${text.replace(/\r\n/g, "\n").trim()}\n`);
  }
  const header = `Fonts bundled with Atliq UI\n\n` +
    `  Instrument Serif   regular, italic     fonts/instrument-serif-latin-400-*.woff2\n` +
    `  Space Mono         400, 400 italic, 700 fonts/space-mono-latin-*.woff2\n` +
    `  Inter              variable (wght)     fonts/inter-latin-wght-normal.woff2\n\n` +
    `All three are licensed under the SIL Open Font License, Version 1.1. The font files are\n` +
    `redistributed unmodified (Latin subset, woff2) from the @fontsource packages. The OFL texts follow.\n\n`;
  await writeFile(join(outDir, "LICENSE-FONTS.txt"), header + licences.join("\n\n"), "utf8");

  return { outDir, bytes: Buffer.byteLength(css), files: files.length };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("build-css.mjs")) {
  const result = await buildCss();
  console.log(`dist/css built: ${result.files} source files, atliq-ui.css ${(result.bytes / 1024).toFixed(1)} KB`);
}
