import { useRef, useState } from "react";
import type { HTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { cx, nextEnabledIndex, useControllableState } from "../utils";

export type StepStatus = "done" | "active" | "waiting" | "failed" | "skipped" | "pending";

const STEP_CLASS: Record<StepStatus, string> = {
  done: "is-done",
  active: "is-active",
  waiting: "is-waiting",
  failed: "is-failed",
  skipped: "is-skipped",
  pending: "is-pending",
};

const STEP_TEXT: Record<StepStatus, string> = {
  done: "Done",
  active: "In progress",
  waiting: "Waiting",
  failed: "Failed",
  skipped: "Skipped",
  pending: "Not started",
};

export interface StepperStep {
  id: string;
  label: ReactNode;
  /** Small mono text under the label: a duration or state. */
  meta?: ReactNode;
  status?: StepStatus;
  disabled?: boolean;
}

export interface StepperProps extends Omit<HTMLAttributes<HTMLOListElement>, "onSelect"> {
  steps: StepperStep[];
  selectedId?: string | null;
  defaultSelectedId?: string | null;
  onSelect?: (id: string) => void;
  /** Required: a stage strip needs a name. */
  "aria-label": string;
}

/**
 * The horizontal stage strip (typically 8 stages) joined by hairlines. Each stage is a button that sets
 * `aria-pressed`; the running stage carries `aria-current="step"`. Arrow keys move focus, Enter or Space selects.
 */
export function Stepper({ steps, selectedId, defaultSelectedId, onSelect, className, ...rest }: StepperProps) {
  const [selected, setSelected] = useControllableState<string | null>(selectedId, defaultSelectedId ?? null, (next) => {
    if (next) onSelect?.(next);
  });
  const selectedIndex = steps.findIndex((step) => step.id === selected);
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const tabbable = focusIndex ?? (selectedIndex >= 0 ? selectedIndex : Math.max(0, steps.findIndex((s) => !s.disabled)));

  function buttons(): HTMLButtonElement[] {
    return Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>(".au-step__btn") ?? []);
  }
  function focusStep(index: number) {
    setFocusIndex(index);
    buttons()[index]?.focus();
  }
  function onKeyDown(event: KeyboardEvent<HTMLOListElement>) {
    const current = buttons().findIndex((button) => button === document.activeElement);
    if (current < 0) return;
    const disabled = (i: number) => Boolean(steps[i]?.disabled);
    let next = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = nextEnabledIndex(steps.length, current, 1, disabled);
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = nextEnabledIndex(steps.length, current, -1, disabled);
    else if (event.key === "Home") next = nextEnabledIndex(steps.length, -1, 1, disabled);
    else if (event.key === "End") next = nextEnabledIndex(steps.length, steps.length, -1, disabled);
    if (next < 0) return;
    event.preventDefault();
    focusStep(next);
  }

  return (
    // The list only forwards arrow keys to the stage buttons it contains.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <ol {...rest} ref={listRef} className={cx("au-stepper", className)} onKeyDown={onKeyDown}>
      {steps.map((step, index) => {
        const status = step.status ?? "pending";
        const isSelected = step.id === selected;
        return (
          <li key={step.id} className={cx("au-step", STEP_CLASS[status])}>
            <button
              type="button"
              className="au-step__btn"
              aria-pressed={isSelected}
              aria-current={status === "active" ? "step" : undefined}
              disabled={step.disabled}
              tabIndex={index === tabbable ? 0 : -1}
              onFocus={() => setFocusIndex(index)}
              onClick={() => setSelected(step.id)}
            >
              <span className="au-step__marker" />
              <span className="au-step__num">{String(index + 1).padStart(2, "0")}</span>
              <span className="au-step__label">{step.label}</span>
              {step.meta ? <span className="au-step__meta">{step.meta}</span> : null}
              <span className="au-sr-only">{`, ${STEP_TEXT[status]}`}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
