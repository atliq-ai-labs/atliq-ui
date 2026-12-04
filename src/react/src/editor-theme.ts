import type { Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags } from "@lezer/highlight";

/**
 * A strictly monochrome CodeMirror theme. It only references `var(--au-*)` custom properties, so it flips with the
 * theme without re-creating the editor. Lint markers are drawn with text and line styles, never colour.
 */
export const atliqEditorTheme: Extension = EditorView.theme({
  "&": {
    color: "var(--au-fg)",
    backgroundColor: "transparent",
    fontFamily: "var(--au-font-mono)",
    fontSize: "12.5px",
  },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "var(--au-font-mono)", lineHeight: "1.65", overflow: "auto" },
  ".cm-content": { caretColor: "var(--au-fg)", padding: "12px 0" },
  ".cm-line": { padding: "0 16px" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--au-fg)", borderLeftWidth: "2px" },
  ".cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-content ::selection": {
    backgroundColor: "var(--au-line-strong)",
  },
  ".cm-activeLine": { backgroundColor: "var(--au-hatch)" },
  ".cm-gutters": {
    backgroundColor: "transparent",
    color: "var(--au-fg-3)",
    border: "none",
    fontFamily: "var(--au-font-mono)",
  },
  ".cm-gutterElement": { fontVariantNumeric: "tabular-nums" },
  ".cm-lineNumbers .cm-gutterElement": { padding: "0 8px 0 16px", minWidth: "40px" },
  ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--au-fg)" },
  ".cm-matchingBracket, &.cm-focused .cm-matchingBracket": {
    backgroundColor: "transparent",
    outline: "1px solid var(--au-control)",
  },
  ".cm-nonmatchingBracket": { textDecoration: "underline wavy", textDecorationThickness: "1px" },
  ".cm-placeholder": { color: "var(--au-fg-3)", fontStyle: "italic" },
  // Lint underlines: line style carries severity.
  ".cm-lintRange": { backgroundImage: "none", paddingBottom: "0" },
  ".cm-lintRange-error": {
    textDecoration: "underline wavy var(--au-fg)",
    textDecorationThickness: "1px",
    textUnderlineOffset: "3px",
  },
  ".cm-lintRange-warning": {
    textDecoration: "underline dotted var(--au-fg)",
    textDecorationThickness: "1px",
    textUnderlineOffset: "3px",
  },
  ".cm-lintRange-info": {
    textDecoration: "underline dashed var(--au-fg-3)",
    textDecorationThickness: "1px",
    textUnderlineOffset: "3px",
  },
  ".cm-lintRange-active": { backgroundColor: "var(--au-surface-2)" },
  ".cm-lintRange-hint": { backgroundImage: "none", textDecoration: "underline dotted var(--au-fg-3)", textDecorationThickness: "1px", textUnderlineOffset: "3px" },
  // Zero-length diagnostics get a small triangle: monochrome too (the default is a red one).
  ".cm-lintPoint:after": { borderBottom: "4px solid var(--au-fg)" },
  ".cm-lintPoint-warning:after": { borderBottomColor: "var(--au-fg-2)" },
  ".cm-lintPoint-info:after": { borderBottomColor: "var(--au-fg-3)" },
  ".cm-lintPoint-hint:after": { borderBottomColor: "var(--au-fg-3)" },
  // Gutter markers: a text glyph, never the default coloured SVG.
  ".cm-lint-marker": { content: "none", width: "auto", height: "auto", fontFamily: "var(--au-font-mono)", fontSize: "11px", fontWeight: "700", lineHeight: "1.65" },
  ".cm-lint-marker-error": { content: "none" },
  ".cm-lint-marker-warning": { content: "none" },
  ".cm-lint-marker-info": { content: "none" },
  ".cm-lint-marker-error::before": { content: '"!"', color: "var(--au-fg)" },
  ".cm-lint-marker-warning::before": { content: '"?"', color: "var(--au-fg-2)" },
  ".cm-lint-marker-info::before": { content: '"i"', color: "var(--au-fg-3)" },
  ".cm-tooltip": {
    backgroundColor: "var(--au-surface)",
    color: "var(--au-fg)",
    border: "1px solid var(--au-line-strong)",
    borderRadius: "0",
    fontFamily: "var(--au-font-ui)",
    fontSize: "12px",
  },
  ".cm-tooltip.cm-tooltip-lint": { padding: "0" },
  ".cm-diagnostic": { padding: "6px 10px", borderLeft: "3px solid var(--au-fg)", fontFamily: "var(--au-font-mono)", fontSize: "12px" },
  ".cm-diagnostic-error": { borderLeft: "3px solid var(--au-fg)" },
  ".cm-diagnostic-warning": { borderLeft: "3px dashed var(--au-fg-2)" },
  ".cm-diagnostic-info": { borderLeft: "3px dotted var(--au-fg-3)" },
  ".cm-diagnostic-hint": { borderLeft: "3px dotted var(--au-fg-3)" },
});

/** Syntax by weight, italics and underline only: keys bold, strings regular, numbers underlined, comments italic. */
export const atliqHighlightStyle = HighlightStyle.define([
  { tag: [tags.propertyName, tags.definition(tags.propertyName), tags.heading, tags.tagName], fontWeight: "700", color: "var(--au-fg)" },
  { tag: [tags.string, tags.special(tags.string), tags.content], fontWeight: "400", color: "var(--au-fg-2)" },
  { tag: [tags.number, tags.integer, tags.float], textDecoration: "underline", textUnderlineOffset: "3px", textDecorationThickness: "1px", color: "var(--au-fg)" },
  { tag: [tags.bool, tags.null, tags.atom], fontStyle: "italic", color: "var(--au-fg)" },
  { tag: [tags.keyword, tags.typeName], fontWeight: "700", fontStyle: "italic" },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], fontStyle: "italic", color: "var(--au-fg-3)" },
  { tag: [tags.separator, tags.punctuation, tags.bracket, tags.squareBracket, tags.brace, tags.meta], color: "var(--au-fg-3)" },
  { tag: tags.invalid, textDecoration: "underline wavy", textDecorationThickness: "1px" },
]);

export const atliqHighlight: Extension = syntaxHighlighting(atliqHighlightStyle);

/** Height controls as a theme (fixed height, or min and max). */
export function sizeTheme(size: { height?: string; minHeight?: string; maxHeight?: string }): Extension {
  const spec: Record<string, string> = {};
  if (size.height) spec.height = size.height;
  if (size.minHeight) spec.minHeight = size.minHeight;
  if (size.maxHeight) spec.maxHeight = size.maxHeight;
  return EditorView.theme({ "&": spec, ".cm-scroller": { overflow: "auto" } });
}
