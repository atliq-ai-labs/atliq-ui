// npm run build: CSS -> style guide -> React package -> both tarballs.
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildCss } from "./build-css.mjs";
import { buildStyleguide } from "./build-styleguide.mjs";
import { packCss, packNpm } from "./pack.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd: root, stdio: "inherit", shell: process.platform === "win32" });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} ${args.join(" ")} exited with ${code}`))));
    child.on("error", reject);
  });
}

const css = await buildCss();
console.log(`dist/css: atliq-ui.css ${(css.bytes / 1024).toFixed(1)} KB, theme.js, halftone.js, fonts/`);
const guide = await buildStyleguide();
console.log(`styleguide/index.html: ${guide.pages} pages`);
await run("node", ["scripts/build-readme.mjs"]);
await run("node", ["scripts/build-react.mjs"]);
console.log(`packed ${await packCss()}`);
console.log(`packed ${await packNpm()}`);
