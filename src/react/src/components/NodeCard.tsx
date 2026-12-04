import type { HTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { cx } from "../utils";
import { StatusBadge } from "./Badge";
import type { StatusKey } from "./Badge";
import { Icon } from "./Icon";
import type { IconName } from "./Icon";

export type NodeType = "llm" | "agent" | "tool" | "branch" | "approval" | "end";

export const NODE_TYPES: NodeType[] = ["llm", "agent", "tool", "branch", "approval", "end"];

const NODE_CLASS: Record<NodeType, string> = {
  llm: "au-node--llm",
  agent: "au-node--agent",
  tool: "au-node--tool",
  branch: "au-node--branch",
  approval: "au-node--approval",
  end: "au-node--end",
};
const NODE_ICON: Record<NodeType, IconName> = {
  llm: "node-llm",
  agent: "node-agent",
  tool: "node-tool",
  branch: "node-branch",
  approval: "node-approval",
  end: "node-end",
};
export const NODE_TYPE_LABELS: Record<NodeType, string> = {
  llm: "LLM",
  agent: "Agent",
  tool: "Tool",
  branch: "Branch",
  approval: "Approval",
  end: "End",
};

export interface NodeCardProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Told apart by glyph and border style, never by colour: llm solid, agent double, tool dashed, branch dotted, approval thick, end inverse. */
  type: NodeType;
  title: ReactNode;
  subtitle?: ReactNode;
  status?: StatusKey;
  footer?: ReactNode;
  selected?: boolean;
  /** Pulsing outline while the node runs (steady under reduced motion). */
  executing?: boolean;
  error?: boolean;
  /** Input handle slot. `true` draws the default square handle; or pass your own (an xyflow `<Handle className="au-handle au-handle--in" />`). */
  inputs?: ReactNode | boolean;
  /** Output handle slot. */
  outputs?: ReactNode | boolean;
  /** Enter, Space and click call this. */
  onActivate?: () => void;
}

/**
 * A workflow canvas node: type glyph, title, subtitle, status and handle slots. It is a focusable button that
 * reports its selection with `aria-pressed` (the visual state is `is-selected`).
 */
export function NodeCard({
  type,
  title,
  subtitle,
  status,
  footer,
  selected,
  executing,
  error,
  inputs,
  outputs,
  onActivate,
  onClick,
  onKeyDown,
  className,
  children,
  ...rest
}: NodeCardProps) {
  const hasHandles = Boolean(inputs) || Boolean(outputs);
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onActivate?.();
    }
  }
  return (
    <div
      {...rest}
      role="button"
      tabIndex={0}
      aria-pressed={selected ?? false}
      aria-busy={executing ? true : undefined}
      data-node-type={type}
      className={cx("au-node", NODE_CLASS[type], selected && "is-selected", executing && "is-executing", error && "is-error", className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) onActivate?.();
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="au-node__head">
        <Icon name={NODE_ICON[type]} className="au-node__glyph" />
        <span className="au-node__type">{NODE_TYPE_LABELS[type]}</span>
        {status ? <StatusBadge status={status} size="sm" className="au-node__status" /> : null}
      </div>
      <div className="au-node__body">
        <span className="au-node__title">{title}</span>
        {subtitle ? <span className="au-node__sub">{subtitle}</span> : null}
        {children}
      </div>
      {footer ? <div className="au-node__foot">{footer}</div> : null}
      {hasHandles ? (
        <div className="au-node__handles">
          {inputs === true ? <span className="au-handle au-handle--in" /> : inputs || null}
          {outputs === true ? <span className="au-handle au-handle--out" /> : outputs || null}
        </div>
      ) : null}
    </div>
  );
}
