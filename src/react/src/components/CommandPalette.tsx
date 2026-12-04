import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { cx } from "../utils";
import { useOverlay } from "../overlay";
import { useHotkeys } from "../hotkeys";
import { Kbd, KbdSeq } from "./Badge";

export interface CommandItem {
  id: string;
  title: string;
  /** Muted second line. */
  hint?: string;
  group?: string;
  /** Shown at the right, e.g. ["G", "A"] or "R". */
  shortcut?: string | string[];
  /** Extra words that match in the filter. */
  keywords?: string[];
  disabled?: boolean;
  onSelect: () => void;
}

/** Subsequence score: higher is better, -1 means no match. An empty query scores 0. */
export function fuzzyScore(query: string, text: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const t = text.toLowerCase();
  const exact = t.indexOf(q);
  if (exact >= 0) return 1000 - exact * 2 + (exact === 0 ? 200 : 0) - (t.length - q.length) * 0.1;
  let score = 0;
  let ti = 0;
  let streak = 0;
  for (const ch of q) {
    if (ch === " ") continue;
    const found = t.indexOf(ch, ti);
    if (found < 0) return -1;
    streak = found === ti ? streak + 1 : 0;
    score += 10 + streak * 5 - Math.min(found - ti, 8);
    ti = found + 1;
  }
  return score;
}

/** Filters and ranks items; groups keep their first-appearance order, items rank within a group. */
export function fuzzyFilter(items: CommandItem[], query: string): CommandItem[] {
  const q = query.trim();
  if (!q) return items;
  const scored = items
    .map((item, index) => {
      const titleScore = fuzzyScore(q, item.title);
      const extra = fuzzyScore(q, [item.group, item.hint, ...(item.keywords ?? [])].filter(Boolean).join(" "));
      const score = Math.max(titleScore, extra >= 0 ? extra * 0.5 : -1);
      return { item, index, score };
    })
    .filter((entry) => entry.score >= 0);
  const groupOrder: string[] = [];
  for (const entry of scored) {
    const g = entry.item.group ?? "";
    if (!groupOrder.includes(g)) groupOrder.push(g);
  }
  return scored
    .sort((a, b) => {
      const ga = groupOrder.indexOf(a.item.group ?? "");
      const gb = groupOrder.indexOf(b.item.group ?? "");
      return ga - gb || b.score - a.score || a.index - b.index;
    })
    .map((entry) => entry.item);
}

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CommandItem[];
  placeholder?: string;
  emptyLabel?: string;
  /** Global shortcut that toggles the palette (default "mod+k"). `false` disables it. */
  hotkey?: string | false;
  /** Accessible name of the dialog. */
  label?: string;
}

/**
 * The command palette (Ctrl/Cmd+K): a filterable combobox over a listbox. Arrow keys move, Enter runs,
 * Escape closes, focus is trapped and restored.
 */
export function CommandPalette({
  open,
  onOpenChange,
  items,
  placeholder = "Jump to a page or run an action",
  emptyLabel = "No matches.",
  hotkey = "mod+k",
  label = "Command palette",
}: CommandPaletteProps) {
  const uid = useId();
  const listId = `${uid}-list`;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useHotkeys(hotkey ? { [hotkey]: () => onOpenChange(!open) } : {}, { enabled: hotkey !== false });
  useOverlay({ open, onClose: () => onOpenChange(false), containerRef: panelRef });

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
    }
  }, [open]);

  const results = useMemo(() => fuzzyFilter(items, query), [items, query]);
  const clampedActive = Math.min(active, Math.max(results.length - 1, 0));

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [clampedActive, results]);

  function run(item: CommandItem | undefined) {
    if (!item || item.disabled) return;
    onOpenChange(false);
    item.onSelect();
  }
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(results.length ? (clampedActive + 1) % results.length : 0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(results.length ? (clampedActive - 1 + results.length) % results.length : 0);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActive(Math.max(results.length - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      run(results[clampedActive]);
    }
  }

  if (!open || typeof document === "undefined") return null;

  let lastGroup: string | undefined | null = null;
  return createPortal(
    <div
      className="au-cmdk"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          event.preventDefault();
          onOpenChange(false);
        }
      }}
    >
      <div ref={panelRef} className="au-cmdk__panel" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        <div className="au-cmdk__bar">
          <span className="au-cmdk__prompt" aria-hidden="true" />
          <input
            className="au-cmdk__input"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-label={placeholder}
            aria-activedescendant={results.length ? `${uid}-opt-${clampedActive}` : undefined}
            placeholder={placeholder}
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
          />
        </div>
        <ul ref={listRef} className="au-cmdk__list" id={listId} role="listbox" aria-label="Results">
          {results.length === 0 ? (
            <li className="au-cmdk__empty" role="presentation">
              {emptyLabel}
            </li>
          ) : (
            results.map((item, index) => {
              const groupLabel = item.group;
              const showGroup = groupLabel !== lastGroup && groupLabel !== undefined;
              lastGroup = groupLabel;
              const shortcut = typeof item.shortcut === "string" ? [item.shortcut] : item.shortcut;
              return (
                <ResultRow
                  key={item.id}
                  id={`${uid}-opt-${index}`}
                  item={item}
                  group={showGroup ? groupLabel : undefined}
                  selected={index === clampedActive}
                  shortcut={shortcut}
                  onHover={() => setActive(index)}
                  onRun={() => run(item)}
                />
              );
            })
          )}
        </ul>
        <div className="au-cmdk__footer">
          <span>
            <Kbd>{"↑"}</Kbd>
            <Kbd>{"↓"}</Kbd> navigate
          </span>
          <span>
            <Kbd>Enter</Kbd> open
          </span>
          <span>
            <Kbd>Esc</Kbd> close
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}

interface ResultRowProps {
  id: string;
  item: CommandItem;
  group: string | undefined;
  selected: boolean;
  shortcut: string[] | undefined;
  onHover: () => void;
  onRun: () => void;
}

function ResultRow({ id, item, group, selected, shortcut, onHover, onRun }: ResultRowProps) {
  return (
    <>
      {group ? (
        <li className="au-cmdk__group" role="presentation">
          {group}
        </li>
      ) : null}
      {/* Options are not focusable by design: the combobox input keeps focus (aria-activedescendant). */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
      <li
        id={id}
        role="option"
        aria-selected={selected}
        aria-disabled={item.disabled ? true : undefined}
        className={cx("au-cmdk__item")}
        onMouseMove={onHover}
        onClick={onRun}
      >
        <span className="au-cmdk__item-main">
          <span className="au-cmdk__item-title">{item.title}</span>
          {item.hint ? <span className="au-cmdk__item-hint">{item.hint}</span> : null}
        </span>
        <span className="au-cmdk__item-end">
          {shortcut ? <KbdSeq keys={shortcut} /> : null}
          <span className="au-cmdk__arrow" aria-hidden="true" />
        </span>
      </li>
    </>
  );
}
