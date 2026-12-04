// Assembles styleguide/index.html from styleguide/shell.html and styleguide/pages/*.html.
import { readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "styleguide");

export async function buildStyleguide() {
  const shell = (await readFile(join(dir, "shell.html"), "utf8")).replace(/\r\n/g, "\n");
  const names = (await readdir(join(dir, "pages"))).filter((f) => f.endsWith(".html")).sort();
  const pages = [];
  for (const name of names) {
    pages.push((await readFile(join(dir, "pages", name), "utf8")).replace(/\r\n/g, "\n").trimEnd());
  }
  const html = shell.replace("<!--PAGES-->", pages.join("\n\n"));
  await writeFile(join(dir, "index.html"), html, "utf8");
  return { pages: names.length, bytes: Buffer.byteLength(html) };
}

if (process.argv[1]?.endsWith("build-styleguide.mjs")) {
  const result = await buildStyleguide();
  console.log(`styleguide/index.html assembled from ${result.pages} pages (${(result.bytes / 1024).toFixed(1)} KB)`);
}
