import { useEffect } from "react";
import { isTypingTarget, useLatest } from "./utils";

export type HotkeyHandler = (event: KeyboardEvent) => void;
export type HotkeyMap = Record<string, HotkeyHandler>;

export interface UseHotkeysOptions {
  /** Fire shortcuts that have no Ctrl/Cmd even while a text field is focused (default false). */
  allowInInputs?: boolean;
  enabled?: boolean;
  /** Call preventDefault() when a shortcut matches (default true). */
  preventDefault?: boolean;
  /** Where to listen (default document). */
  target?: Document | HTMLElement | null;
}

interface ParsedCombo {
  key: string;
  mod: boolean;
  ctrl: boolean;
  meta: boolean;
  alt: boolean;
  shift: boolean;
}

/** Parses "mod+k", "ctrl+shift+p", "/", "?", "shift+/". `mod` means Ctrl or Cmd. */
export function parseCombo(combo: string): ParsedCombo {
  const parsed: ParsedCombo = { key: "", mod: false, ctrl: false, meta: false, alt: false, shift: false };
  const parts = combo.trim().toLowerCase().split("+");
  // A trailing "+" key ("mod++") would split into empties; treat an empty last part as "+".
  const last = parts.length > 1 && parts[parts.length - 1] === "" ? "+" : (parts[parts.length - 1] ?? "");
  const mods = parts.slice(0, -1);
  for (const part of mods) {
    if (part === "mod") parsed.mod = true;
    else if (part === "ctrl" || part === "control") parsed.ctrl = true;
    else if (part === "meta" || part === "cmd" || part === "command") parsed.meta = true;
    else if (part === "alt" || part === "option") parsed.alt = true;
    else if (part === "shift") parsed.shift = true;
  }
  parsed.key = last === "esc" ? "escape" : last;
  return parsed;
}

/** Whether a keyboard event matches a combo. */
export function matchesCombo(parsed: ParsedCombo, event: KeyboardEvent): boolean {
  if (parsed.mod) {
    if (!(event.ctrlKey || event.metaKey)) return false;
  } else if (event.ctrlKey !== parsed.ctrl || event.metaKey !== parsed.meta) {
    return false;
  }
  if (event.altKey !== parsed.alt) return false;
  const key = event.key.toLowerCase();
  if (parsed.shift) {
    if (!event.shiftKey) return false;
    return key === parsed.key || (parsed.key === "/" && key === "?");
  }
  // Without an explicit shift, letters and digits must not be shifted; symbols such as "?" naturally are.
  if (event.shiftKey && /^[a-z0-9]$/.test(key)) return false;
  return key === parsed.key;
}

/**
 * Registers global keyboard shortcuts: `useHotkeys({ "mod+k": open, "/": focusSearch, "?": showHelp })`.
 * Shortcuts without Ctrl or Cmd are ignored while typing in a field unless `allowInInputs` is set.
 */
export function useHotkeys(map: HotkeyMap, options: UseHotkeysOptions = {}): void {
  const mapRef = useLatest(map);
  const { allowInInputs = false, enabled = true, preventDefault = true, target } = options;

  useEffect(() => {
    if (!enabled) return undefined;
    const node: Document | HTMLElement | null = target === undefined ? (typeof document !== "undefined" ? document : null) : target;
    if (!node) return undefined;
    function onKeyDown(event: Event) {
      if (!(event instanceof KeyboardEvent)) return;
      const typing = isTypingTarget(event.target);
      for (const [combo, handler] of Object.entries(mapRef.current)) {
        const parsed = parseCombo(combo);
        if (!matchesCombo(parsed, event)) continue;
        const usesModifier = parsed.mod || parsed.ctrl || parsed.meta;
        if (typing && !usesModifier && !allowInInputs) continue;
        if (preventDefault) event.preventDefault();
        handler(event);
        return;
      }
    }
    node.addEventListener("keydown", onKeyDown);
    return () => node.removeEventListener("keydown", onKeyDown);
  }, [allowInInputs, enabled, preventDefault, target, mapRef]);
}
