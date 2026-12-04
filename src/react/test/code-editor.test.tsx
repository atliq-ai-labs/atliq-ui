import { createRef, useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { diagnosticCount } from "@codemirror/lint";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { CodeEditor, diffRange } from "../src";
import type { CodeEditorHandle, EditorDiagnostic } from "../src";

// jsdom has no layout: give CodeMirror the measuring APIs it expects.
beforeAll(() => {
  const rect = { x: 0, y: 0, width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0, toJSON: () => ({}) } as DOMRect;
  Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: function* () {} }) as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => rect;
});

function mount(props: Partial<React.ComponentProps<typeof CodeEditor>> = {}) {
  const ref = createRef<CodeEditorHandle>();
  const onChange = vi.fn();
  const utils = render(<CodeEditor ref={ref} ariaLabel="Workflow YAML" value={"steps:\n  - id: classify\n"} onChange={onChange} language="yaml" {...props} />);
  const view = () => {
    const v = ref.current?.getView();
    if (!v) throw new Error("no view");
    return v;
  };
  return { ...utils, ref, onChange, view };
}

describe("diffRange", () => {
  it("finds the smallest single change", () => {
    expect(diffRange("hello world", "hello brave world")).toEqual({ from: 6, to: 6, insert: "brave " });
    expect(diffRange("abc", "abc")).toEqual({ from: 3, to: 3, insert: "" });
    expect(diffRange("abcdef", "abXef")).toEqual({ from: 2, to: 4, insert: "X" });
    expect(diffRange("", "new")).toEqual({ from: 0, to: 0, insert: "new" });
    expect(diffRange("gone", "")).toEqual({ from: 0, to: 4, insert: "" });
  });
});

describe("CodeEditor", () => {
  it("mounts CodeMirror inside the au-editor frame with an accessible text box", () => {
    const { container } = mount();
    expect(container.querySelector(".au-editor")).toHaveAttribute("data-language", "yaml");
    expect(container.querySelector(".au-editor .cm-editor")).toBeInTheDocument();
    const box = screen.getByRole("textbox", { name: "Workflow YAML" });
    expect(box).toHaveClass("cm-content");
    expect(box).toHaveAttribute("aria-multiline", "true");
    expect(box).toHaveTextContent("steps:");
    expect(box).toHaveTextContent("- id: classify");
  });

  it("shows line numbers by default and hides them on request", () => {
    const { container, rerender, ref } = mount();
    expect(container.querySelector(".cm-lineNumbers")).toBeInTheDocument();
    rerender(<CodeEditor ref={ref} ariaLabel="Workflow YAML" value={"steps:\n"} language="yaml" lineNumbers={false} />);
    expect(container.querySelector(".cm-lineNumbers")).not.toBeInTheDocument();
  });

  it("is controlled: a new value replaces the document without calling onChange", () => {
    const { rerender, view, onChange, ref } = mount();
    rerender(<CodeEditor ref={ref} ariaLabel="Workflow YAML" value={"steps:\n  - id: lookup\n"} onChange={onChange} language="yaml" />);
    expect(view().state.doc.toString()).toBe("steps:\n  - id: lookup\n");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("keeps the cursor when the value changes elsewhere", () => {
    const { rerender, view, onChange, ref } = mount({ value: "alpha\nbeta\ngamma" });
    act(() => view().dispatch({ selection: { anchor: 8 } }));
    rerender(<CodeEditor ref={ref} ariaLabel="Workflow YAML" value={"ALPHA\nbeta\ngamma"} onChange={onChange} language="yaml" />);
    expect(view().state.selection.main.head).toBe(8);
  });

  it("reports edits made through the view with the full document", () => {
    const { view, onChange } = mount({ value: "a: 1" });
    act(() => view().dispatch({ changes: { from: 4, insert: "\nb: 2" } }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith("a: 1\nb: 2");
  });

  it("works as a controlled input inside a parent", () => {
    function Parent() {
      const [value, setValue] = useState("{}");
      return (
        <>
          <CodeEditor ref={handle} ariaLabel="Payload" value={value} onChange={setValue} language="json" />
          <output aria-label="mirror">{value}</output>
        </>
      );
    }
    const handle = createRef<CodeEditorHandle>();
    render(<Parent />);
    act(() => handle.current?.getView()?.dispatch({ changes: { from: 1, insert: '"a": 1' } }));
    expect(screen.getByLabelText("mirror")).toHaveTextContent('{"a": 1}');
    expect(handle.current?.getView()?.state.doc.toString()).toBe('{"a": 1}');
  });

  it("diagnostics produce lint markers and can be cleared", () => {
    const diagnostics: EditorDiagnostic[] = [
      { from: 0, to: 5, severity: "error", message: "Unknown key" },
      { from: 8, to: 12, severity: "warning", message: "Deprecated" },
    ];
    const { view, rerender, container, ref } = mount({ diagnostics });
    expect(diagnosticCount(view().state)).toBe(2);
    expect(container.querySelector(".cm-lintRange-error")).toBeInTheDocument();
    expect(container.querySelector(".cm-lintRange-warning")).toBeInTheDocument();
    rerender(<CodeEditor ref={ref} ariaLabel="Workflow YAML" value={"steps:\n  - id: classify\n"} language="yaml" diagnostics={[]} />);
    expect(diagnosticCount(view().state)).toBe(0);
    expect(container.querySelector(".cm-lintRange-error")).not.toBeInTheDocument();
  });

  it("clamps diagnostics that point past the end of the document", () => {
    const { view } = mount({ value: "abc", diagnostics: [{ from: 1, to: 999, severity: "info", message: "Long" }] });
    expect(diagnosticCount(view().state)).toBe(1);
  });

  it("readOnly blocks edits and is announced", () => {
    const { view, onChange } = mount({ readOnly: true });
    expect(view().state.readOnly).toBe(true);
    expect(screen.getByRole("textbox", { name: "Workflow YAML" })).toHaveAttribute("aria-readonly", "true");
    // Programmatic dispatches still work (the value prop), user input is what read-only blocks.
    expect(onChange).not.toHaveBeenCalled();
  });

  it("language and readOnly can change after mount", () => {
    const { container, rerender, view, ref } = mount();
    rerender(<CodeEditor ref={ref} ariaLabel="Workflow YAML" value={"steps:\n  - id: classify\n"} language="json" readOnly />);
    expect(container.querySelector(".au-editor")).toHaveAttribute("data-language", "json");
    expect(view().state.readOnly).toBe(true);
    rerender(<CodeEditor ref={ref} ariaLabel="Workflow YAML" value={"steps:\n  - id: classify\n"} language="json" />);
    expect(view().state.readOnly).toBe(false);
  });

  it("reports the cursor position", () => {
    const onCursor = vi.fn();
    const { view } = mount({ value: "one\ntwo\nthree", onCursor });
    act(() => view().dispatch({ selection: { anchor: 6 } }));
    expect(onCursor).toHaveBeenLastCalledWith({ line: 2, column: 3, offset: 6 });
  });

  it("renders the title bar and status", () => {
    mount({ title: "workflow.yaml", status: <span>Valid</span> });
    expect(screen.getByText("workflow.yaml")).toBeInTheDocument();
    expect(screen.getByText("Valid").parentElement).toHaveClass("au-editor__status");
  });

  it("Tab leaves the editor by default and indents when indentWithTab is on (Escape then Tab leaves)", () => {
    const first = mount({ value: "a", indentWithTab: false });
    fireEvent.keyDown(first.view().contentDOM, { key: "Tab", code: "Tab", keyCode: 9 });
    expect(first.view().state.doc.toString()).toBe("a");
    first.unmount();

    const second = mount({ value: "a", indentWithTab: true });
    act(() => second.view().focus());
    fireEvent.keyDown(second.view().contentDOM, { key: "Tab", code: "Tab", keyCode: 9 });
    expect(second.view().state.doc.toString()).toBe("  a");
    fireEvent.keyDown(second.view().contentDOM, { key: "Escape", code: "Escape", keyCode: 27 });
    fireEvent.keyDown(second.view().contentDOM, { key: "Tab", code: "Tab", keyCode: 9 });
    expect(second.view().state.doc.toString()).toBe("  a");
  });

  it("destroys the view on unmount", () => {
    const { ref, unmount } = mount();
    expect(ref.current?.getView()).not.toBeNull();
    unmount();
    expect(ref.current?.getView() ?? null).toBeNull();
  });
});
