import type { HTMLAttributes } from "react";
import { cx } from "../utils";

/** Every glyph defined in src/css/02-glyphs.css. */
export const ICON_NAMES = [
  "arrow",
  "arrow-left",
  "arrow-up",
  "arrow-down",
  "arrow-up-right",
  "check",
  "cross",
  "plus",
  "minus",
  "chevron-down",
  "chevron-up",
  "chevron-right",
  "chevron-left",
  "dots",
  "exclam",
  "info",
  "play",
  "stop",
  "slash",
  "file",
  "folder",
  "grip",
  "copy",
  "search",
  "node-llm",
  "node-agent",
  "node-tool",
  "node-branch",
  "node-approval",
  "node-end",
] as const;

export type IconName = (typeof ICON_NAMES)[number];
export type IconSize = "sm" | "md" | "lg" | "xl";

export interface IconProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  name: IconName;
  size?: IconSize;
  /** Accessible name. Without it the glyph is decorative (aria-hidden). */
  label?: string;
}

const SIZE_CLASS: Record<IconSize, string | false> = {
  sm: "au-ic--sm",
  md: false,
  lg: "au-ic--lg",
  xl: "au-ic--xl",
};

/** A glyph drawn with a clip-path polygon (no icon font, no data URI). */
export function Icon({ name, size = "md", label, className, ...rest }: IconProps) {
  return (
    <span
      {...rest}
      className={cx("au-ic", `au-ic--${name}`, SIZE_CLASS[size], className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
