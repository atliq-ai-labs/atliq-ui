/**
 * The halftone motif: value noise through an ordered Bayer matrix, drawn in the theme's foreground colour.
 * A TypeScript port of src/css/halftone.js (same algorithm and options).
 */

export type HalftoneVariant = "field" | "orb" | "rings";

export interface HalftoneOptions {
  variant: HalftoneVariant;
  /** Cell size in CSS px (4 to 16, design range 6 to 10). */
  cell: number;
  seed: number;
  /** Drift speed multiplier; 0 keeps it still. */
  speed: number;
  /** 0 (sparse) to 1 (dense). */
  density: number;
  contrast: number;
  /** Frame cap. */
  fps: number;
}

export const DEFAULT_HALFTONE: HalftoneOptions = {
  variant: "field",
  cell: 8,
  seed: 7,
  speed: 1,
  density: 0.5,
  contrast: 1.4,
  fps: 12,
};

/** The subset of CanvasRenderingContext2D the renderer uses (easy to fake in tests). */
export type HalftoneContext = Pick<CanvasRenderingContext2D, "setTransform" | "clearRect" | "beginPath" | "rect" | "fill" | "fillStyle">;

const QUADRANT = [0, 2, 3, 1];

function buildBayer(): number[][] {
  let m: number[][] = [
    [0, 2],
    [3, 1],
  ];
  for (let n = 2; n < 8; n *= 2) {
    const next: number[][] = [];
    for (let y = 0; y < n * 2; y++) {
      const row: number[] = [];
      for (let x = 0; x < n * 2; x++) {
        const base = (m[y % n]?.[x % n] ?? 0) * 4;
        const quadrant = (y < n ? 0 : 2) + (x < n ? 0 : 1);
        row.push(base + (QUADRANT[quadrant] ?? 0));
      }
      next.push(row);
    }
    m = next;
  }
  const size = m.length * m.length;
  return m.map((row) => row.map((v) => (v + 0.5) / size));
}

export const BAYER_8 = buildBayer();

function hash(ix: number, iy: number, seed: number): number {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function fade(t: number): number {
  return t * t * (3 - 2 * t);
}
function noise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = fade(x - ix);
  const fy = fade(y - iy);
  const a = hash(ix, iy, seed);
  const b = hash(ix + 1, iy, seed);
  const c = hash(ix, iy + 1, seed);
  const d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(x: number, y: number, seed: number): number {
  return noise(x, y, seed) * 0.55 + noise(x * 2.03, y * 2.03, seed + 11) * 0.3 + noise(x * 4.1, y * 4.1, seed + 23) * 0.15;
}
function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

type VariantFn = (nx: number, ny: number, w: number, h: number, t: number, o: HalftoneOptions) => number;

const VARIANTS: Record<HalftoneVariant, VariantFn> = {
  field(nx, ny, _w, _h, t, o) {
    const s = 2.6;
    let v = fbm(nx * s + t * 0.12, ny * s * 0.9 - t * 0.05, o.seed);
    const ridge = 1 - Math.abs(fbm(nx * 1.6 - t * 0.04, ny * 1.6 + 3, o.seed + 5) - 0.5) * 2;
    v = v * 0.7 + ridge * 0.3;
    const bias = 0.35 + 0.65 * (nx * 0.55 + (1 - ny) * 0.45);
    return (v - 0.5) * o.contrast + 0.5 + (o.density - 0.5) + (bias - 0.6) * 0.8;
  },
  orb(nx, ny, w, h, t, o) {
    const aspect = w / h;
    const cx = aspect > 1.15 ? 0.74 : 0.5;
    const cy = 0.5;
    const px = (nx - cx) * aspect;
    const py = ny - cy;
    const rr = Math.min(0.4, 0.4 * aspect);
    const dx = px / rr;
    const dy = py / rr;
    const d2 = dx * dx + dy * dy;
    const ang = -0.38;
    const ex = (dx * Math.cos(ang) + dy * Math.sin(ang)) / 1.5;
    const ey = (-dx * Math.sin(ang) + dy * Math.cos(ang)) / 0.42;
    const ring = Math.abs(Math.sqrt(ex * ex + ey * ey) - 1);
    const inFront = ey > 0 || d2 > 1;
    if (ring < 0.035 && inFront) {
      const phase = Math.atan2(ey, ex);
      return Math.sin(phase * 18 - t * 0.9) > -0.35 ? 1.2 : 0;
    }
    if (d2 < 1) {
      const nz = Math.sqrt(1 - d2);
      const lambert = Math.max(0, dx * -0.45 + dy * -0.55 + nz * 0.7);
      const n = fbm(dx * 2.2 + t * 0.08, dy * 2.2, o.seed);
      return lambert * 0.95 + (n - 0.5) * 0.45 * o.contrast + (o.density - 0.5) * 0.5 - 0.02;
    }
    const dust = fbm(nx * 9 + t * 0.03, ny * 9, o.seed + 31);
    return (dust - 0.62) * 1.3 + (o.density - 0.5) * 0.25 - (Math.sqrt(d2) - 1) * 0.06;
  },
  rings(nx, ny, w, h, t, o) {
    const aspect = w / h;
    const px = (nx - 0.68) * aspect;
    const py = ny - 0.5;
    const dist = Math.sqrt(px * px + py * py);
    const warp = fbm(nx * 3 + t * 0.05, ny * 3, o.seed) * 0.35;
    const band = 0.5 + 0.5 * Math.sin((dist + warp) * 30 - t * 0.5);
    const fadeOut = clamp01(1.15 - dist * 1.1);
    return (band - 0.5) * o.contrast * 0.8 + 0.5 + (o.density - 0.5) - (1 - fadeOut) * 0.7;
  },
};

/** Draws one frame. `seconds` is the animation time (already multiplied by nothing; speed is applied here). */
export function renderHalftone(
  ctx: HalftoneContext,
  width: number,
  height: number,
  dpr: number,
  seconds: number,
  options: HalftoneOptions,
  color: string,
  reducedMotion = false,
): number {
  const cell = options.cell;
  const cols = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const t = reducedMotion ? 0 : seconds * options.speed;
  const fn = VARIANTS[options.variant];
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = color;
  const size = cell >= 8 ? cell - 1 : cell - 0.5;
  let drawn = 0;
  ctx.beginPath();
  for (let y = 0; y < rows; y++) {
    const ny = (y + 0.5) / rows;
    const brow = BAYER_8[y & 7] ?? [];
    for (let x = 0; x < cols; x++) {
      const nx = (x + 0.5) / cols;
      const v = fn(nx, ny, width, height, t, options);
      if (v > (brow[x & 7] ?? 1)) {
        ctx.rect(x * cell, y * cell, size, size);
        drawn += 1;
      }
    }
  }
  ctx.fill();
  return drawn;
}

export interface HalftoneHandle {
  redraw: () => void;
  destroy: () => void;
}

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(REDUCED_QUERY).matches;
}

/**
 * Attaches the animation to a canvas. It pauses while the canvas is off screen or the tab is hidden, and under
 * reduced motion it draws a single still frame. Returns a no-op handle when the canvas has no 2d context.
 */
export function startHalftone(canvas: HTMLCanvasElement, partial: Partial<HalftoneOptions> = {}): HalftoneHandle {
  const options: HalftoneOptions = { ...DEFAULT_HALFTONE, ...partial };
  const ctx = canvas.getContext("2d");
  if (!ctx) return { redraw: () => undefined, destroy: () => undefined };

  let width = 1;
  let height = 1;
  let dpr = 1;
  let color = "#fff";
  let visible = true;
  let raf = 0;
  let last = 0;
  let destroyed = false;
  const t0 = performance.now();

  const measure = () => {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  };
  const readColor = () => {
    const style = window.getComputedStyle(canvas);
    color = style.getPropertyValue("--au-fg").trim() || style.color || "#fff";
  };
  const draw = (now: number) => {
    renderHalftone(ctx, width, height, dpr, (now - t0) / 1000, options, color, prefersReducedMotion());
  };
  const shouldRun = () => visible && !destroyed && !document.hidden && !prefersReducedMotion() && options.speed > 0 && canvas.isConnected;
  const tick = (now: number) => {
    raf = 0;
    if (!shouldRun()) return;
    if (now - last >= 1000 / Math.max(1, options.fps)) {
      last = now;
      draw(now);
    }
    schedule();
  };
  const schedule = () => {
    if (!raf && shouldRun()) raf = window.requestAnimationFrame(tick);
  };
  const redraw = () => {
    if (destroyed) return;
    draw(performance.now());
  };

  measure();
  readColor();
  redraw();

  const resize = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { measure(); redraw(); }) : null;
  resize?.observe(canvas);
  const intersection =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver((entries) => {
          const entry = entries[entries.length - 1];
          if (entry) visible = entry.isIntersecting;
          schedule();
        })
      : null;
  intersection?.observe(canvas);
  const onTheme = () => {
    readColor();
    redraw();
  };
  const mutation = new MutationObserver(onTheme);
  mutation.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const scheme = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: light)") : null;
  scheme?.addEventListener?.("change", onTheme);
  const motion = typeof window.matchMedia === "function" ? window.matchMedia(REDUCED_QUERY) : null;
  const onMotion = () => {
    redraw();
    schedule();
  };
  motion?.addEventListener?.("change", onMotion);
  const onVisibility = () => schedule();
  document.addEventListener("visibilitychange", onVisibility);
  schedule();

  return {
    redraw,
    destroy: () => {
      destroyed = true;
      if (raf) window.cancelAnimationFrame(raf);
      resize?.disconnect();
      intersection?.disconnect();
      mutation.disconnect();
      scheme?.removeEventListener?.("change", onTheme);
      motion?.removeEventListener?.("change", onMotion);
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}
