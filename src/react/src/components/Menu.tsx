import { cloneElement, isValidElement, useCallback, useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent, ReactElement } from "react";
import { cx } from "../utils";

export interface MenuItemEntry {
  type?: "item";
  id?: string;
  label: string;
  onSelect?: () => void;
  /** Mono hint at the right, e.g. "D". */
  shortcut?: string;
  disabled?: boolean;
  /** Draws a `!` glyph. */
  danger?: boolean;
  /** Makes the item a `menuitemcheckbox`; the menu stays open when it is chosen. */
  checked?: boolean;
}

export type MenuEntry = MenuItemEntry | { type: "separator" } | { type: "heading"; label: string };

interface TriggerProps {
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
}

export interface MenuProps {
  /** The element that opens the menu (usually a Button). It receives aria-haspopup and aria-expanded. */
  trigger: ReactElement;
  items: MenuEntry[];
  /** Accessible name of the menu. */
  label: string;
  /** Align the menu to the trigger's end edge. */
  align?: "start" | "end";
  /** Open upwards. */
  up?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

const ITEM_SELECTOR = '[role^="menuitem"]:not([aria-disabled="true"])';

/**
 * A dropdown menu. Arrow keys move, Home and End jump, typing a letter jumps to a matching item,
 * Escape closes and returns focus to the trigger, Tab or an outside click closes.
 */
export function Menu({ trigger, items, label, align = "start", up, open: openProp, onOpenChange, className }: MenuProps) {
  const menuId = useId();
  const [innerOpen, setInnerOpen] = useState(false);
  const open = openProp ?? innerOpen;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const typeahead = useRef({ text: "", timer: null as ReturnType<typeof setTimeout> | null });

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setInnerOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );
  const focusTrigger = useCallback(() => {
    wrapperRef.current?.querySelector<HTMLElement>("[aria-haspopup]")?.focus();
  }, []);

  // Focus the first enabled item when the menu opens.
  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>(ITEM_SELECTOR)?.focus();
  }, [open]);

  // Close on outside press.
  useEffect(() => {
    if (!open) return undefined;
    function onPointerDown(event: Event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open, setOpen]);

  if (!isValidElement<TriggerProps>(trigger)) return null;
  const triggerProps = trigger.props;

  const triggerEl = cloneElement(trigger as ReactElement<Record<string, unknown>>, {
    "aria-haspopup": "menu",
    "aria-expanded": open,
    "aria-controls": open ? menuId : undefined,
    onClick: (event: MouseEvent<HTMLElement>) => {
      triggerProps.onClick?.(event);
      if (!event.defaultPrevented) setOpen(!open);
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      triggerProps.onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setOpen(true);
      }
    },
  });

  function itemsInMenu(): HTMLElement[] {
    return Array.from(menuRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) ?? []);
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const list = itemsInMenu();
    const index = list.findIndex((el) => el === document.activeElement);
    const move = (target: HTMLElement | undefined) => {
      event.preventDefault();
      target?.focus();
    };
    switch (event.key) {
      case "ArrowDown":
        move(list[(index + 1) % Math.max(list.length, 1)]);
        return;
      case "ArrowUp":
        move(list[(index - 1 + list.length) % Math.max(list.length, 1)]);
        return;
      case "Home":
        move(list[0]);
        return;
      case "End":
        move(list[list.length - 1]);
        return;
      case "Escape":
        // Do not let an enclosing dialog see this Escape.
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        focusTrigger();
        return;
      case "Tab":
        setOpen(false);
        return;
      default:
        break;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && event.key !== " ") {
      const state = typeahead.current;
      if (state.timer) clearTimeout(state.timer);
      state.text += event.key.toLowerCase();
      state.timer = setTimeout(() => {
        state.text = "";
      }, 500);
      const match = list.find((el) => (el.textContent ?? "").trim().toLowerCase().startsWith(state.text));
      if (match) {
        event.preventDefault();
        match.focus();
      }
    }
  }

  function choose(entry: MenuItemEntry) {
    if (entry.disabled) return;
    entry.onSelect?.();
    if (entry.checked === undefined) {
      setOpen(false);
      focusTrigger();
    }
  }

  return (
    <div ref={wrapperRef} className={cx("au-dropdown", className)}>
      {triggerEl}
      {open ? (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={label}
          tabIndex={-1}
          className={cx("au-menu", align === "end" && "au-menu--end", up && "au-menu--up")}
          onKeyDown={onMenuKeyDown}
        >
          {items.map((entry, index) => {
            if (entry.type === "separator") return <hr key={`sep-${index}`} className="au-menu__sep" />;
            if (entry.type === "heading") {
              return (
                <div key={`head-${index}`} className="au-menu__heading" role="presentation">
                  {entry.label}
                </div>
              );
            }
            const checkbox = entry.checked !== undefined;
            return (
              <button
                key={entry.id ?? `${entry.label}-${index}`}
                type="button"
                role={checkbox ? "menuitemcheckbox" : "menuitem"}
                aria-checked={checkbox ? entry.checked : undefined}
                aria-disabled={entry.disabled ? true : undefined}
                tabIndex={-1}
                className={cx("au-menu__item", entry.danger && "au-menu__item--danger")}
                onClick={() => choose(entry)}
              >
                <span className="au-menu__label">{entry.label}</span>
                {entry.shortcut ? <span className="au-menu__shortcut">{entry.shortcut}</span> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
