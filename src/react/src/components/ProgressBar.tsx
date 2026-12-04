import { useId } from "react";
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cx } from "../utils";

export interface ProgressBarProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** 0 to `max`. Leave undefined for an indeterminate bar. */
  value?: number;
  max?: number;
  label?: ReactNode;
  /** Show the percentage next to the label. */
  showValue?: boolean;
  /** Animate the hatch while work is in progress. */
  active?: boolean;
  /** A solid fill instead of hatch. */
  solid?: boolean;
  size?: "sm" | "md";
}

/** A hatch-filled bar with `role="progressbar"`. Give it a visible `label` or an `aria-label`. */
export function ProgressBar({ value, max = 100, label, showValue, active, solid, size = "md", className, style, ...rest }: ProgressBarProps) {
  const labelId = useId();
  const indeterminate = value === undefined;
  const pct = indeterminate ? 0 : Math.round(Math.min(Math.max(value / max, 0), 1) * 100);
  const merged = { ...style, "--au-progress": `${pct}%` } as CSSProperties;
  // A progressbar takes its name from aria-label or aria-labelledby, not from its content.
  const labelledBy = rest["aria-labelledby"] ?? (label && !rest["aria-label"] ? labelId : undefined);
  return (
    <div
      {...rest}
      aria-labelledby={labelledBy}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={indeterminate ? undefined : value}
      aria-valuetext={indeterminate ? "Working" : `${pct}%`}
      style={merged}
      className={cx(
        "au-progress",
        indeterminate && "au-progress--indeterminate",
        active && !indeterminate && "au-progress--active",
        solid && "au-progress--solid",
        size === "sm" && "au-progress--sm",
        className,
      )}
    >
      {label || showValue ? (
        <div className="au-progress__head">
          <span id={labelId}>{label}</span>
          {showValue && !indeterminate ? <span className="au-num">{pct}%</span> : null}
        </div>
      ) : null}
      <div className="au-progress__track">
        <div className="au-progress__bar" />
      </div>
    </div>
  );
}
