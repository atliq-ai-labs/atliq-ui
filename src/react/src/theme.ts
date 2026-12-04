import { useCallback, useEffect, useSyncExternalStore } from "react";

export type Theme = "light" | "dark";
export type ThemePreference = Theme | "system";

/** Same key as src/css/theme.js, so server-rendered and React pages share one choice. */
export const THEME_STORAGE_KEY = "atliq-theme";

const listeners = new Set<() => void>();
let detach: (() => void) | null = null;

function notify(): void {
  listeners.forEach((listener) => listener());
}

function readStored(): Theme | null {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}
function writeStored(value: Theme | null): void {
  try {
    if (value) window.localStorage.setItem(THEME_STORAGE_KEY, value);
    else window.localStorage.removeItem(THEME_STORAGE_KEY);
  } catch {
    /* storage unavailable: the choice lasts for this page only */
  }
}

function systemTheme(): Theme {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

/** The theme that is actually showing. */
export function getResolvedTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  const attr = document.documentElement.getAttribute("data-theme");
  // Before the attribute is applied the stored choice wins over the system setting.
  return attr === "light" || attr === "dark" ? attr : (readStored() ?? systemTheme());
}

/** The stored choice, or "system" when none is stored. */
export function getThemePreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  return readStored() ?? "system";
}

function apply(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
  notify();
}

/** Sets the theme. "system" forgets the stored choice and follows the operating system again. */
export function setThemePreference(preference: ThemePreference): void {
  if (preference === "light" || preference === "dark") {
    writeStored(preference);
    apply(preference);
  } else {
    writeStored(null);
    apply(systemTheme());
  }
}

/** Applies the stored (or system) theme if `data-theme` is not set yet. Safe to call repeatedly. */
export function ensureThemeApplied(): void {
  if (typeof document === "undefined") return;
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr !== "light" && attr !== "dark") document.documentElement.setAttribute("data-theme", readStored() ?? systemTheme());
}

/** Attaches the system, storage and attribute watchers while at least one component is subscribed. */
function attach(): () => void {
  const media = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: light)") : null;
  // Follow the system until the person makes an explicit choice.
  const onSystem = () => {
    if (!readStored()) apply(systemTheme());
  };
  media?.addEventListener?.("change", onSystem);
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) apply(readStored() ?? systemTheme());
  };
  window.addEventListener("storage", onStorage);
  // Another script (theme.js) may change the attribute.
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => {
    media?.removeEventListener?.("change", onSystem);
    window.removeEventListener("storage", onStorage);
    observer.disconnect();
  };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1 && typeof window !== "undefined") detach = attach();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && detach) {
      detach();
      detach = null;
    }
  };
}

export interface UseThemeResult {
  /** The theme that is showing. */
  theme: Theme;
  /** The stored choice, or "system". */
  preference: ThemePreference;
  setTheme: (preference: ThemePreference) => void;
  toggle: () => void;
}

/** Reads and writes the theme (`data-theme` on `<html>` and localStorage `atliq-theme`). */
export function useTheme(): UseThemeResult {
  const theme = useSyncExternalStore(subscribe, getResolvedTheme, () => "dark" as Theme);
  const preference = useSyncExternalStore(subscribe, getThemePreference, () => "system" as ThemePreference);
  const toggle = useCallback(() => setThemePreference(getResolvedTheme() === "dark" ? "light" : "dark"), []);
  useEffect(() => {
    ensureThemeApplied();
  }, []);
  return { theme, preference, setTheme: setThemePreference, toggle };
}
