import { forwardRef, useEffect, useState } from "react";
import type { ButtonHTMLAttributes, FocusEvent, KeyboardEvent, MouseEvent } from "react";
import { cx } from "../utils";
import { Icon } from "./Icon";
import type { IconName } from "./Icon";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: "au-btn--primary",
  secondary: "au-btn--secondary",
  ghost: "au-btn--ghost",
  danger: "au-btn--danger",
};
const SIZE_CLASS: Record<ButtonSize, string | false> = {
  sm: "au-btn--sm",
  md: false,
  lg: "au-btn--lg",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows the hatch progress bar, sets aria-busy and ignores clicks. The label is unchanged. */
  loading?: boolean;
  /** Primary buttons end with an arrow by default (set false to hide it); other variants can opt in. */
  arrow?: boolean;
  block?: boolean;
  /**
   * Danger only: a two-step action. The first click inverts the button and shows `confirmLabel`
   * (name what will be deleted); the second click runs `onClick`. Blur, Escape or 5 s resets it.
   */
  confirm?: boolean;
  confirmLabel?: string;
}

/** Mono 12px square button. Variants: primary (inverse), secondary (hairline), ghost, danger. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "secondary",
    size = "md",
    loading = false,
    arrow,
    block,
    confirm = false,
    confirmLabel = "Confirm",
    className,
    type = "button",
    disabled,
    onClick,
    onBlur,
    onKeyDown,
    children,
    ...rest
  },
  ref,
) {
  const [confirming, setConfirming] = useState(false);
  const twoStep = confirm && variant === "danger";

  useEffect(() => {
    if (!confirming) return undefined;
    const timer = setTimeout(() => setConfirming(false), 5000);
    return () => clearTimeout(timer);
  }, [confirming]);

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (loading || disabled) {
      event.preventDefault();
      return;
    }
    if (twoStep && !confirming) {
      event.preventDefault();
      setConfirming(true);
      return;
    }
    setConfirming(false);
    onClick?.(event);
  }
  function handleBlur(event: FocusEvent<HTMLButtonElement>) {
    if (confirming) setConfirming(false);
    onBlur?.(event);
  }
  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Escape" && confirming) {
      event.stopPropagation();
      setConfirming(false);
    }
    onKeyDown?.(event);
  }

  const noArrow = variant === "primary" && arrow === false;
  const extraArrow = variant !== "primary" && arrow === true;
  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      disabled={disabled}
      aria-busy={loading ? true : undefined}
      data-confirming={confirming ? "true" : undefined}
      className={cx(
        "au-btn",
        VARIANT_CLASS[variant],
        SIZE_CLASS[size],
        block && "au-btn--block",
        noArrow && "au-btn--no-arrow",
        extraArrow && "au-btn--arrow",
        loading && "is-loading",
        confirming && "is-confirming",
        className,
      )}
      onClick={handleClick}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    >
      {confirming ? confirmLabel : children}
    </button>
  );
});

export interface IconButtonProps extends Omit<ButtonProps, "children" | "arrow" | "confirm" | "confirmLabel" | "aria-label"> {
  /** Required: icon-only buttons need an accessible name. */
  "aria-label": string;
  icon: IconName;
}

/** Square icon-only button (36px, or 32px with size="sm"). */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon, variant = "secondary", className, ...rest },
  ref,
) {
  return (
    <Button {...rest} ref={ref} variant={variant} className={cx("au-btn--icon", className)}>
      <Icon name={icon} />
    </Button>
  );
});
