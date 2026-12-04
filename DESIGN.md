# Atliq design system: black and white, editorial, quiet

Direction: a modern, strictly achromatic interface (black, white and greys only), with the calm confidence of an editorial
site: big italic serif titles, small monospaced labels, hairline rules, square corners, generous space, and one signature
image motif (halftone / dither). The reference for the feel is armatureailabs.com. Take the *language* (type pairing,
hairlines, numbered sections, figure captions, boxed panels, arrow affordances, a theme dot) and nothing else: no copied
copy, logo, imagery or colour. There is no accent colour anywhere.

Both products (Atliq AgentBuilder and Atliq Enterprise RAG) and the style guide use these tokens and components.

## Principles

1. **Monochrome, so structure does the work.** Hierarchy comes from size, weight, spacing, rules, inversion (white on
   black) and glyphs, never from colour. Status is always text plus a glyph, never colour alone.
2. **Calm density.** Developer tools are dense. Use hairline tables, 13px body text and tight rows, but keep wide margins,
   large page titles and clear grouping so a screen reads in one pass.
3. **Every screen answers: where am I, what can I do next?** Page header (eyebrow, title, one-line description, primary
   action), then content. Every empty state names the next step and offers it as a button.
4. **Keyboard first.** Visible focus everywhere, shortcuts for frequent actions, a command palette (`Ctrl/Cmd+K`) that
   jumps to pages and runs actions, `?` for the shortcut sheet. Everything reachable by Tab in a sensible order.
5. **Feedback within 100 ms.** Skeletons (hatch pattern) instead of spinners where the shape is known, optimistic updates
   with undo toasts for reversible actions, inline validation next to the field, confirmations only for destructive
   actions and always naming what will be deleted.
6. **Accessible.** WCAG AA contrast in both themes (verify programmatically), 2px focus outline, targets of at least
   32px, `prefers-reduced-motion` turns every animation off, semantic HTML, labelled controls, `aria-live` for toasts and
   async results. The theme follows the system and can be toggled; the choice is remembered.
7. **Motion is only an answer to a gesture** (120 to 160 ms, ease-out): arrow nudges 3px on hover, rows lighten, panels
   slide. The halftone image may drift slowly; it stops under reduced motion.

## Tokens (CSS custom properties, `--au-*`)

Dark is the default (`:root` and `[data-theme="dark"]`); light is `[data-theme="light"]`; with no attribute the system
setting decides (`prefers-color-scheme`). All values below are final.

| Token | Dark | Light | Use |
|---|---|---|---|
| `--au-bg` | `#111110` | `#f6f6f2` | page |
| `--au-surface` | `#1a1a19` | `#ffffff` | panels, inputs |
| `--au-surface-2` | `#252524` | `#ededeb` | hover, selected rows, code |
| `--au-line` | `rgb(246 246 242 / 0.14)` | `rgb(17 17 16 / 0.17)` | hairlines |
| `--au-line-strong` | `rgb(246 246 242 / 0.32)` | `rgb(17 17 16 / 0.35)` | input and panel borders, dividers that matter |
| `--au-fg` | `#f6f6f2` | `#111110` | text |
| `--au-fg-2` | `#c4c4bd` | `#3a3a38` | secondary text |
| `--au-fg-3` | `#8e8e87` | `#6b6862` | labels, captions (still AA for normal text on `--au-bg`) |
| `--au-inverse-bg` | `#f6f6f2` | `#111110` | primary buttons, selected tabs, tooltips, error blocks |
| `--au-inverse-fg` | `#111110` | `#f6f6f2` | text on inverse |
| `--au-focus` | `#f6f6f2` | `#111110` | focus outline colour |
| `--au-scrim` | `rgb(0 0 0 / 0.6)` | `rgb(17 17 16 / 0.35)` | modal backdrop |

Type:

| Token | Value |
|---|---|
| `--au-font-display` | `"Instrument Serif", Georgia, "Times New Roman", serif` (titles, usually italic) |
| `--au-font-ui` | `"Inter", system-ui, -apple-system, "Segoe UI", sans-serif` (body text, tables, forms) |
| `--au-font-mono` | `"Space Mono", ui-monospace, SFMono-Regular, Consolas, monospace` (labels, buttons, nav, ids, code, numbers in stats) |

Scale (px): 11 (mono caps labels, letter-spacing 0.08em), 12 (mono small), 13 (dense UI), 14 (body), 16, 20, 28
(section titles, italic serif), 44 (page titles, italic serif), 72 to 96 (hero, italic serif, second line in `--au-fg-3`).
Line height 1.5 for text, 1.05 for display. Tabular numerals in tables and stats. Fonts are vendored woff2 files
(OFL: Instrument Serif, Space Mono, Inter), never loaded from a CDN, with `font-display: swap`.

Space: 4px base (4, 8, 12, 16, 24, 32, 48, 72, 112). Radius: 0 everywhere (one exception: the theme dot and avatar
circles). Borders: 1px hairlines. Shadows: none (depth is a border or a surface step). Page max width 1280px with a 24px
gutter (16px on phones); content columns snap to a 12-column grid with 24px gaps.

## Anatomy

- **Top bar** (48px, hairline below): the mark and wordmark ("Atliq AI" plus the product name in mono), primary navigation
  as mono links (active = 1px underline, 2px offset), then a theme dot (a filled circle that inverts the theme), a
  command-palette hint (`Ctrl K` in a kbd), and the account menu. Sticky.
- **Side label**: a small vertical mono caption (`ATLIQ AI · AGENTBUILDER`) hugging the left edge on wide screens.
- **Page header**: mono eyebrow with a section number (`01 — AGENTS`), the title in 44px italic serif (a second line in
  `--au-fg-3` is allowed), a one-line description, and the primary action aligned right on desktop, below on phones.
- **Panels**: 1px `--au-line-strong` border, `--au-surface` background, a mono caption row on top (`Fig. 3. Run timeline`)
  with optional right-aligned actions. Panels never nest more than one level.
- **List rows**: hairline-separated, title in ui font 14/600, description in `--au-fg-3` 13px, a `→` at the right edge that
  nudges on hover; the whole row is the link. Used for navigation lists, pickers and empty-state suggestions.
- **Stat grid**: label in mono caps 11px above the value in 28px serif (or mono for ids), one hairline between cells
  (`FOOTPRINT 3,500 sq ft` style).
- **Tables**: 13px, 40px rows, hairline row separators, header row in mono caps 11px, sticky header, sortable columns show
  `↑ ↓`, row hover `--au-surface-2`, selected row has a 2px inverse bar at the left, numeric columns right-aligned and
  tabular. Row actions appear on hover/focus and in a `⋯` menu.
- **Buttons** (mono 12px, 36px high, square): *primary* = inverse background with a trailing `→`; *secondary* = 1px
  `--au-line-strong` border, transparent; *ghost* = text with underline on hover; *danger* = secondary with a `!` glyph
  and an inverted confirm step (no red). Disabled = 40% opacity and `not-allowed`; loading = a hatch-pattern progress bar
  inside the button, label unchanged.
- **Inputs**: 36px, `--au-surface` background, 1px `--au-line-strong` border, label above in mono caps 11px, help text
  below in `--au-fg-3`; error = inverse block under the field starting with `!` plus the message, field gets a 2px
  border. Select, textarea, checkbox (square, a `✓` glyph), radio (circle with centre dot), switch (a square track with
  a sliding block), segmented control, search field with `/` shortcut and a clear button.
- **Status badges** (mono caps 11px in a 1px box): `● RUNNING` (filled dot, pulsing slowly), `○ QUEUED`, `◐ WAITING`
  (half dot), `✓ SUCCEEDED` (inverse background), `✕ FAILED` (inverse background with a diagonal-hatch pattern),
  `– CANCELLED` (dashed border). Same vocabulary for jobs, builds, approvals and documents.
- **Tabs**: mono text with a 2px bottom rule on the active one; counts in superscript.
- **Toasts**: bottom-left stack, hairline box, inverse for errors, an Undo link when reversible, auto-dismiss after 6 s
  (never for errors), `aria-live="polite"`.
- **Modal and drawer**: scrim, focus trap, Esc closes, the first field focused, the primary action bottom-right, the
  destructive action requires typing the name or a second click.
- **Code**: `--au-surface-2` background, mono 12.5px, a copy button, line numbers optional; JSON and YAML get monochrome
  syntax treatment by weight and italics only (keys bold, strings regular, numbers underlined, comments italic).
- **Halftone image**: a generated black/white dither field (value-noise through an ordered Bayer matrix, cells 6 to 10px)
  used in hero areas and empty states, in the current theme's two colours, drifting slowly (canvas, 12 fps cap, paused
  when off screen or reduced motion). It replaces illustrations and photos entirely.
- **Skeleton**: diagonal hatch lines at 8% opacity, no shimmer under reduced motion.
- **Mark**: a ring with a solid lower-right quarter (a stylized armature/orbit), drawn in `currentColor`, 20px in the bar.

## Naming and delivery

Classes are prefixed `au-` and are plain (BEM-ish: `au-btn`, `au-btn--primary`, `au-field__label`), so a server-rendered
product can use the CSS alone. The React package `@atliq/ui` wraps the same classes. `theme.js` (no dependencies) sets
`data-theme` from storage or the system, wires every `[data-au-theme-toggle]`, and exposes `window.AtliqTheme`.
`halftone.js` (no dependencies) draws the motif into any `canvas[data-au-halftone]`.
