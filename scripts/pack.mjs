// Packs both distributions into dist/:
//   dist/atliq-ui-css-<version>.tgz   CSS only: atliq-ui.css, theme.js, halftone.js, fonts/, LICENSE-FONTS.txt
//   dist/atliq-ui-<version>.tgz       the npm package (npm pack of @atliq/ui)
import { mkdir, readFile, readdir, writeFile, rename } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { createTgz } from "./lib/tar.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cssDir = join(root, "dist", "css");
const pkg = JSON.parse(await readFile(join(root, "src", "react", "package.json"), "utf8"));
const version = pkg.version;

export async function packCss() {
  if (!existsSync(join(cssDir, "atliq-ui.css"))) throw new Error("dist/css is missing: run `npm run build:css` first");
  const entries = [];
  for (const name of ["atliq-ui.css", "theme.js", "halftone.js", "LICENSE-FONTS.txt"]) {
    entries.push({ name, data: await readFile(join(cssDir, name)) });
  }
  entries.push({ name: "fonts", dir: true });
  for (const font of (await readdir(join(cssDir, "fonts"))).sort()) {
    entries.push({ name: `fonts/${font}`, data: await readFile(join(cssDir, "fonts", font)) });
  }
  const out = join(root, "dist", `atliq-ui-css-${version}.tgz`);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, createTgz(entries));
  return out;
}

function run(cmd, args, cwd) {
  return new Promise((resolve, reject) => {
    let stdout = "";
    const child = spawn(cmd, args, { cwd, shell: process.platform === "win32", stdio: ["ignore", "pipe", "inherit"] });
    child.stdout.on("data", (d) => (stdout += d));
    child.on("exit", (code) => (code === 0 ? resolve(stdout) : reject(new Error(`${cmd} ${args.join(" ")} exited with ${code}`))));
    child.on("error", reject);
  });
}

export async function packNpm() {
  if (!existsSync(join(root, "src", "react", "dist", "index.js"))) throw new Error("src/react/dist is missing: run `npm run build:react` first");
  const dist = join(root, "dist");
  await mkdir(dist, { recursive: true });
  const stdout = await run("npm", ["pack", "-w", "@atliq/ui", "--pack-destination", dist, "--silent"], root);
  const name = stdout.trim().split(/\r?\n/).pop();
  const expected = `atliq-ui-${version}.tgz`;
  if (name && name !== expected && existsSync(join(dist, name))) await rename(join(dist, name), join(dist, expected));
  return join(dist, expected);
}

if (process.argv[1]?.endsWith("pack.mjs")) {
  const css = await packCss();
  console.log(`packed ${css}`);
  const npm = await packNpm();
  console.log(`packed ${npm}`);
}
