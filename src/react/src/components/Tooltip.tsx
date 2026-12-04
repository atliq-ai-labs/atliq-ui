import { cloneElement, isValidElement, useCallback, useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, FocusEvent, KeyboardEvent, MouseEvent, ReactElement, ReactNode } from "react";
import { createPortal } from "react-dom";
import { clamp, useIsomorphicLayoutEffect } from "../utils";

export interface TooltipProps {
  content: ReactNode;
  /** A single element that can receive focus and mouse events (a button, link or input). */
  children: ReactElement;
  /** Delay before showing, in ms (default 250). Focus shows after a short 0 ms delay. */
  delay?: number;
  placement?: "top" | "bottom";
  disabled?: boolean;
}

interface TriggerProps {
  "aria-describedby"?: string;
  onMouseEnter?: (event: MouseEvent<HTMLElement>) => void;
  onMouseLeave?: (event: MouseEvent<HTMLElement>) => void;
  onFocus?: (event: FocusEvent<HTMLElement>) => void;
  onBlur?: (event: FocusEvent<HTMLElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
}

/**
 * An inverse mono bubble shown on hover and keyboard focus. The trigger gets `aria-describedby`
 * while the tooltip is visible; Escape hides it.
 */
export function Tooltip({ content, children, delay = 250, placement = "top", disabled }: TooltipProps) {
  const id = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);
  const show = useCallback(
    (element: HTMLElement, wait: number) => {
      if (disabled) return;
      clearTimer();
      setAnchor(element);
      if (wait <= 0) setOpen(true);
      else timer.current = setTimeout(() => setOpen(true), wait);
    },
    [clearTimer, disabled],
  );
  const hide = useCallback(() => {
    clearTimer();
    setOpen(false);
  }, [clearTimer]);

  useEffect(() => clearTimer, [clearTimer]);

  // Position above (or below) the trigger, centred, clamped to the viewport.
  useIsomorphicLayoutEffect(() => {
    if (!open || !anchor) return;
    const rect = anchor.getBoundingClientRect();
    const bubble = bubbleRef.current?.getBoundingClientRect();
    const width = bubble?.width ?? 0;
    const height = bubble?.height ?? 0;
    const gap = 6;
    const viewportW = document.documentElement.clientWidth || window.innerWidth;
    const left = clamp(rect.left + rect.width / 2 - width / 2, 8, Math.max(8, viewportW - width - 8));
    const top = placement === "top" ? Math.max(8, rect.top - height - gap) : rect.bottom + gap;
    setPos({ top, left });
  }, [open, anchor, placement, content]);

  if (!isValidElement<TriggerProps>(children)) return <>{children}</>;
  const props = children.props;

  const trigger = cloneElement(children, {
    "aria-describedby": open ? [props["aria-describedby"], id].filter(Boolean).join(" ") : props["aria-describedby"],
    onMouseEnter: (event: MouseEvent<HTMLElement>) => {
      props.onMouseEnter?.(event);
      show(event.currentTarget, delay);
    },
    onMouseLeave: (event: MouseEvent<HTMLElement>) => {
      props.onMouseLeave?.(event);
      hide();
    },
    onFocus: (event: FocusEvent<HTMLElement>) => {
      props.onFocus?.(event);
      show(event.currentTarget, 0);
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      props.onBlur?.(event);
      hide();
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      props.onKeyDown?.(event);
      if (event.key === "Escape" && open) {
        // Hide the tooltip first; a second Escape reaches the surrounding dialog.
        event.stopPropagation();
        hide();
      }
    },
  });

  const style: CSSProperties = pos ? { top: pos.top, left: pos.left } : { top: 0, left: 0, visibility: "hidden" };
  return (
    <>
      {trigger}
      {open && typeof document !== "undefined"
        ? createPortal(
            <div ref={bubbleRef} id={id} role="tooltip" className="au-tooltip" style={style}>
              {content}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
