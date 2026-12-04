import { forwardRef } from "react";
import type { ButtonHTMLAttributes, HTMLAttributes, ImgHTMLAttributes, ReactNode } from "react";
import { cx, useControllableState } from "../utils";

/** The shared status vocabulary for jobs, builds, approvals and documents. */
export type StatusKey = "running" | "queued" | "waiting" | "succeeded" | "failed" | "cancelled";

export const STATUS_LABELS: Record<StatusKey, string> = {
  running: "Running",
  queued: "Queued",
  waiting: "Waiting",
  succeeded: "Succeeded",
  failed: "Failed",
  cancelled: "Cancelled",
};

const STATUS_CLASS: Record<StatusKey, string> = {
  running: "au-badge--running",
  queued: "au-badge--queued",
  waiting: "au-badge--waiting",
  succeeded: "au-badge--succeeded",
  failed: "au-badge--failed",
  cancelled: "au-badge--cancelled",
};

export interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  status: StatusKey;
  size?: "sm" | "md";
  /** Overrides the default text label (the glyph still follows `status`). */
  children?: ReactNode;
}

/** Text plus a glyph, never colour alone: `● RUNNING`, `○ QUEUED`, `◐ WAITING`, `✓ SUCCEEDED`, `✕ FAILED`, `– CANCELLED`. */
export function StatusBadge({ status, size = "md", className, children, ...rest }: StatusBadgeProps) {
  return (
    <span {...rest} className={cx("au-badge", STATUS_CLASS[status], size === "sm" && "au-badge--sm", className)}>
      {children ?? STATUS_LABELS[status]}
    </span>
  );
}

export type BadgeVariant = "outline" | "neutral" | "solid";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: "sm" | "md";
}

const BADGE_VARIANT_CLASS: Record<BadgeVariant, string | false> = {
  outline: false,
  neutral: "au-badge--neutral",
  solid: "au-badge--solid",
};

/** A generic mono caps label (no status meaning). Use StatusBadge for states. */
export function Badge({ variant = "neutral", size = "md", className, ...rest }: BadgeProps) {
  return <span {...rest} className={cx("au-badge", BADGE_VARIANT_CLASS[variant], size === "sm" && "au-badge--sm", className)} />;
}

export interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  solid?: boolean;
  /** Renders a remove button; the accessible name is "Remove <removeLabel>". */
  onRemove?: () => void;
  removeLabel?: string;
}

export function Tag({ solid, onRemove, removeLabel, className, children, ...rest }: TagProps) {
  const label = removeLabel ?? (typeof children === "string" ? children : "tag");
  return (
    <span {...rest} className={cx("au-tag", solid && "au-tag--solid", className)}>
      {children}
      {onRemove ? <button type="button" className="au-tag__remove" aria-label={`Remove ${label}`} onClick={onRemove} /> : null}
    </span>
  );
}

export function TagList({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={cx("au-taglist", className)} />;
}

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
}

/** A toggle filter chip (`aria-pressed`). */
export const Chip = forwardRef<HTMLButtonElement, ChipProps>(function Chip(
  { pressed, defaultPressed, onPressedChange, onClick, className, type = "button", ...rest },
  ref,
) {
  const [on, setOn] = useControllableState<boolean>(pressed, defaultPressed ?? false, onPressedChange);
  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      aria-pressed={on}
      className={cx("au-chip", className)}
      onClick={(event) => {
        setOn(!on);
        onClick?.(event);
      }}
    />
  );
});

export function Kbd({ className, ...rest }: HTMLAttributes<HTMLElement>) {
  return <kbd {...rest} className={cx("au-kbd", className)} />;
}

export interface KbdSeqProps extends HTMLAttributes<HTMLSpanElement> {
  keys: string[];
}

/** A key combination such as Ctrl K. */
export function KbdSeq({ keys, className, ...rest }: KbdSeqProps) {
  return (
    <span {...rest} className={cx("au-kbd-seq", className)}>
      {keys.map((key, index) => (
        <Kbd key={`${key}-${index}`}>{key}</Kbd>
      ))}
    </span>
  );
}

export interface AvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** Used for the initials and the accessible name. */
  name: string;
  src?: string;
  imgProps?: Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt">;
  size?: "sm" | "md" | "lg";
  inverse?: boolean;
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1] ?? "") : "";
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

const AVATAR_SIZE: Record<"sm" | "md" | "lg", string | false> = { sm: "au-avatar--sm", md: false, lg: "au-avatar--lg" };

/** A circle with mono initials (or a greyscale image). */
export function Avatar({ name, src, imgProps, size = "md", inverse, className, ...rest }: AvatarProps) {
  return (
    <span {...rest} role="img" aria-label={name} className={cx("au-avatar", AVATAR_SIZE[size], inverse && "au-avatar--inverse", className)}>
      {src ? <img {...imgProps} src={src} alt="" /> : initialsOf(name)}
    </span>
  );
}

export function AvatarGroup({ className, ...rest }: HTMLAttributes<HTMLSpanElement>) {
  return <span {...rest} className={cx("au-avatar-group", className)} />;
}
