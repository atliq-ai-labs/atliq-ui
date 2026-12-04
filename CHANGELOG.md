# Changelog

All notable changes to Atliq UI are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows [Semantic Versioning](https://semver.org/). Class names (`au-*`), custom properties (`--au-*`) and the exported names and props of `@atliq/ui` are the public API: additions are minor releases, renames and removals are major releases.

## [1.0.0] - 2026-12-01

First stable release. The CSS kit and the React package ship together and share one stylesheet.

### Added
- `npm run build` produces `dist/css/` (stylesheet, `theme.js`, `halftone.js`, vendored fonts, font licences), `dist/atliq-ui-css-1.0.0.tgz` (CSS-only distribution) and `dist/atliq-ui-1.0.0.tgz` (the `@atliq/ui` package).
- README generated from the stylesheet and the TypeScript types: every `au-*` class, every export, its props and an example are listed, and the build fails if one is missing.
- Repository hygiene test (no remote assets, no shadows, no radius other than circles, only fictional brand names).

### Changed
- Narrow screens: the top bar wraps its navigation into a second scrolling row below 860px and turns the palette hint into a search glyph on phones; stat grids become two columns; the hero art becomes a band above the copy; `au-table--stack` turns rows into label/value pairs.

### Fixed
- The selected-row bar no longer replaces the stacked label of the first cell.
- The checkbox glyph colour is only set in its checked state, so it never sits on the unchecked surface.

## [0.9.0] - 2026-11-24

### Added
- Living style guide (`styleguide/`): every component with live examples, copyable class names and generated markup, a tokens page with swatches and contrast ratios for both themes side by side, a motion page and a composed example screen.
- Contrast test that reads the tokens, composites translucent colours and asserts WCAG AA for every text and background pairing, including the hatched inverse blocks; it scans the stylesheet for pairings that were never verified.
- `--au-inverse-fg-2` (secondary text on inverse), `--au-inverse-hover`, `--au-hatch`, `--au-hatch-inverse`.

### Changed
- Theme tokens can be scoped: `[data-theme="dark"]` and `[data-theme="light"]` work on any element, not only on `<html>`.

## [0.8.0] - 2026-11-17

### Added
- `--au-control`: a control-border token that meets 3:1 on every surface in both themes; inputs, checkboxes, radios and switches use it instead of `--au-line-strong`.
- `FileDropzone`, `JsonViewer`, `FileTree` and `CodeBlock` with a copy button and monochrome JSON and YAML highlighting.

### Fixed
- Light theme: `--au-fg-3` on `--au-surface-2` and focus rings on selected rows reached AA.

## [0.7.0] - 2026-11-10

### Added
- Console parts: `NodeCard` with six node types told apart by glyph and border style (solid, double, dashed, dotted, thick with an inverse header, inverse fill), handle slots, selected, executing (pulsing outline, steady under reduced motion) and error states.
- `CodeEditor` (CodeMirror 6) with a monochrome theme in both modes, line numbers, lint markers, a controlled value and YAML and JSON validation helpers.
- `au-handle`, `au-node`, `au-tree`, `au-dropzone`, `au-editor` classes.

## [0.6.0] - 2026-11-03

### Added
- Stage strip (`au-stepper`): horizontal, eight stages, selectable, joined by hairlines, with done, active, waiting, failed and skipped markers.
- Vertical `au-timeline` for run events; hatch `au-progress` bar; `au-breadcrumb`, `au-pagination`, `au-loadmore`.
- Command palette (`au-cmdk`) with `Ctrl/Cmd+K`, `useHotkeys`, and the shortcut sheet.

## [0.5.0] - 2026-10-27

### Added
- First release of the React package `@atliq/ui`: buttons, form controls, badges, tabs, tables with sorting helpers, panels, page header, dialogs, drawers, toasts with `useToast`, menus, tooltips, banners, skeletons and the app shell with a router-friendly render prop.
- Focus trap, Escape handling and focus restoration shared by `Dialog`, `Drawer` and `CommandPalette`.

## [0.4.0] - 2026-10-20

### Added
- Halftone: `halftone.js` and the `Halftone` component draw a Bayer-dithered value-noise field (`field`, `orb`, `rings`) in the theme colours, capped at 12 fps, paused off screen and under reduced motion.
- `au-hero`, `au-empty` with halftone art, hatch `au-skeleton`.

## [0.3.0] - 2026-10-13

### Added
- Overlays: tooltip, dropdown menu (also as a native `details`), modal (also as a native `dialog`), drawer, toast stack with undo and a hatch countdown.
- Banner and inline alert: an inverse block with `!`, plus bordered note and success variants.

## [0.2.0] - 2026-10-06

### Added
- Page header, numbered section header, panel with figure caption, stat grid, list rows with the nudging arrow, key-value list.
- Tables: sticky mono header, sortable columns, selected row bar, dense and stacked variants.
- Status badges (`running`, `queued`, `waiting`, `succeeded`, `failed`, `cancelled`) as text plus a drawn glyph, never colour alone.

### Changed
- Glyphs are drawn with `clip-path` polygons instead of text characters, so they never fall back to another font and work under a strict Content Security Policy.

## [0.1.0] - 2026-09-29

### Added
- Design tokens for dark (default), light and system themes; `theme.js` with `window.AtliqTheme`.
- Vendored Instrument Serif, Space Mono and Inter (SIL OFL 1.1) with `font-display: swap`.
- Base styles, typography scale, buttons (primary, secondary, ghost, danger), inputs, select, textarea, checkbox, radio, switch, segmented control and search field.
- Top bar with the mark, wordmark, navigation and the theme dot; the vertical side label.
