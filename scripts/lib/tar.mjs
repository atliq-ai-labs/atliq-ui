// Minimal deterministic ustar writer (no dependencies) so the CSS-only archive builds the same everywhere.
import { gzipSync } from "node:zlib";

const BLOCK = 512;

function field(value, length) {
  const buf = Buffer.alloc(length);
  buf.write(value, 0, "ascii");
  return buf;
}
function octal(value, length) {
  return field(value.toString(8).padStart(length - 1, "0"), length);
}

function header(name, size, isDir, mtime) {
  const h = Buffer.alloc(BLOCK);
  if (Buffer.byteLength(name) > 100) throw new Error(`Path too long for ustar: ${name}`);
  field(name, 100).copy(h, 0);
  octal(isDir ? 0o755 : 0o644, 8).copy(h, 100);
  octal(0, 8).copy(h, 108); // uid
  octal(0, 8).copy(h, 116); // gid
  octal(size, 12).copy(h, 124);
  octal(mtime, 12).copy(h, 136);
  h.fill(0x20, 148, 156); // checksum placeholder
  h.write(isDir ? "5" : "0", 156, "ascii");
  h.write("ustar", 257, "ascii");
  h.write("00", 263, "ascii");
  let sum = 0;
  for (const byte of h) sum += byte;
  h.write(sum.toString(8).padStart(6, "0") + "\0 ", 148, "ascii");
  return h;
}

/** entries: [{ name: "fonts/", dir: true } | { name: "atliq-ui.css", data: Buffer }] */
export function createTgz(entries, mtime = 1796083200) {
  const chunks = [];
  for (const entry of entries) {
    if (entry.dir) {
      chunks.push(header(entry.name.endsWith("/") ? entry.name : `${entry.name}/`, 0, true, mtime));
      continue;
    }
    const data = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data);
    chunks.push(header(entry.name, data.length, false, mtime), data);
    const pad = (BLOCK - (data.length % BLOCK)) % BLOCK;
    if (pad) chunks.push(Buffer.alloc(pad));
  }
  chunks.push(Buffer.alloc(BLOCK * 2));
  return gzipSync(Buffer.concat(chunks), { level: 9 });
}
