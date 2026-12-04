import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CodeBlock, copyToClipboard, highlightJson, highlightYaml, splitTokenLines, tokenizeJson, tokenizeYaml, validateJson, validateYaml } from "../src";
import type { CodeToken } from "../src";

const types = (tokens: CodeToken[]) => tokens.filter((t) => t.type !== "text").map((t) => `${t.type}:${t.text}`);

describe("tokenizeJson", () => {
  it("classifies keys, strings, numbers, booleans, null and punctuation", () => {
    const tokens = tokenizeJson('{"name": "Ada", "n": -1.5e2, "ok": true, "x": null}');
    expect(types(tokens)).toEqual([
      "punct:{",
      'key:"name"',
      "punct::",
      'str:"Ada"',
      "punct:,",
      'key:"n"',
      "punct::",
      "num:-1.5e2",
      "punct:,",
      'key:"ok"',
      "punct::",
      "bool:true",
      "punct:,",
      'key:"x"',
      "punct::",
      "null:null",
      "punct:}",
    ]);
  });

  it("round-trips the text and survives malformed input", () => {
    const source = '{\n  "a": [1, 2, "x"],\n  "b": {"c": false}\n';
    expect(tokenizeJson(source).map((t) => t.text).join("")).toBe(source);
    expect(() => tokenizeJson('{"unterminated: ')).not.toThrow();
  });

  it("handles escaped quotes inside strings", () => {
    const tokens = tokenizeJson('{"q": "say \\"hi\\""}');
    expect(types(tokens)).toContain('str:"say \\"hi\\""');
  });
});

describe("tokenizeYaml", () => {
  const source = ["# Order status agent", "name: order_status", "temperature: 0.2", "approval: true", "owner: null", "tools:", "  - lookup_order # first", '  - "send: email"', "nested:", "  key: 'quoted'"].join("\n");

  it("classifies keys, scalars, dashes and comments", () => {
    const tokens = tokenizeYaml(source);
    const found = types(tokens);
    expect(found).toContain("com:# Order status agent");
    expect(found).toContain("key:name");
    expect(found).toContain("str:order_status");
    expect(found).toContain("key:temperature");
    expect(found).toContain("num:0.2");
    expect(found).toContain("bool:true");
    expect(found).toContain("null:null");
    expect(found).toContain("key:tools");
    expect(found).toContain("punct:-");
    expect(found).toContain("str:lookup_order");
    expect(found).toContain("com:# first");
    expect(found).toContain('str:"send: email"');
    expect(found).toContain("str:'quoted'");
  });

  it("round-trips the text", () => {
    expect(tokenizeYaml(source).map((t) => t.text).join("")).toBe(source);
    expect(tokenizeYaml("a: 1\n\n").map((t) => t.text).join("")).toBe("a: 1\n\n");
  });

  it("does not treat # inside quotes as a comment", () => {
    const tokens = tokenizeYaml('title: "Issue #42"');
    expect(types(tokens)).toEqual(["key:title", "punct::", 'str:"Issue #42"']);
  });

  it("handles flow collections and block scalars", () => {
    const found = types(tokenizeYaml("list: [1, two, true]\nbody: |"));
    expect(found).toContain("num:1");
    expect(found).toContain("bool:true");
    expect(found).toContain("punct:|");
  });
});

describe("splitTokenLines and highlight helpers", () => {
  it("splits tokens by newline", () => {
    const lines = splitTokenLines(tokenizeYaml("a: 1\nb: 2\n"));
    expect(lines).toHaveLength(3);
    expect(lines[0]?.some((t) => t.type === "key" && t.text === "a")).toBe(true);
    expect(lines[2]).toEqual([]);
  });

  it("highlightJson and highlightYaml wrap tokens in au-tok-* spans", () => {
    const { container } = render(
      <>
        <pre data-testid="j">{highlightJson('{"a": 1, "b": "x", "c": true, "d": null}')}</pre>
        <pre data-testid="y">{highlightYaml("a: 1 # note")}</pre>
      </>,
    );
    const j = screen.getByTestId("j");
    expect(j.querySelector(".au-tok-key")).toHaveTextContent('"a"');
    expect(j.querySelector(".au-tok-num")).toHaveTextContent("1");
    expect(j.querySelector(".au-tok-str")).toHaveTextContent('"x"');
    expect(j.querySelector(".au-tok-bool")).toHaveTextContent("true");
    expect(j.querySelector(".au-tok-null")).toHaveTextContent("null");
    expect(j.querySelector(".au-tok-punct")).toBeInTheDocument();
    const y = screen.getByTestId("y");
    expect(y.querySelector(".au-tok-key")).toHaveTextContent("a");
    expect(y.querySelector(".au-tok-com")).toHaveTextContent("# note");
    expect(container.textContent).toContain('{"a": 1');
  });
});

describe("validators", () => {
  it("validateJson accepts valid JSON and locates an error", () => {
    expect(validateJson('{"a": 1}')).toEqual([]);
    expect(validateJson("   ")).toEqual([]);
    const diagnostics = validateJson('{"a": 1,, "b": 2}');
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]?.severity).toBe("error");
    expect(diagnostics[0]?.from).toBeGreaterThanOrEqual(0);
    expect(diagnostics[0]?.to).toBeGreaterThan(diagnostics[0]?.from ?? 0);
    expect(diagnostics[0]?.message.length).toBeGreaterThan(0);
  });

  it("validateYaml accepts valid YAML and reports syntax errors", () => {
    expect(validateYaml("a: 1\nb:\n  - x\n  - y\n")).toEqual([]);
    expect(validateYaml("")).toEqual([]);
    const diagnostics = validateYaml("a: [1, 2\nb: {x: 1\n  - broken: : :\n");
    expect(diagnostics.length).toBeGreaterThan(0);
    expect(diagnostics[0]).toMatchObject({ severity: "error", message: "Syntax error" });
  });
});

describe("CodeBlock", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows the language label, the code and highlights JSON", () => {
    const { container } = render(<CodeBlock language="json" code={'{"a": 1}'} />);
    expect(screen.getByText("json")).toHaveClass("au-code__lang");
    expect(container.querySelector(".au-tok-key")).toHaveTextContent('"a"');
    expect(container.querySelector("pre")).toHaveTextContent('{"a": 1}');
  });

  it("a title replaces the language label; no bar means a floating copy button", () => {
    const { container, rerender } = render(<CodeBlock language="yaml" title="agent.yaml" code="a: 1" />);
    expect(screen.getByText("agent.yaml")).toHaveClass("au-code__name");
    expect(screen.queryByText("yaml")).not.toBeInTheDocument();
    rerender(<CodeBlock code="echo hi" />);
    expect(container.querySelector(".au-code")).toHaveClass("au-code--float");
    expect(container.querySelector(".au-code__bar")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Copy/ })).toBeInTheDocument();
  });

  it("copies the code to the clipboard and flips to Copied", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const onCopy = vi.fn();
    render(<CodeBlock language="yaml" code={"a: 1\nb: 2"} onCopy={onCopy} />);
    const button = screen.getByRole("button", { name: /Copy/ });
    await user.click(button);
    expect(writeText).toHaveBeenCalledWith("a: 1\nb: 2");
    expect(onCopy).toHaveBeenCalledWith("a: 1\nb: 2");
    expect(button).toHaveClass("is-copied");
    expect(button).toHaveTextContent("Copied");
    expect(screen.getByRole("status")).toHaveTextContent("Copied to clipboard");
  });

  it("copyToClipboard falls back to execCommand when the clipboard API is missing", async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    const exec = vi.fn().mockReturnValue(true);
    Object.defineProperty(document, "execCommand", { configurable: true, value: exec });
    await expect(copyToClipboard("hello")).resolves.toBe(true);
    expect(exec).toHaveBeenCalledWith("copy");
    exec.mockReturnValue(false);
    await expect(copyToClipboard("hello")).resolves.toBe(false);
  });

  it("line numbers wrap each line and marked lines are flagged", () => {
    const { container } = render(<CodeBlock language="yaml" code={"a: 1\nb: 2\nc: 3"} lineNumbers markedLines={[2]} />);
    expect(container.querySelector(".au-code")).toHaveClass("au-code--lines");
    const lines = container.querySelectorAll(".au-code__line");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toHaveClass("is-marked");
    expect(lines[0]).not.toHaveClass("is-marked");
  });

  it("plain turns highlighting off and wrap/maxHeight set the matching hooks", () => {
    const { container } = render(<CodeBlock language="json" code={'{"a": 1}'} plain wrap maxHeight={120} />);
    expect(container.querySelector(".au-tok-key")).not.toBeInTheDocument();
    expect(container.querySelector(".au-code")).toHaveClass("au-code--wrap");
    expect(container.querySelector("pre")).toHaveStyle("--au-code-max-h: 120px");
  });
});
