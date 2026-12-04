import { useState } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../utils";

export interface JsonViewerProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  value: unknown;
  /** Levels expanded at first (default 1: the top level open, nested values collapsed). */
  defaultExpandedDepth?: number;
  /** Label for the root node. Without it the root's entries are listed directly. */
  rootLabel?: string;
}

function isContainer(value: unknown): value is Record<string, unknown> | unknown[] {
  return typeof value === "object" && value !== null;
}

function summary(value: Record<string, unknown> | unknown[]): string {
  if (Array.isArray(value)) return `[ ${value.length} ${value.length === 1 ? "item" : "items"} ]`;
  const count = Object.keys(value).length;
  return `{ ${count} ${count === 1 ? "key" : "keys"} }`;
}

function scalar(value: unknown): { text: string; className: string } {
  if (value === null) return { text: "null", className: "au-tok-null" };
  if (typeof value === "string") return { text: JSON.stringify(value), className: "au-tok-str" };
  if (typeof value === "number") return { text: String(value), className: "au-tok-num" };
  if (typeof value === "boolean") return { text: String(value), className: "au-tok-bool" };
  if (value === undefined) return { text: "undefined", className: "au-tok-null" };
  return { text: String(value), className: "au-tok-str" };
}

/**
 * A collapsible, monochrome JSON viewer. Keys are bold, strings regular, numbers underlined, booleans and null
 * italic. Toggles are buttons with `aria-expanded`.
 */
export function JsonViewer({ value, defaultExpandedDepth = 1, rootLabel, className, ...rest }: JsonViewerProps) {
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const isOpen = (path: string, depth: number) => overrides[path] ?? depth < defaultExpandedDepth;
  const toggle = (path: string, depth: number) => setOverrides((current) => ({ ...current, [path]: !isOpen(path, depth) }));

  function node(label: string | number | undefined, val: unknown, path: string, depth: number): ReactNode {
    const labelText = label === undefined ? "root" : String(label);
    const key = label !== undefined ? <span className={typeof label === "number" ? "au-tok-num" : "au-json__key"}>{label}</span> : null;
    const colon = label !== undefined ? <span className="au-tok-punct">:</span> : null;
    if (!isContainer(val)) {
      const s = scalar(val);
      return (
        <li key={path}>
          <div className="au-json__row">
            <span className="au-json__spacer" />
            {key}
            {colon}
            <span className={cx("au-json__value", s.className)}>{s.text}</span>
          </div>
        </li>
      );
    }
    const entries: Array<[string | number, unknown]> = Array.isArray(val) ? val.map((v, i): [number, unknown] => [i, v]) : Object.entries(val);
    const open = isOpen(path, depth);
    return (
      <li key={path}>
        <div className="au-json__row">
          <button
            type="button"
            className="au-json__toggle"
            aria-expanded={open}
            aria-label={`${open ? "Collapse" : "Expand"} ${labelText}`}
            onClick={() => toggle(path, depth)}
          />
          {key}
          {colon}
          {open ? null : <span className="au-json__summary">{summary(val)}</span>}
        </div>
        {open && entries.length > 0 ? <ul>{entries.map(([k, v]) => node(k, v, `${path}/${String(k)}`, depth + 1))}</ul> : null}
      </li>
    );
  }

  let content: ReactNode;
  if (rootLabel !== undefined || !isContainer(value)) {
    content = <ul>{node(rootLabel, value, "", 0)}</ul>;
  } else {
    const entries: Array<[string | number, unknown]> = Array.isArray(value) ? value.map((v, i): [number, unknown] => [i, v]) : Object.entries(value);
    content = <ul>{entries.map(([k, v]) => node(k, v, `/${String(k)}`, 1))}</ul>;
  }
  return (
    <div {...rest} className={cx("au-json", className)}>
      {content}
    </div>
  );
}
