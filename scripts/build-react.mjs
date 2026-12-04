// Builds the @atliq/ui package (ESM + types via tsup), then adds the shared stylesheet and fonts to its dist.
// Run through `npm run build -w @atliq/ui` or `npm run build:react` from the repo root.
import { copyFile, cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { buildCss } from "./build-css.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkgDir = join(root, "src", "react");

function run(cmd, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} ${args.join(" ")} exited with ${code}`))));
    child.on("error", reject);
  });
}

// 1. The shared CSS first, so the package ships exactly the same file.
await buildCss();

// 2. Library build.
const tsup = join(root, "node_modules", ".bin", "tsup");
await run(tsup, [], pkgDir);

// 3. Stylesheet, fonts and licences next to the JS.
const dist = join(pkgDir, "dist");
await mkdir(join(dist, "fonts"), { recursive: true });
await copyFile(join(root, "dist", "css", "atliq-ui.css"), join(dist, "styles.css"));
await cp(join(root, "dist", "css", "fonts"), join(dist, "fonts"), { recursive: true });
await copyFile(join(root, "dist", "css", "LICENSE-FONTS.txt"), join(pkgDir, "LICENSE-FONTS.txt"));
if (existsSync(join(root, "LICENSE"))) await copyFile(join(root, "LICENSE"), join(pkgDir, "LICENSE"));

// 4. The package README is the repo README (install section applies to both).
if (existsSync(join(root, "README.md"))) await copyFile(join(root, "README.md"), join(pkgDir, "README.md"));

const pkg = JSON.parse(await readFile(join(pkgDir, "package.json"), "utf8"));
await writeFile(join(dist, ".built"), `${pkg.name}@${pkg.version}\n`, "utf8");
console.log(`@atliq/ui ${pkg.version} built: src/react/dist (index.js, index.d.ts, styles.css, fonts/)`);
