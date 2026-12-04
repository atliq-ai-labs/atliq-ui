import { useMemo, useRef, useState } from "react";
import type { CSSProperties, HTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { cx, useControllableState } from "../utils";

export interface FileTreeNode {
  id: string;
  label: string;
  /** Children make it a folder. An empty array is an empty folder. */
  children?: FileTreeNode[];
  /** Mono text at the right, e.g. a size. */
  meta?: ReactNode;
  disabled?: boolean;
}

export interface FileTreeProps extends Omit<HTMLAttributes<HTMLUListElement>, "onSelect" | "children"> {
  nodes: FileTreeNode[];
  selectedId?: string | null;
  defaultSelectedId?: string | null;
  onSelect?: (id: string, node: FileTreeNode) => void;
  expandedIds?: string[];
  defaultExpandedIds?: string[];
  onToggle?: (id: string, expanded: boolean) => void;
  /** Required: names the tree. */
  "aria-label": string;
}

interface FlatNode {
  node: FileTreeNode;
  level: number;
  parentId: string | null;
  setSize: number;
  posInSet: number;
}

function flatten(nodes: FileTreeNode[], expanded: Set<string>, level = 1, parentId: string | null = null, out: FlatNode[] = []): FlatNode[] {
  nodes.forEach((node, index) => {
    out.push({ node, level, parentId, setSize: nodes.length, posInSet: index + 1 });
    if (node.children && expanded.has(node.id)) flatten(node.children, expanded, level + 1, node.id, out);
  });
  return out;
}

/**
 * A nested, expandable file tree. ArrowUp and ArrowDown move, ArrowRight expands (or enters), ArrowLeft collapses
 * (or goes to the parent), Home and End jump, Enter and Space select, `*` expands the siblings, letters jump by name.
 */
export function FileTree({
  nodes,
  selectedId,
  defaultSelectedId,
  onSelect,
  expandedIds,
  defaultExpandedIds,
  onToggle,
  className,
  onKeyDown,
  ...rest
}: FileTreeProps) {
  const [selected, setSelected] = useControllableState<string | null>(selectedId, defaultSelectedId ?? null);
  const [expandedList, setExpandedList] = useControllableState<string[]>(expandedIds, defaultExpandedIds ?? []);
  const expanded = useMemo(() => new Set(expandedList), [expandedList]);
  const [focusId, setFocusId] = useState<string | null>(null);
  const refs = useRef(new Map<string, HTMLLIElement>());
  const typeahead = useRef({ text: "", timer: null as ReturnType<typeof setTimeout> | null });

  const flat = useMemo(() => flatten(nodes, expanded), [nodes, expanded]);
  const visibleIds = flat.map((entry) => entry.node.id);
  const tabbableId =
    focusId && visibleIds.includes(focusId) ? focusId : selected && visibleIds.includes(selected) ? selected : (visibleIds[0] ?? null);

  function setExpanded(id: string, open: boolean) {
    if (expanded.has(id) === open) return;
    const next = open ? [...expandedList, id] : expandedList.filter((x) => x !== id);
    setExpandedList(next);
    onToggle?.(id, open);
  }
  function focusNode(id: string | undefined) {
    if (!id) return;
    setFocusId(id);
    refs.current.get(id)?.focus();
  }
  function select(entry: FlatNode) {
    if (entry.node.disabled) return;
    setSelected(entry.node.id);
    onSelect?.(entry.node.id, entry.node);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const target = event.target as HTMLElement;
    const id = target.getAttribute("data-node-id");
    if (!id || target.getAttribute("role") !== "treeitem") return;
    const index = flat.findIndex((entry) => entry.node.id === id);
    const entry = flat[index];
    if (!entry) return;
    const isFolder = entry.node.children !== undefined;
    const open = expanded.has(id);
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        focusNode(flat[Math.min(index + 1, flat.length - 1)]?.node.id);
        return;
      case "ArrowUp":
        event.preventDefault();
        focusNode(flat[Math.max(index - 1, 0)]?.node.id);
        return;
      case "Home":
        event.preventDefault();
        focusNode(flat[0]?.node.id);
        return;
      case "End":
        event.preventDefault();
        focusNode(flat[flat.length - 1]?.node.id);
        return;
      case "ArrowRight":
        event.preventDefault();
        if (isFolder && !open) setExpanded(id, true);
        else if (isFolder && open) focusNode(flat[index + 1]?.parentId === id ? flat[index + 1]?.node.id : undefined);
        return;
      case "ArrowLeft":
        event.preventDefault();
        if (isFolder && open) setExpanded(id, false);
        else if (entry.parentId) focusNode(entry.parentId);
        return;
      case "Enter":
      case " ":
        event.preventDefault();
        select(entry);
        if (isFolder) setExpanded(id, !open);
        return;
      case "*": {
        event.preventDefault();
        const siblings = entry.parentId === null ? nodes : findChildren(nodes, entry.parentId);
        const toOpen = siblings.filter((n) => n.children !== undefined && !expanded.has(n.id)).map((n) => n.id);
        if (toOpen.length > 0) {
          setExpandedList([...expandedList, ...toOpen]);
          toOpen.forEach((openId) => onToggle?.(openId, true));
        }
        return;
      }
      default:
        break;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const state = typeahead.current;
      if (state.timer) clearTimeout(state.timer);
      state.text += event.key.toLowerCase();
      state.timer = setTimeout(() => {
        state.text = "";
      }, 500);
      const ordered = [...flat.slice(index + 1), ...flat.slice(0, index + 1)];
      const match = ordered.find((e) => e.node.label.toLowerCase().startsWith(state.text));
      if (match) {
        event.preventDefault();
        focusNode(match.node.id);
      }
    }
  }

  function renderNodes(list: FileTreeNode[], level: number): ReactNode {
    return list.map((node, index) => {
      const isFolder = node.children !== undefined;
      const open = isFolder && expanded.has(node.id);
      const isSelected = selected === node.id;
      return (
        <li
          key={node.id}
          ref={(el) => {
            if (el) refs.current.set(node.id, el);
            else refs.current.delete(node.id);
          }}
          role="treeitem"
          // Name the item by its own label; otherwise a folder's name would include every descendant.
          aria-label={node.label}
          data-node-id={node.id}
          aria-level={level}
          aria-setsize={list.length}
          aria-posinset={index + 1}
          aria-expanded={isFolder ? open : undefined}
          aria-selected={isSelected}
          aria-disabled={node.disabled ? true : undefined}
          tabIndex={tabbableId === node.id ? 0 : -1}
          style={{ "--au-level": level - 1 } as CSSProperties}
          onFocus={(event) => {
            if (event.target === event.currentTarget) setFocusId(node.id);
          }}
        >
          {/* The row is the pointer target; keyboard users act on the treeitem itself. */}
          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
          <div
            className="au-tree__row"
            onClick={() => {
              refs.current.get(node.id)?.focus();
              const entry = flat.find((e) => e.node.id === node.id);
              if (entry) select(entry);
              if (isFolder) setExpanded(node.id, !open);
            }}
          >
            <span className={cx("au-tree__twisty", !isFolder && "au-tree__twisty--none")} />
            <span className={cx("au-tree__icon", isFolder && "au-tree__icon--folder")} />
            <span className="au-tree__label">{node.label}</span>
            {node.meta ? <span className="au-tree__meta">{node.meta}</span> : null}
          </div>
          {isFolder && open ? (
            <ul role="group" className="au-tree__group">
              {renderNodes(node.children ?? [], level + 1)}
            </ul>
          ) : null}
        </li>
      );
    });
  }

  return (
    <ul {...rest} role="tree" className={cx("au-tree", className)} onKeyDown={handleKeyDown}>
      {renderNodes(nodes, 1)}
    </ul>
  );
}

function findChildren(nodes: FileTreeNode[], parentId: string): FileTreeNode[] {
  for (const node of nodes) {
    if (node.id === parentId) return node.children ?? [];
    if (node.children) {
      const found = findChildren(node.children, parentId);
      if (found.length > 0) return found;
    }
  }
  return [];
}
