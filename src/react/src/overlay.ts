import { useEffect } from "react";
import type { RefObject } from "react";
import { getFocusable, useLatest } from "./utils";

/** Open overlays, topmost last. Only the topmost one reacts to Escape and Tab. */
const stack: symbol[] = [];
let lockCount = 0;
let previousOverflow = "";

function lockScroll(): void {
  if (lockCount === 0) {
    previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
  }
  lockCount += 1;
}
function unlockScroll(): void {
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) document.documentElement.style.overflow = previousOverflow;
}

/** First text field, else a footer button, else the first focusable element. */
export function findInitialFocus(container: HTMLElement): HTMLElement | null {
  const marked = container.querySelector<HTMLElement>("[data-autofocus], [autofocus]");
  if (marked) return marked;
  const field = container.querySelector<HTMLElement>(
    'input:not([disabled]):not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), textarea:not([disabled]), select:not([disabled])',
  );
  if (field) return field;
  const footerButton = container.querySelector<HTMLElement>(".au-modal__footer button:not([disabled]), .au-drawer__footer button:not([disabled])");
  if (footerButton) return footerButton;
  return getFocusable(container)[0] ?? null;
}

export interface UseOverlayOptions {
  open: boolean;
  onClose: () => void;
  /** The panel that traps focus (it needs tabIndex={-1}). */
  containerRef: RefObject<HTMLElement | null>;
  initialFocusRef?: RefObject<HTMLElement | null>;
  lockBodyScroll?: boolean;
  /** Esc closes (default true). */
  closeOnEscape?: boolean;
}

/**
 * Shared behaviour of dialogs, drawers and palettes: scroll lock, initial focus, a Tab/Shift+Tab focus trap,
 * Escape to close, and restoring focus to whatever opened the overlay.
 */
export function useOverlay({ open, onClose, containerRef, initialFocusRef, lockBodyScroll = true, closeOnEscape = true }: UseOverlayOptions): void {
  const onCloseRef = useLatest(onClose);

  useEffect(() => {
    if (!open) return undefined;
    const id = Symbol("overlay");
    stack.push(id);
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (lockBodyScroll) lockScroll();

    const container = containerRef.current;
    if (container) {
      const target = initialFocusRef?.current ?? findInitialFocus(container) ?? container;
      target.focus();
    }

    function onKeyDown(event: KeyboardEvent) {
      if (stack[stack.length - 1] !== id) return;
      const panel = containerRef.current;
      if (event.key === "Escape" && closeOnEscape) {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const focusable = getFocusable(panel);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const active = document.activeElement;
      const inside = active instanceof Node && panel.contains(active);
      if (event.shiftKey && (active === first || !inside || active === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !inside)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      const index = stack.indexOf(id);
      if (index >= 0) stack.splice(index, 1);
      if (lockBodyScroll) unlockScroll();
      if (opener && opener.isConnected) opener.focus();
    };
  }, [open, containerRef, initialFocusRef, lockBodyScroll, closeOnEscape, onCloseRef]);
}
