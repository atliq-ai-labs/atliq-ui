import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cx } from "../utils";
import { Halftone } from "./Halftone";
import type { HalftoneVariant } from "../halftone-engine";
import { ListRow } from "./Layout";
import type { ListRowProps } from "./Layout";

/* ------------------------------------------------------------ EmptyState */

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  eyebrow?: ReactNode;
  title: ReactNode;
  /** Names the next step. */
  description?: ReactNode;
  /** Buttons: the first is the primary next step. */
  actions?: ReactNode;
  /** Suggestions shown as list rows below. */
  suggestions?: ListRowProps[];
  /** Custom art; default is the halftone field. Pass `false` for none. */
  art?: ReactNode | false;
  halftone?: HalftoneVariant;
  seed?: number;
  /** Smaller, without art. */
  compact?: boolean;
  center?: boolean;
}

/** Every empty state names the next step and offers it as a button; the halftone replaces an illustration. */
export function EmptyState({
  eyebrow,
  title,
  description,
  actions,
  suggestions,
  art,
  halftone = "field",
  seed = 12,
  compact,
  center,
  className,
  ...rest
}: EmptyStateProps) {
  const showArt = !compact && art !== false;
  return (
    <div {...rest} className={cx("au-empty", compact && "au-empty--compact", center && "au-empty--center", className)}>
      <div className="au-empty__body">
        {eyebrow ? <span className="au-empty__eyebrow">{eyebrow}</span> : null}
        <h2 className="au-empty__title">{title}</h2>
        {description ? <p className="au-empty__desc">{description}</p> : null}
        {actions ? <div className="au-empty__actions">{actions}</div> : null}
      </div>
      {showArt ? <div className="au-empty__art">{art ?? <Halftone variant={halftone} seed={seed} />}</div> : null}
      {suggestions && suggestions.length > 0 ? (
        <div className="au-empty__suggestions au-list">
          {suggestions.map((suggestion, index) => (
            <ListRow key={index} {...suggestion} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* --------------------------------------------------------------- Skeleton */

export type SkeletonVariant = "text" | "title" | "block" | "row";

export interface SkeletonProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: SkeletonVariant;
  /** Width as a CSS length or percentage. */
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
}

const SKELETON_VARIANT: Record<SkeletonVariant, string> = {
  text: "au-skeleton--text",
  title: "au-skeleton--title",
  block: "au-skeleton--block",
  row: "au-skeleton--row",
};

/** A diagonal hatch placeholder (no shimmer under reduced motion). Decorative: hidden from assistive tech. */
export function Skeleton({ variant = "text", width, height, className, style, ...rest }: SkeletonProps) {
  return (
    <span
      {...rest}
      aria-hidden="true"
      style={{ ...style, width, height }}
      className={cx("au-skeleton", SKELETON_VARIANT[variant], className)}
    />
  );
}

export interface SkeletonStackProps extends HTMLAttributes<HTMLDivElement> {
  /** Announced to screen readers while loading (default "Loading"). */
  label?: string;
}

/** Groups skeletons and marks the region busy. */
export function SkeletonStack({ label = "Loading", className, children, ...rest }: SkeletonStackProps) {
  return (
    <div {...rest} role="status" aria-busy="true" className={cx("au-skeleton-stack", className)}>
      <span className="au-sr-only">{label}</span>
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------- Banner */

export type BannerVariant = "alert" | "hatch" | "note" | "success";

export interface BannerProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** alert: inverse with `!`; hatch: inverse, hatched; note: bordered with `i`; success: bordered with a check. */
  variant?: BannerVariant;
  title?: ReactNode;
  actions?: ReactNode;
  onDismiss?: () => void;
}

const BANNER_VARIANT: Record<BannerVariant, string | false> = {
  alert: false,
  hatch: "au-banner--hatch",
  note: "au-banner--note",
  success: "au-banner--success",
};

/** An inverse block with `!` for things that need attention; quieter bordered variants for notes. */
export function Banner({ variant = "alert", title, actions, onDismiss, className, children, ...rest }: BannerProps) {
  const urgent = variant === "alert" || variant === "hatch";
  return (
    <div {...rest} role={rest.role ?? (urgent ? "alert" : "status")} className={cx("au-banner", BANNER_VARIANT[variant], className)}>
      <div className="au-banner__body">
        {title ? <span className="au-banner__title">{title}</span> : null}
        {children ? <span className="au-banner__text">{children}</span> : null}
        {actions ? <div className="au-banner__actions">{actions}</div> : null}
      </div>
      {onDismiss ? <button type="button" className="au-banner__close" aria-label="Dismiss" onClick={onDismiss} /> : null}
    </div>
  );
}
