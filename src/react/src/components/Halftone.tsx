import { useEffect, useRef } from "react";
import type { CanvasHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { cx } from "../utils";
import { startHalftone } from "../halftone-engine";
import type { HalftoneOptions, HalftoneVariant } from "../halftone-engine";

export interface HalftoneProps extends Omit<CanvasHTMLAttributes<HTMLCanvasElement>, "width" | "height"> {
  variant?: HalftoneVariant;
  /** Cell size in CSS px, 6 to 10 by design. */
  cell?: number;
  seed?: number;
  /** Drift speed multiplier; 0 keeps it still. */
  speed?: number;
  density?: number;
  contrast?: number;
  /** Frame cap (default 12). */
  fps?: number;
}

/**
 * The dither motif on a canvas, in the current theme's colours. It sizes itself to its container
 * (give the canvas or its parent a height), pauses off screen, and stops under reduced motion.
 * Decorative unless you pass `aria-label`.
 */
export function Halftone({ variant = "field", cell = 8, seed = 7, speed = 1, density = 0.5, contrast = 1.4, fps = 12, className, ...rest }: HalftoneProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const options: Partial<HalftoneOptions> = { variant, cell, seed, speed, density, contrast, fps };
    const handle = startHalftone(canvas, options);
    return () => handle.destroy();
  }, [variant, cell, seed, speed, density, contrast, fps]);
  const labelled = rest["aria-label"] !== undefined;
  return <canvas {...rest} ref={ref} className={cx("au-halftone", className)} aria-hidden={labelled ? undefined : true} role={labelled ? "img" : undefined} />;
}

/* ------------------------------------------------------------------ Hero */

export interface HeroProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  eyebrow?: ReactNode;
  title: ReactNode;
  /** Second line, quieter. */
  title2?: ReactNode;
  lede?: ReactNode;
  actions?: ReactNode;
  /** Caption in the corner, e.g. "Fig. 0. A dithered orbit". */
  fig?: ReactNode;
  variant?: HalftoneVariant;
  seed?: number;
  cell?: number;
  speed?: number;
}

/** A boxed hero: big italic title on the left, the halftone on the right. */
export function Hero({ eyebrow, title, title2, lede, actions, fig, variant = "orb", seed = 4, cell = 8, speed = 0.8, className, ...rest }: HeroProps) {
  return (
    <section {...rest} className={cx("au-hero", className)}>
      <div className="au-hero__art">
        <Halftone variant={variant} seed={seed} cell={cell} speed={speed} />
      </div>
      <div className="au-hero__body">
        {eyebrow ? <span className="au-hero__eyebrow">{eyebrow}</span> : null}
        <h1 className="au-hero__title">
          {title}
          {title2 ? <span className="au-hero__title-2">{title2}</span> : null}
        </h1>
        {lede ? <p className="au-hero__lede">{lede}</p> : null}
        {actions ? <div className="au-hero__actions">{actions}</div> : null}
      </div>
      {fig ? <span className="au-hero__fig">{fig}</span> : null}
    </section>
  );
}
