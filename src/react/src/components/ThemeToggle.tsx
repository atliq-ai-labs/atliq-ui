import type { ButtonHTMLAttributes } from "react";
import { cx } from "../utils";
import { useTheme } from "../theme";

export type ThemeToggleProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "onClick">;

/**
 * The theme dot: a filled circle that inverts the theme. It reads and writes `data-theme` on `<html>` and the
 * `atliq-theme` key in localStorage (like theme.js) and follows the system until the person chooses.
 */
export function ThemeToggle({ className, ...rest }: ThemeToggleProps) {
  const { theme, toggle } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      {...rest}
      aria-pressed={theme === "light"}
      className={cx("au-theme-dot", className)}
      onClick={toggle}
    />
  );
}
