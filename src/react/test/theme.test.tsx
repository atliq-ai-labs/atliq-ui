import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_STORAGE_KEY, ThemeToggle, getResolvedTheme, getThemePreference, setThemePreference, useTheme } from "../src";

type Listener = () => void;

/** A controllable prefers-color-scheme: light query. */
function mockSystem(initialLight: boolean) {
  let light = initialLight;
  const listeners = new Set<Listener>();
  const query = {
    get matches() {
      return light;
    },
    media: "(prefers-color-scheme: light)",
    addEventListener: (_: string, fn: Listener) => listeners.add(fn),
    removeEventListener: (_: string, fn: Listener) => listeners.delete(fn),
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => true,
    onchange: null,
  };
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => query),
  );
  window.matchMedia = ((q: string) => (q.includes("color-scheme") ? query : { ...query, matches: false })) as unknown as typeof window.matchMedia;
  return {
    set(value: boolean) {
      light = value;
      listeners.forEach((fn) => fn());
    },
  };
}

describe("theme", () => {
  const original = window.matchMedia;
  beforeEach(() => {
    document.documentElement.removeAttribute("data-theme");
    window.localStorage.clear();
  });
  afterEach(() => {
    window.matchMedia = original;
    vi.unstubAllGlobals();
  });

  it("applies the system theme when nothing is stored, and follows the system until a choice is made", () => {
    const system = mockSystem(false);
    render(<ThemeToggle />);
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    act(() => system.set(true));
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    act(() => system.set(false));
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  });

  it("uses the stored choice over the system", () => {
    mockSystem(false);
    window.localStorage.setItem(THEME_STORAGE_KEY, "light");
    render(<ThemeToggle />);
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  it("toggles data-theme, persists the choice and stops following the system", async () => {
    const user = userEvent.setup();
    const system = mockSystem(false);
    render(<ThemeToggle />);
    const dot = screen.getByRole("button", { name: "Switch to light theme" });
    expect(dot).toHaveClass("au-theme-dot");
    expect(dot).toHaveAttribute("aria-pressed", "false");
    await user.click(dot);
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(screen.getByRole("button", { name: "Switch to dark theme" })).toHaveAttribute("aria-pressed", "true");
    act(() => system.set(true));
    act(() => system.set(false));
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    await user.click(screen.getByRole("button", { name: "Switch to dark theme" }));
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });

  it("useTheme exposes theme, preference and setTheme('system')", () => {
    const system = mockSystem(true);
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("light");
    expect(result.current.preference).toBe("system");
    act(() => result.current.setTheme("dark"));
    expect(result.current.theme).toBe("dark");
    expect(result.current.preference).toBe("dark");
    expect(getResolvedTheme()).toBe("dark");
    act(() => result.current.setTheme("system"));
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(result.current.preference).toBe("system");
    expect(result.current.theme).toBe("light");
    act(() => system.set(false));
    expect(result.current.theme).toBe("dark");
  });

  it("two components stay in sync, and the functions work without React", () => {
    mockSystem(false);
    render(
      <>
        <ThemeToggle aria-label="first" />
        <ThemeToggle aria-label="second" />
      </>,
    );
    act(() => setThemePreference("light"));
    expect(screen.getByLabelText("first")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("second")).toHaveAttribute("aria-pressed", "true");
    expect(getThemePreference()).toBe("light");
  });

  it("reacts to another tab changing the stored value", () => {
    mockSystem(false);
    render(<ThemeToggle />);
    act(() => {
      window.localStorage.setItem(THEME_STORAGE_KEY, "light");
      window.dispatchEvent(new StorageEvent("storage", { key: THEME_STORAGE_KEY, newValue: "light" }));
    });
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
  });

  it("survives unavailable storage", () => {
    mockSystem(false);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<ThemeToggle />);
    expect(() => act(() => setThemePreference("light"))).not.toThrow();
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
  });
});
