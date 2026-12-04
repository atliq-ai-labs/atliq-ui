import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BAYER_8, DEFAULT_HALFTONE, Halftone, JsonViewer, renderHalftone } from "../src";
import type { HalftoneContext, HalftoneOptions } from "../src";

describe("JsonViewer", () => {
  const value = {
    name: "Ada",
    age: 36,
    admin: false,
    note: null,
    tags: ["a", "b"],
    address: { city: "Leeds", geo: { lat: 53.8, lng: -1.5 } },
  };

  it("lists the top-level entries, collapses nested values and shows a summary", () => {
    render(<JsonViewer value={value} />);
    expect(screen.getByText("name")).toHaveClass("au-json__key");
    expect(screen.getByText('"Ada"')).toHaveClass("au-tok-str");
    expect(screen.getByText("36")).toHaveClass("au-tok-num");
    expect(screen.getByText("false")).toHaveClass("au-tok-bool");
    expect(screen.getByText("null")).toHaveClass("au-tok-null");
    expect(screen.getByRole("button", { name: "Expand tags" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("[ 2 items ]")).toHaveClass("au-json__summary");
    expect(screen.getByText("{ 2 keys }")).toBeInTheDocument();
    expect(screen.queryByText("Leeds")).not.toBeInTheDocument();
  });

  it("toggles nested nodes with buttons that report aria-expanded", async () => {
    const user = userEvent.setup();
    render(<JsonViewer value={value} />);
    await user.click(screen.getByRole("button", { name: "Expand address" }));
    const toggle = screen.getByRole("button", { name: "Collapse address" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText('"Leeds"')).toBeInTheDocument();
    expect(screen.queryByText("53.8")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Expand geo" }));
    expect(screen.getByText("53.8")).toHaveClass("au-tok-num");
    await user.click(screen.getByRole("button", { name: "Collapse address" }));
    expect(screen.queryByText('"Leeds"')).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Expand address" })).toHaveAttribute("aria-expanded", "false");
  });

  it("toggles with the keyboard", async () => {
    const user = userEvent.setup();
    render(<JsonViewer value={value} />);
    screen.getByRole("button", { name: "Expand tags" }).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByText('"a"')).toBeInTheDocument();
    await user.keyboard(" ");
    expect(screen.queryByText('"a"')).not.toBeInTheDocument();
  });

  it("defaultExpandedDepth opens deeper levels", () => {
    render(<JsonViewer value={value} defaultExpandedDepth={3} />);
    expect(screen.getByText("53.8")).toBeInTheDocument();
    expect(screen.getByText('"b"')).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Expand/ })).not.toBeInTheDocument();
  });

  it("rootLabel adds a root node, arrays use numeric keys, primitives render alone", () => {
    const { rerender } = render(<JsonViewer value={{ a: 1 }} rootLabel="response" />);
    expect(screen.getByRole("button", { name: "Collapse response" })).toBeInTheDocument();
    expect(screen.getByText("response")).toHaveClass("au-json__key");
    rerender(<JsonViewer value={["x", "y"]} />);
    expect(screen.getByText("0")).toHaveClass("au-tok-num");
    expect(screen.getByText('"y"')).toBeInTheDocument();
    rerender(<JsonViewer value="just text" />);
    expect(screen.getByText('"just text"')).toHaveClass("au-tok-str");
    rerender(<JsonViewer value={{}} rootLabel="empty" />);
    expect(screen.getByRole("button", { name: "Collapse empty" })).toBeInTheDocument();
  });

  it("keeps long strings in a wrapping value element", () => {
    const long = "a".repeat(300);
    render(<JsonViewer value={{ text: long }} />);
    expect(screen.getByText(`"${long}"`)).toHaveClass("au-json__value");
  });
});

function fakeContext() {
  const calls = { rect: 0, fill: 0, clear: 0, fillStyle: "" };
  const ctx = {
    setTransform: vi.fn(),
    clearRect: vi.fn(() => {
      calls.clear += 1;
    }),
    beginPath: vi.fn(),
    rect: vi.fn(() => {
      calls.rect += 1;
    }),
    fill: vi.fn(() => {
      calls.fill += 1;
    }),
    set fillStyle(value: string) {
      calls.fillStyle = value;
    },
    get fillStyle() {
      return calls.fillStyle;
    },
  };
  return { ctx: ctx as unknown as HalftoneContext & typeof ctx, calls };
}

describe("renderHalftone", () => {
  const base: HalftoneOptions = { ...DEFAULT_HALFTONE };

  it("uses an 8x8 Bayer matrix with thresholds in (0, 1)", () => {
    expect(BAYER_8).toHaveLength(8);
    const flat = BAYER_8.flat();
    expect(flat).toHaveLength(64);
    expect(new Set(flat).size).toBe(64);
    expect(Math.min(...flat)).toBeGreaterThan(0);
    expect(Math.max(...flat)).toBeLessThan(1);
  });

  it.each(["field", "orb", "rings"] as const)("the %s variant draws cells in one batched path", (variant) => {
    const { ctx, calls } = fakeContext();
    const drawn = renderHalftone(ctx, 400, 200, 2, 0, { ...base, variant }, "#f6f6f2");
    expect(drawn).toBeGreaterThan(20);
    expect(calls.rect).toBe(drawn);
    expect(calls.fill).toBe(1);
    expect(calls.clear).toBe(1);
    expect(calls.fillStyle).toBe("#f6f6f2");
    expect(ctx.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
  });

  it("is deterministic for a seed and different for another", () => {
    const run = (seed: number) => renderHalftone(fakeContext().ctx, 400, 200, 1, 0, { ...base, seed }, "#fff");
    expect(run(7)).toBe(run(7));
    expect(run(7)).not.toBe(run(99));
  });

  it("drifts over time unless speed is 0 or motion is reduced", () => {
    const at = (seconds: number, options: Partial<HalftoneOptions> = {}, reduced = false) =>
      renderHalftone(fakeContext().ctx, 400, 200, 1, seconds, { ...base, ...options }, "#fff", reduced);
    expect(at(0)).not.toBe(at(40));
    expect(at(0, { speed: 0 })).toBe(at(40, { speed: 0 }));
    expect(at(0, {}, true)).toBe(at(40, {}, true));
  });

  it("density changes how many cells are drawn", () => {
    const sparse = renderHalftone(fakeContext().ctx, 400, 200, 1, 0, { ...base, density: 0.1 }, "#fff");
    const dense = renderHalftone(fakeContext().ctx, 400, 200, 1, 0, { ...base, density: 0.9 }, "#fff");
    expect(dense).toBeGreaterThan(sparse);
  });

  it("cell size sets the grid", () => {
    const small = fakeContext();
    const large = fakeContext();
    renderHalftone(small.ctx, 400, 200, 1, 0, { ...base, cell: 6 }, "#fff");
    renderHalftone(large.ctx, 400, 200, 1, 0, { ...base, cell: 10 }, "#fff");
    expect(small.calls.rect).toBeGreaterThan(large.calls.rect);
  });
});

describe("Halftone component", () => {
  const original = {
    matchMedia: window.matchMedia,
    IntersectionObserver: window.IntersectionObserver,
  };
  let frames: FrameRequestCallback[] = [];
  let intersect: (visible: boolean) => void = () => undefined;

  function stubEnvironment(reduced: boolean) {
    frames = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => undefined);
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    window.matchMedia = ((query: string) => ({
      matches: reduced && query.includes("prefers-reduced-motion"),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => true,
      onchange: null,
    })) as typeof window.matchMedia;
    class FakeObserver {
      constructor(cb: IntersectionObserverCallback) {
        intersect = (visible) => cb([{ isIntersecting: visible } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }
    window.IntersectionObserver = FakeObserver as unknown as typeof IntersectionObserver;
  }
  function useContext2d() {
    const fake = fakeContext();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fake.ctx as unknown as CanvasRenderingContext2D);
    return fake;
  }

  beforeEach(() => stubEnvironment(false));
  afterEach(() => {
    window.matchMedia = original.matchMedia;
    window.IntersectionObserver = original.IntersectionObserver;
    Reflect.deleteProperty(document, "hidden");
  });

  it("renders a decorative canvas, or an img when labelled", () => {
    const { container, rerender } = render(<Halftone className="x" />);
    const canvas = container.querySelector("canvas") as HTMLCanvasElement;
    expect(canvas).toHaveClass("au-halftone", "x");
    expect(canvas).toHaveAttribute("aria-hidden", "true");
    rerender(<Halftone aria-label="A dithered orbit" />);
    expect(screen.getByRole("img", { name: "A dithered orbit" })).toBeInTheDocument();
  });

  it("does not throw without a 2d context, and unmounts cleanly", () => {
    expect(() => {
      const { unmount } = render(<Halftone variant="orb" />);
      unmount();
    }).not.toThrow();
  });

  it("draws a first frame, then animates on requestAnimationFrame at no more than 12 fps", () => {
    const { calls } = useContext2d();
    render(<Halftone />);
    expect(calls.clear).toBe(1);
    expect(frames).toHaveLength(1);
    act(() => frames.shift()?.(1000));
    expect(calls.clear).toBe(2);
    act(() => frames.shift()?.(1030));
    expect(calls.clear).toBe(2);
    act(() => frames.shift()?.(1100));
    expect(calls.clear).toBe(3);
  });

  it("speed 0 never schedules a frame", () => {
    const { calls } = useContext2d();
    render(<Halftone speed={0} />);
    expect(calls.clear).toBe(1);
    expect(frames).toHaveLength(0);
  });

  it("reduced motion draws one still frame and never animates", () => {
    stubEnvironment(true);
    const { calls } = useContext2d();
    render(<Halftone />);
    expect(calls.clear).toBe(1);
    expect(frames).toHaveLength(0);
  });

  it("pauses while off screen and resumes when visible again", () => {
    const { calls } = useContext2d();
    render(<Halftone />);
    act(() => intersect(false));
    act(() => frames.shift()?.(1000));
    expect(calls.clear).toBe(1);
    expect(frames).toHaveLength(0);
    act(() => intersect(true));
    expect(frames).toHaveLength(1);
    act(() => frames.shift()?.(2000));
    expect(calls.clear).toBe(2);
  });

  it("redraws when the theme attribute changes", async () => {
    const { calls } = useContext2d();
    render(<Halftone speed={0} />);
    expect(calls.clear).toBe(1);
    document.documentElement.setAttribute("data-theme", "light");
    await waitFor(() => expect(calls.clear).toBe(2));
  });

  it("stops scheduling after unmount", () => {
    const { calls } = useContext2d();
    const { unmount } = render(<Halftone />);
    unmount();
    act(() => frames.shift()?.(1000));
    expect(calls.clear).toBe(1);
  });
});
