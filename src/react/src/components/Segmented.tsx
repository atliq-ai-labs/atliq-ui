import { useRef } from "react";
import type { KeyboardEvent, HTMLAttributes, ReactNode } from "react";
import { cx, nextEnabledIndex, useControllableState } from "../utils";

export interface SegmentedOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export interface SegmentedProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> {
  options: SegmentedOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  size?: "sm" | "md";
  block?: boolean;
  /** Required: a radiogroup needs a name. */
  "aria-label": string;
}

/**
 * A radiogroup of buttons with a roving tabindex. Arrow keys move and select, Home and End jump to the ends.
 */
export function Segmented({
  options,
  value,
  defaultValue,
  onValueChange,
  size = "md",
  block,
  className,
  ...rest
}: SegmentedProps) {
  const first = options.find((option) => !option.disabled)?.value;
  const [current, setCurrent] = useControllableState<string | undefined>(value, defaultValue ?? first, (next) => {
    if (next !== undefined) onValueChange?.(next);
  });
  const listRef = useRef<HTMLDivElement>(null);
  const selectedIndex = options.findIndex((option) => option.value === current);
  const tabbable = selectedIndex >= 0 ? selectedIndex : Math.max(0, options.findIndex((option) => !option.disabled));

  function move(index: number) {
    const option = options[index];
    if (!option) return;
    setCurrent(option.value);
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    buttons?.[index]?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const from = selectedIndex >= 0 ? selectedIndex : tabbable;
    const disabled = (i: number) => Boolean(options[i]?.disabled);
    let next = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = nextEnabledIndex(options.length, from, 1, disabled);
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = nextEnabledIndex(options.length, from, -1, disabled);
    else if (event.key === "Home") next = nextEnabledIndex(options.length, -1, 1, disabled);
    else if (event.key === "End") next = nextEnabledIndex(options.length, options.length, -1, disabled);
    if (next < 0) return;
    event.preventDefault();
    move(next);
  }

  return (
    // The group only forwards arrow keys to its roving-tabindex buttons, so it is not focusable itself.
    // eslint-disable-next-line jsx-a11y/interactive-supports-focus
    <div
      {...rest}
      ref={listRef}
      role="radiogroup"
      className={cx("au-segmented", size === "sm" && "au-segmented--sm", block && "au-segmented--block", className)}
      onKeyDown={onKeyDown}
    >
      {options.map((option, index) => {
        const checked = option.value === current;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-disabled={option.disabled ? true : undefined}
            disabled={option.disabled}
            tabIndex={index === tabbable ? 0 : -1}
            className="au-segmented__item"
            data-value={option.value}
            onClick={() => {
              if (!option.disabled) setCurrent(option.value);
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
