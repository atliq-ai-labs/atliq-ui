import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { Annotation, Compartment, EditorState } from "@codemirror/state";
import type { Extension } from "@codemirror/state";
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers as cmLineNumbers,
  placeholder as cmPlaceholder,
} from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentLess, indentMore } from "@codemirror/commands";
import { bracketMatching, indentOnInput, indentUnit } from "@codemirror/language";
import { json } from "@codemirror/lang-json";
import { yaml } from "@codemirror/lang-yaml";
import { lintGutter, setDiagnostics } from "@codemirror/lint";
import { clamp, cx, useLatest } from "../utils";
import { atliqEditorTheme, atliqHighlight, sizeTheme } from "../editor-theme";
import type { EditorDiagnostic } from "../validate";

export type EditorLanguage = "yaml" | "json" | "text";

export interface CursorInfo {
  line: number;
  column: number;
  offset: number;
}

export interface CodeEditorHandle {
  /** The underlying CodeMirror view (null before mount). */
  getView: () => EditorView | null;
  focus: () => void;
}

export interface CodeEditorProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "title"> {
  /** The document. The editor is controlled: it only changes when this differs from its content. */
  value: string;
  onChange?: (value: string) => void;
  language?: EditorLanguage;
  readOnly?: boolean;
  /** Show line numbers (default true). */
  lineNumbers?: boolean;
  /** Lint markers: wavy underline for errors, dotted for warnings, dashed for info; a text glyph in the gutter. */
  diagnostics?: EditorDiagnostic[];
  onCursor?: (cursor: CursorInfo) => void;
  /** Accessible name of the text area (required for screen readers). */
  ariaLabel?: string;
  /** Fixed height, or use minHeight and maxHeight. Numbers are px. */
  height?: number | string;
  minHeight?: number | string;
  maxHeight?: number | string;
  /**
   * Make Tab indent (default false, so Tab leaves the editor). When true, press Escape and then Tab to move focus
   * out, as in other code editors.
   */
  indentWithTab?: boolean;
  /** Wrap long lines. */
  wrap?: boolean;
  placeholder?: string;
  /** A bar above the editor: file name and status. */
  title?: ReactNode;
  status?: ReactNode;
}

const External = Annotation.define<boolean>();
const languageSlot = new Compartment();
const readOnlySlot = new Compartment();
const numbersSlot = new Compartment();
const tabSlot = new Compartment();
const attrsSlot = new Compartment();
const sizeSlot = new Compartment();
const placeholderSlot = new Compartment();
const wrapSlot = new Compartment();

function languageExtension(language: EditorLanguage): Extension {
  if (language === "json") return json();
  if (language === "yaml") return yaml();
  return [];
}
function toCss(value: number | string | undefined): string | undefined {
  return typeof value === "number" ? `${value}px` : value;
}

/** The smallest single change turning `from` into `to` (keeps the cursor where it is). */
export function diffRange(from: string, to: string): { from: number; to: number; insert: string } {
  let start = 0;
  const max = Math.min(from.length, to.length);
  while (start < max && from.charCodeAt(start) === to.charCodeAt(start)) start += 1;
  let endFrom = from.length;
  let endTo = to.length;
  while (endFrom > start && endTo > start && from.charCodeAt(endFrom - 1) === to.charCodeAt(endTo - 1)) {
    endFrom -= 1;
    endTo -= 1;
  }
  return { from: start, to: endFrom, insert: to.slice(start, endTo) };
}

/**
 * A CodeMirror 6 editor for YAML and JSON with a monochrome theme that follows the app theme,
 * line numbers, lint markers (`diagnostics`) and a controlled `value`.
 */
export const CodeEditor = forwardRef<CodeEditorHandle, CodeEditorProps>(function CodeEditor(
  {
    value,
    onChange,
    language = "text",
    readOnly = false,
    lineNumbers = true,
    diagnostics,
    onCursor,
    ariaLabel,
    height,
    minHeight = 160,
    maxHeight,
    indentWithTab = false,
    wrap = false,
    placeholder,
    title,
    status,
    className,
    ...rest
  },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useLatest(onChange);
  const onCursorRef = useLatest(onCursor);
  const escape = useRef({ escaped: false });

  const tabExtension = (enabled: boolean): Extension =>
    enabled
      ? [
          keymap.of([
            {
              key: "Escape",
              run: () => {
                escape.current.escaped = true;
                return false;
              },
            },
            {
              key: "Tab",
              run: (view) => {
                if (escape.current.escaped) {
                  escape.current.escaped = false;
                  return false;
                }
                return indentMore(view);
              },
              shift: (view) => {
                if (escape.current.escaped) {
                  escape.current.escaped = false;
                  return false;
                }
                return indentLess(view);
              },
            },
          ]),
          EditorView.domEventHandlers({
            keydown(event) {
              if (event.key !== "Escape" && event.key !== "Tab") escape.current.escaped = false;
              return false;
            },
          }),
        ]
      : [];
  const attrsExtension = (label: string | undefined, locked: boolean): Extension =>
    EditorView.contentAttributes.of({
      ...(label ? { "aria-label": label } : {}),
      ...(locked ? { "aria-readonly": "true" } : {}),
    });
  const sizeExtension = (): Extension => sizeTheme({ height: toCss(height), minHeight: toCss(minHeight), maxHeight: toCss(maxHeight) });

  // The first render's props build the initial state; later changes go through compartments below.
  const initial = useRef({ value, language, readOnly, lineNumbers, ariaLabel, indentWithTab, wrap, placeholder });

  useEffect(() => {
    const parent = hostRef.current;
    if (!parent) return undefined;
    const init = initial.current;
    const state = EditorState.create({
      doc: init.value,
      extensions: [
        numbersSlot.of(init.lineNumbers ? [cmLineNumbers(), highlightActiveLineGutter()] : []),
        history(),
        drawSelection(),
        highlightActiveLine(),
        indentOnInput(),
        bracketMatching(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        tabSlot.of(tabExtension(init.indentWithTab)),
        EditorState.tabSize.of(2),
        indentUnit.of("  "),
        atliqHighlight,
        lintGutter(),
        atliqEditorTheme,
        languageSlot.of(languageExtension(init.language)),
        readOnlySlot.of(EditorState.readOnly.of(init.readOnly)),
        attrsSlot.of(attrsExtension(init.ariaLabel, init.readOnly)),
        sizeSlot.of(sizeExtension()),
        placeholderSlot.of(init.placeholder ? cmPlaceholder(init.placeholder) : []),
        wrapSlot.of(init.wrap ? EditorView.lineWrapping : []),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && !update.transactions.some((tr) => tr.annotation(External))) {
            onChangeRef.current?.(update.state.doc.toString());
          }
          const cursor = onCursorRef.current;
          if (cursor && (update.selectionSet || update.docChanged)) {
            const head = update.state.selection.main.head;
            const line = update.state.doc.lineAt(head);
            cursor({ line: line.number, column: head - line.from + 1, offset: head });
          }
        }),
      ],
    });
    const view = new EditorView({ state, parent });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // The view is created once; props flow in through the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useImperativeHandle(ref, () => ({ getView: () => viewRef.current, focus: () => viewRef.current?.focus() }), []);

  // Controlled value: only dispatch when the document really differs, with the smallest change.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current === value) return;
    view.dispatch({ changes: diffRange(current, value), annotations: External.of(true) });
  }, [value]);

  useEffect(() => {
    viewRef.current?.dispatch({ effects: languageSlot.reconfigure(languageExtension(language)) });
  }, [language]);
  useEffect(() => {
    viewRef.current?.dispatch({ effects: [readOnlySlot.reconfigure(EditorState.readOnly.of(readOnly)), attrsSlot.reconfigure(attrsExtension(ariaLabel, readOnly))] });
  }, [readOnly, ariaLabel]);
  useEffect(() => {
    viewRef.current?.dispatch({ effects: numbersSlot.reconfigure(lineNumbers ? [cmLineNumbers(), highlightActiveLineGutter()] : []) });
  }, [lineNumbers]);
  useEffect(() => {
    viewRef.current?.dispatch({ effects: tabSlot.reconfigure(tabExtension(indentWithTab)) });
  }, [indentWithTab]);
  useEffect(() => {
    viewRef.current?.dispatch({ effects: sizeSlot.reconfigure(sizeExtension()) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [height, minHeight, maxHeight]);
  useEffect(() => {
    viewRef.current?.dispatch({ effects: placeholderSlot.reconfigure(placeholder ? cmPlaceholder(placeholder) : []) });
  }, [placeholder]);
  useEffect(() => {
    viewRef.current?.dispatch({ effects: wrapSlot.reconfigure(wrap ? EditorView.lineWrapping : []) });
  }, [wrap]);

  // Lint markers.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const length = view.state.doc.length;
    const list = (diagnostics ?? []).map((d) => ({ ...d, from: clamp(d.from, 0, length), to: clamp(d.to, 0, length) }));
    view.dispatch(setDiagnostics(view.state, list));
  }, [diagnostics, value]);

  return (
    <div {...rest} className={cx("au-editor", className)} data-language={language}>
      {title !== undefined || status !== undefined ? (
        <div className="au-editor__bar">
          <span>{title}</span>
          {status !== undefined ? <span className="au-editor__status">{status}</span> : null}
        </div>
      ) : null}
      <div ref={hostRef} />
    </div>
  );
});
