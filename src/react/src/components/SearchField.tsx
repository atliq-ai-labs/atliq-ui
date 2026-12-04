import { forwardRef, useEffect, useId, useRef } from "react";
import type { ChangeEvent, InputHTMLAttributes, KeyboardEvent } from "react";
import { cx, isTypingTarget, mergeRefs, useControllableState } from "../utils";
import { Kbd } from "./Badge";

export interface SearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "type" | "value" | "defaultValue" | "onChange"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Native change event, if you need it. */
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  onClear?: () => void;
  /** Accessible name (visually hidden label). */
  label?: string;
  /** Focus the field when `/` is pressed outside any text field. */
  hotkey?: boolean;
  size?: "sm" | "md";
}

/** A search input with a `/` shortcut hint while empty and a clear button once it has text. Escape clears. */
export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  {
    value,
    defaultValue,
    onValueChange,
    onChange,
    onClear,
    label = "Search",
    hotkey = false,
    size = "md",
    placeholder,
    className,
    id,
    onKeyDown,
    ...rest
  },
  ref,
) {
  const generated = useId();
  const inputId = id ?? `au-search-${generated}`;
  const inner = useRef<HTMLInputElement>(null);
  const [text, setText] = useControllableState<string>(value, defaultValue ?? "", onValueChange);

  useEffect(() => {
    if (!hotkey) return undefined;
    function onDocumentKey(event: globalThis.KeyboardEvent) {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      inner.current?.focus();
    }
    document.addEventListener("keydown", onDocumentKey);
    return () => document.removeEventListener("keydown", onDocumentKey);
  }, [hotkey]);

  function clear() {
    setText("");
    onClear?.();
    inner.current?.focus();
  }
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape" && text) {
      event.preventDefault();
      event.stopPropagation();
      clear();
    }
    onKeyDown?.(event);
  }

  return (
    <div className={cx("au-search", size === "sm" && "au-search--sm", className)}>
      <label className="au-sr-only" htmlFor={inputId}>
        {label}
      </label>
      <input
        {...rest}
        id={inputId}
        ref={mergeRefs(ref, inner)}
        type="search"
        value={text}
        placeholder={placeholder ?? label}
        className={cx("au-input au-search__input", size === "sm" && "au-input--sm")}
        onChange={(event) => {
          setText(event.target.value);
          onChange?.(event);
        }}
        onKeyDown={handleKeyDown}
      />
      {text ? (
        <button type="button" className="au-search__clear" aria-label="Clear search" onClick={clear} />
      ) : (
        <span className="au-search__hint" aria-hidden="true">
          <Kbd>/</Kbd>
        </span>
      )}
    </div>
  );
});
