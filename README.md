# Atliq UI

The shared design system of Atliq AI products: strictly black and white, editorial and quiet. Italic serif titles, mono labels, hairline rules, square corners, numbered sections, figure captions, boxed panels, arrow affordances and one image motif (a dithered halftone). There is no accent colour: status is carried by glyphs, inversion and patterns, so structure does the work.

It ships three things:

| Part | What it is | Use it for |
|---|---|---|
| **`atliq-ui-css-1.0.0.tgz`** | One stylesheet (`atliq-ui.css`), `theme.js`, `halftone.js` and vendored woff2 fonts. No build step for the consumer. | Server-rendered products (Jinja2, HTMX, any template engine) |
| **`atliq-ui-1.0.0.tgz`** (`@atliq/ui`) | React 18 + TypeScript components that render exactly the same classes. | React apps |
| **`styleguide/`** | A static living style guide: every component with live examples, copyable class names and markup, tokens with contrast ratios, motion, and a full example screen. | Designers, reviewers, anyone choosing a component |

[`DESIGN.md`](DESIGN.md) is the design brief and the source of truth for the tokens and the anatomy of every component.

## Contents

- [Install](#install)
- [Quick start](#quick-start)
- [Theming](#theming)
- [Tokens](#tokens)
- [Class reference](#class-reference)
- [Markup recipes for server-rendered pages](#markup-recipes-for-server-rendered-pages)
- [Halftone](#halftone)
- [React components](#react-components)
- [Accessibility](#accessibility)
- [Contrast](#contrast)
- [Development](#development)
- [Browser support](#browser-support)
- [Licence](#licence)

## Install

Build everything with `npm install && npm run build`. Outputs:

| File | Contents |
|---|---|
| `dist/css/atliq-ui.css` | The whole stylesheet (tokens, base, every `au-*` component), about 120 KB unminified |
| `dist/css/theme.js` | Theme switcher, no dependencies |
| `dist/css/halftone.js` | Halftone drawing, no dependencies |
| `dist/css/fonts/*.woff2` | Instrument Serif (regular, italic), Space Mono (400, 400 italic, 700), Inter (variable) |
| `dist/css/LICENSE-FONTS.txt` | SIL Open Font License 1.1 for the three families |
| `dist/atliq-ui-css-1.0.0.tgz` | The CSS-only distribution: `atliq-ui.css`, `theme.js`, `halftone.js`, `fonts/`, `LICENSE-FONTS.txt` |
| `dist/atliq-ui-1.0.0.tgz` | The npm package (`npm pack` of `@atliq/ui`: `dist/index.js`, `index.d.ts`, `styles.css`, `fonts/`) |
| `src/react/dist/` | The same package unpacked |
| `styleguide/index.html`, `styleguide/example.html` | The style guide (open through a static server: `npm run styleguide`) |

### CSS only

```bash
mkdir -p app/static/atliq-ui
tar -xzf atliq-ui-css-1.0.0.tgz -C app/static/atliq-ui
```

The archive has its files at the top level, so they land directly in the target folder. Keep `fonts/` next to the stylesheet: the CSS refers to `url(fonts/...)` relatively and never to a CDN.

```html
<!doctype html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark light">
  <!-- First, synchronously: sets data-theme before first paint (no flash). -->
  <script src="/static/atliq-ui/theme.js"></script>
  <link rel="stylesheet" href="/static/atliq-ui/atliq-ui.css">
</head>
<body class="au-body">
  ...
  <!-- Only needed when the page uses <canvas data-au-halftone>. -->
  <script src="/static/atliq-ui/halftone.js" defer></script>
</body>
</html>
```

Both scripts are plain files with no inline code, so a strict Content Security Policy such as `default-src 'self'` works: the stylesheet uses no data URIs and no remote assets.

### React

```bash
npm install ./atliq-ui-1.0.0.tgz        # or: npm install file:../atliq-ui/dist/atliq-ui-1.0.0.tgz
```

Peer dependencies are `react` and `react-dom` ^18.2. CodeMirror 6 (used by `CodeEditor`) is a regular dependency, and bundlers drop it when you do not import `CodeEditor`.

```tsx
import "@atliq/ui/styles.css";          // once, in your entry file
import { AppShell, Page, PageHeader, Button, ToastProvider } from "@atliq/ui";
```

The package is ESM only, ships its types, and declares `"sideEffects": ["**/*.css"]` so unused components are tree-shaken. `@atliq/ui/styles.css` is byte for byte the same stylesheet as the CSS-only archive, and the fonts sit in `@atliq/ui/fonts/`; Vite, webpack and other bundlers resolve the relative `url(fonts/...)` references on their own.

To avoid a flash of the wrong theme in a single-page app, put this in `index.html` before the bundle:

```html
<script>try{var t=localStorage.getItem("atliq-theme");document.documentElement.setAttribute("data-theme",t==="light"||t==="dark"?t:(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"))}catch(e){}</script>
```

## Quick start

A complete server-rendered page, with nothing but classes:

```html
<body class="au-body">
  <div class="au-shell">
    <header class="au-topbar">
      <div class="au-topbar__inner">
        <a class="au-topbar__brand" href="/">
          <span class="au-mark" aria-hidden="true"></span>
          <span class="au-topbar__wordmark">Atliq AI</span>
          <span class="au-topbar__product">Enterprise RAG</span>
        </a>
        <nav class="au-topbar__nav" aria-label="Primary">
          <a class="au-topbar__link" href="/collections" aria-current="page"><span>Collections</span></a>
          <a class="au-topbar__link" href="/explorer"><span>Explorer</span></a>
        </nav>
        <div class="au-topbar__actions">
          <button type="button" class="au-theme-dot" data-au-theme-toggle aria-label="Switch theme"></button>
        </div>
      </div>
    </header>
    <div class="au-sidelabel" aria-hidden="true">Atliq AI &middot; Enterprise RAG</div>

    <main class="au-main" id="main">
      <div class="au-container au-page">
        <div class="au-page-header">
          <div class="au-page-header__main">
            <span class="au-page-header__eyebrow">01 &mdash; Collections</span>
            <h1 class="au-page-header__title">Collections</h1>
            <p class="au-page-header__desc">Groups of documents an assistant can search.</p>
          </div>
          <div class="au-page-header__actions"><a class="au-btn au-btn--primary" href="/collections/new">New collection</a></div>
        </div>
        <section class="au-panel">
          <div class="au-panel__caption"><span class="au-panel__fig">Fig. 1.</span><span class="au-panel__title">Collections</span></div>
          ...
        </section>
      </div>
    </main>
  </div>
</body>
```

Open `styleguide/example.html` for a full product screen composed this way, and `styleguide/index.html` for every component.

## Theming

Dark is the default (`:root` and `[data-theme="dark"]`), light is `[data-theme="light"]`, and with no attribute the system setting decides (`prefers-color-scheme`). Any element with `data-theme` becomes a theme island, which is how the style guide shows both palettes side by side.

`theme.js` (no dependencies) sets `data-theme` on `<html>` from `localStorage["atliq-theme"]` or the system, follows the system until the person chooses, syncs other tabs, wires every `[data-au-theme-toggle]` (by event delegation, so server-swapped markup keeps working, and it keeps `aria-pressed` and the label up to date) and exposes:

```js
window.AtliqTheme.get();            // "light" | "dark" | "system" (the stored choice)
window.AtliqTheme.resolved();       // "light" | "dark" (what is showing)
window.AtliqTheme.set("light");     // "light" | "dark" | "system" (forgets the stored choice)
window.AtliqTheme.toggle();
const off = window.AtliqTheme.onChange((theme) => { /* ... */ });
```

In React use `<ThemeToggle />` and `useTheme()`; they read and write the same attribute and storage key, so React and `theme.js` can coexist.

## Tokens

Every value is a CSS custom property prefixed `--au-`. The colour tokens are final (see [DESIGN.md](DESIGN.md)); `control`, `inverse-fg-2`, `inverse-hover`, `hatch` and `hatch-inverse` are additions that keep control borders at 3:1 and give inverse blocks a secondary text colour.

| Token | Dark | Light | Use |
|---|---|---|---|
| `--au-bg` | `#111110` | `#f6f6f2` | Page |
| `--au-surface` | `#1a1a19` | `#ffffff` | Panels, inputs |
| `--au-surface-2` | `#252524` | `#ededeb` | Hover, selected rows, code |
| `--au-line` | `rgb(246 246 242 / 0.14)` | `rgb(17 17 16 / 0.17)` | Hairlines |
| `--au-line-strong` | `rgb(246 246 242 / 0.32)` | `rgb(17 17 16 / 0.35)` | Panel borders, dividers that matter |
| `--au-control` | `rgb(246 246 242 / 0.52)` | `rgb(17 17 16 / 0.55)` | Input and control borders (3:1 or better) |
| `--au-fg` | `#f6f6f2` | `#111110` | Text |
| `--au-fg-2` | `#c4c4bd` | `#3a3a38` | Secondary text |
| `--au-fg-3` | `#8e8e87` | `#6b6862` | Labels, captions |
| `--au-inverse-bg` | `#f6f6f2` | `#111110` | Primary buttons, selected tabs, tooltips, error blocks |
| `--au-inverse-fg` | `#111110` | `#f6f6f2` | Text on inverse |
| `--au-inverse-fg-2` | `#3a3a38` | `#c4c4bd` | Secondary text on inverse |
| `--au-inverse-hover` | `#dcdcd5` | `#2c2c2a` | Primary button hover |
| `--au-focus` | `#f6f6f2` | `#111110` | Focus outline colour |
| `--au-scrim` | `rgb(0 0 0 / 0.6)` | `rgb(17 17 16 / 0.35)` | Modal backdrop |
| `--au-hatch` | `rgb(246 246 242 / 0.08)` | `rgb(17 17 16 / 0.08)` | Skeleton and pending hatch lines (8%) |
| `--au-hatch-inverse` | `rgb(17 17 16 / 0.26)` | `rgb(246 246 242 / 0.26)` | Hatch lines on inverse blocks |

| Token | Value |
|---|---|
| `--au-font-display` | `"Instrument Serif", Georgia, "Times New Roman", serif` (titles, usually italic) |
| `--au-font-ui` | `"Inter", system-ui, -apple-system, "Segoe UI", sans-serif` (body, tables, forms) |
| `--au-font-mono` | `"Space Mono", ui-monospace, SFMono-Regular, Consolas, monospace` (labels, buttons, nav, ids, code) |
| `--au-fs-label`, `-mono`, `-dense`, `-body`, `-16`, `-20`, `-28`, `-44`, `-hero` | 11, 12, 13, 14, 16, 20, 28, 44 and 52 to 96 px (fluid) |
| `--au-space-1` to `--au-space-9` | 4, 8, 12, 16, 24, 32, 48, 72, 112 px |
| `--au-max`, `--au-gutter`, `--au-gap` | 1280px, 24px (16px on phones), 24px (16px on phones) |
| `--au-topbar-h`, `--au-control-h`, `--au-control-h-sm`, `--au-row-h` | 48px, 36px, 32px, 40px |
| `--au-dur-fast`, `--au-dur`, `--au-dur-slow`, `--au-ease` | 120ms, 140ms, 160ms, `cubic-bezier(.2,.7,.2,1)` (ease-out) |

Radius is 0 everywhere (the mark, the theme dot and avatars are the only circles), borders are 1px hairlines, and there are no shadows: depth is a border or a surface step.

## Class reference

Classes are prefixed `au-` and follow a plain BEM style (`au-btn`, `au-btn--primary`, `au-field__label`), so a server-rendered product can use the CSS alone. The tables below are generated from the stylesheet: every class that exists is listed. Elements are the `__part`s, modifiers the `--variants`. Class names are stable: additions are fine, renames are not.

### Base and helpers

| Class | Elements | Modifiers | Use |
|---|---|---|---|
| `au-body` |  |  | Put on `<body>`: page background, text colour, Inter 14px, smooth fonts, 2px focus ring, reduced-motion switch. `au-root` does the same for an embedded subtree. |
| `au-root` |  |  | Scoped alternative to `au-body` for embedding the kit inside another page. |
| `au-skip` |  |  | Skip link, visible on focus. |
| `au-sr-only` |  |  | Visually hidden, still read by screen readers. |

### Typography

| Class | Elements | Modifiers | Use |
|---|---|---|---|
| `au-hero-title` |  |  | 72 to 96px italic serif (alias `au-display`). |
| `au-display` |  |  | Same as `au-hero-title`. |
| `au-h1` |  |  | Page title, 44px italic serif. |
| `au-h2` |  |  | Section title, 28px italic serif. |
| `au-h3` |  |  | 20px Inter 600. |
| `au-h4` |  |  | 16px Inter 600. |
| `au-h5` |  |  | 14px Inter 600. |
| `au-fade` |  |  | Quieter colour (`--au-fg-3`), for the second line of a title. |
| `au-title-2` |  |  | Second line of a display title, block and quieter. |
| `au-eyebrow` |  |  | Mono caps 11px label (`01 — AGENTS`). |
| `au-label` |  |  | Same look as `au-eyebrow`, for labels. |
| `au-caption` |  |  | Mono 12px caption. |
| `au-figcaption` |  |  | Mono 11px caption under a figure. |
| `au-lead` |  |  | 16px lead paragraph, 62ch. |
| `au-text` |  |  | Body 14px. |
| `au-text-sm` |  |  | Dense 13px. |
| `au-muted` |  |  | `--au-fg-3` text. |
| `au-secondary` |  |  | `--au-fg-2` text. |
| `au-mono` |  |  | Space Mono. |
| `au-serif` |  |  | Instrument Serif italic. |
| `au-num` |  |  | Tabular numerals (right-aligned inside tables). |
| `au-tnum` |  |  | Tabular numerals only. |
| `au-upper` |  |  | Uppercase with label tracking. |
| `au-nowrap` |  |  | No wrapping. |
| `au-truncate` |  |  | One line with an ellipsis. |
| `au-wrap` |  |  | Break long words, URLs and ids safely. |
| `au-balance` |  |  | `text-wrap: balance`. |
| `au-link` |  | `--arrow` `--external` | Underlined link; `--arrow` adds a nudging arrow, `--external` an out-arrow. |
| `au-inline-code` |  |  | Inline code. |
| `au-prose` |  |  | Styles raw HTML (rendered answers, descriptions): headings, lists, quotes, code. |
| `au-cite` |  |  | Citation marker `[1]` for answers; becomes inverse on hover or when active. |
| `au-hit` |  |  | Search hit highlight (`<mark class="au-hit">`). |

### Glyphs

| Class | Elements | Modifiers | Use |
|---|---|---|---|
| `au-ic` |  | `--arrow` `--arrow-down` `--arrow-left` `--arrow-up` `--arrow-up-right` `--check` `--chevron-down` `--chevron-left` `--chevron-right` `--chevron-up` `--copy` `--cross` `--dots` `--exclam` `--file` `--folder` `--grip` `--info` `--lg` `--minus` `--node-agent` `--node-approval` `--node-branch` `--node-end` `--node-llm` `--node-tool` `--play` `--plus` `--search` `--slash` `--sm` `--stop` `--xl` | A glyph drawn with `clip-path` in `currentColor` (no icon font, no data URI): `<span class="au-ic au-ic--arrow" aria-hidden="true"></span>`. Sizes `--sm`, `--lg`, `--xl`. |

### Layout

| Class | Elements | Modifiers | Use |
|---|---|---|---|
| `au-mark` |  | `--lg` | The ring-with-quarter logo mark, 20px (`--lg` 40px). |
| `au-shell` |  |  | App frame: full-height column. |
| `au-main` |  |  | Main region (flex 1). |
| `au-container` |  | `--narrow` | Max width 1280px with the 24px gutter (16px on phones); `--narrow` 880px. |
| `au-page` |  |  | Page padding wrapper. |
| `au-topbar` | `__actions` `__brand` `__cmd` `__inner` `__link` `__nav` `__product` `__spacer` `__wordmark` |  | Sticky 48px top bar. Children: brand (mark, wordmark, product), nav links (`aria-current="page"` or `is-active` underlines), actions (command hint, theme dot, account). On narrow screens the nav drops to a second scrolling row. |
| `au-theme-dot` |  |  | The filled circle that inverts the theme; pair with `data-au-theme-toggle`. |
| `au-sidelabel` |  |  | Vertical mono caption on the left edge (wide screens only). |
| `au-page-header` | `__actions` `__desc` `__eyebrow` `__main` `__title` `__title-2` | `--ruled` | Eyebrow with section number, 44px serif title (second line allowed), one-line description, primary action right. |
| `au-grid` |  |  | 12 columns, 24px gaps; children span 12 until 900px. |
| `au-col-N` |  |  | `au-col-1` to `au-col-12`: spans N columns from 900px up. |
| `au-split` |  |  | Main column plus a 360px aside; stacks below 900px. |
| `au-stack` |  | `--lg` `--sm` `--xl` | Vertical flow with a gap (`--sm`, `--lg`, `--xl`). |
| `au-cluster` |  | `--between` `--end` `--lg` | Wrapping horizontal flow (`--lg`, `--between`, `--end`). |
| `au-grow` |  |  | `flex: 1 1 auto`. |
| `au-hide-sm` |  |  | Hidden at 640px and below. |
| `au-show-sm` |  |  | Shown only at 640px and below. |
| `au-rule` |  | `--strong` | Hairline rule (`--strong`). |
| `au-section` | `__aside` `__desc` `__head` `__num` `__title` |  | Numbered section header: rule, mono number, 28px serif title, aside. |
| `au-panel` | `__actions` `__body` `__body--lg` `__caption` `__fig` `__footer` `__title` | `--dashed` `--flush` `--inverse` `--plain` | Boxed panel with a mono caption row (`Fig. 3. Run timeline`); variants `--flush` (no body padding), `--inverse`, `--dashed`, `--plain`. |
| `au-stat-grid` |  | `--2` `--boxed` `--sm` | Row of stat cells split by hairlines (`--boxed`, `--2` wide cells, `--sm` narrow cells); two columns on phones. |
| `au-stat` | `__label` `__note` `__unit` `__value` `__value--mono` |  | One cell: mono caps label, 28px serif value (`__value--mono` for ids), unit, note. No deltas. |
| `au-metric` |  |  | Standalone big number built from `au-stat__*` parts. |
| `au-list` |  | `--panel` | Hairline list (`--panel` removes the top border inside panels). |
| `au-list-row` | `__arrow` `__desc` `__lead` `__main` `__meta` `__title` |  | Row: title 14/600, description 13px, meta, and a `→` that nudges 3px on hover. The whole row is the link. |
| `au-kv` | `__key` `__row` `__value` | `--mono` `--stacked` | Definition list `<dl>`: mono caps keys, 13px values; `--stacked`, `--mono`. |
| `au-figure` |  |  | Figure wrapper. |
| `au-toolbar` | `__end` `__grow` |  | Wrapping filter bar above tables. |
| `au-footer` | `__inner` |  | Page footer. |
| `au-halftone` |  |  | Class for a halftone `<canvas data-au-halftone>`. |
| `au-halftone-box` |  |  | Positioned box that holds a halftone canvas. |
| `au-hero` | `__actions` `__art` `__body` `__eyebrow` `__fig` `__lede` `__title` `__title-2` |  | Boxed hero with the halftone on the right (above the copy on phones). |

### Buttons

| Class | Elements | Modifiers | Use |
|---|---|---|---|
| `au-btn` | `__arrow` | `--arrow` `--block` `--danger` `--ghost` `--icon` `--left` `--lg` `--no-arrow` `--primary` `--secondary` `--sm` | Mono 12px, 36px, square. Variants `--primary` (inverse, trailing arrow), `--secondary`, `--ghost`, `--danger` (`!` glyph; add `is-confirming` for the inverted confirm step). Sizes `--sm` (32px), `--lg`. `--icon` square, `--block` full width, `--arrow` adds an arrow, `--no-arrow` removes it. Loading: `is-loading` or `aria-busy="true"` draws the hatch bar. |
| `au-btn-group` |  |  | Joined buttons. |
| `au-action` |  |  | Inline text action (underlined), for banners and toasts. |

### Forms

| Class | Elements | Modifiers | Use |
|---|---|---|---|
| `au-field` | `__error` `__help` `__label` `__req` | `--inline` | Label above (mono caps), control, help below; `__error` is the inverse block starting with `!`. |
| `au-fieldset` |  |  | Fieldset with a mono legend. |
| `au-form` | `__actions` `__row` |  | Vertical form layout with `__row` (auto columns) and `__actions`. |
| `au-input` |  | `--mono` `--sm` | 36px text input; `aria-invalid="true"` gives the 2px border. `--mono`, `--sm`. |
| `au-select` |  | `--sm` | Native select with a drawn chevron. |
| `au-textarea` |  | `--code` | Multi-line input; `--code` for mono, no wrap. |
| `au-input-group` | `__addon` |  | Input with a prefix or suffix addon. |
| `au-check` | `__desc` `__input` `__label` | `--block` | Checkbox: `<label class="au-check"><input class="au-check__input" type="checkbox"><span class="au-check__label">`. Square, drawn check. |
| `au-radio` | `__input` `__label` | `--block` | Radio: circle with centre dot (`au-radio__input`). |
| `au-switch` | `__input` `__label` `__state` |  | Switch: square track, sliding block (`au-switch__input` with `role="switch"`). |
| `au-segmented` | `__item` | `--block` `--sm` | Segmented control; items are buttons (`aria-checked`) or labels wrapping radios. |
| `au-search` | `__clear` `__hint` `__input` | `--sm` | Search field with a `/` hint (`__hint`) and a clear button (`__clear`, shown when not empty). |

### Status, tags and identity

| Class | Elements | Modifiers | Use |
|---|---|---|---|
| `au-badge` |  | `--cancelled` `--error` `--failed` `--neutral` `--ok` `--pending` `--plain` `--queued` `--running` `--skipped` `--sm` `--solid` `--succeeded` `--waiting` | Status badge: `--running` (pulsing dot), `--queued` (ring), `--waiting` (half dot), `--succeeded` (inverse, check), `--failed` (inverse, hatch, cross), `--cancelled` (dashed). Also `--neutral`, `--solid`, `--sm`; aliases `--pending`, `--ok`, `--error`, `--skipped`. |
| `au-tag` | `__remove` | `--solid` | Tag (`__remove` button, `--solid`). |
| `au-chip` |  |  | Toggle filter chip (`aria-pressed="true"` inverts). |
| `au-taglist` |  |  | Wrapping row of tags. |
| `au-kbd` |  |  | Keyboard key. |
| `au-kbd-seq` |  |  | A combination of keys. |
| `au-avatar` |  | `--inverse` `--lg` `--sm` | Circle with mono initials (`--sm`, `--lg`, `--inverse`). |
| `au-avatar-group` |  |  | Overlapping avatars. |

### Navigation

| Class | Elements | Modifiers | Use |
|---|---|---|---|
| `au-tabs` |  | `--boxed` | Tab list (`role="tablist"`); `--boxed`. |
| `au-tab` | `__count` |  | Mono tab; `aria-selected="true"` draws the 2px rule; `__count` is the superscript count. |
| `au-tabpanel` |  |  | Tab panel. |
| `au-breadcrumb` |  |  | `<nav class="au-breadcrumb"><ol>` with slash separators; the current item has `aria-current="page"`. |
| `au-pagination` | `__btn` `__gap` `__info` `__list` |  | Pager: `__info`, `__list`, `__btn` (`aria-current="page"` inverts), `__gap`. |
| `au-loadmore` |  |  | Centred load-more row between two hairlines. |
| `au-stepper` |  | `--static` | Horizontal stage strip (`ol`), joined by hairlines; `--static`. |
| `au-step` | `__btn` `__label` `__marker` `__meta` `__num` |  | One stage (`li`): states `is-done`, `is-active`, `is-waiting`, `is-failed`, `is-skipped`, `is-pending`; the button inside carries `aria-pressed` for the selected stage. |

### Tables

| Class | Elements | Modifiers | Use |
|---|---|---|---|
| `au-table-wrap` |  | `--flat` `--scroll` | Scroll wrapper (`--scroll` sets `--au-table-max-h` for a sticky header, `--flat` drops the border). |
| `au-table` | `__actions` `__cell-sub` `__cell-title` `__sort` `__wrap` | `--dense` `--roomy` `--stack` | 13px, 40px rows, hairlines, mono caps sticky header. `--dense`, `--roomy`, `--stack` (label/value rows on phones with `data-label`). Sortable: `th[aria-sort]` with `.au-table__sort`. Selected: `tr[aria-selected="true"]` (2px inverse bar). `.au-num` right-aligns. |
| `au-table-empty` |  |  | Empty table message. |

### Overlays

| Class | Elements | Modifiers | Use |
|---|---|---|---|
| `au-tooltip` |  |  | Inverse mono bubble (positioned by script). CSS-only: `data-au-tip="Text"` (optionally `data-au-tip-pos="bottom"`). |
| `au-dropdown` |  |  | Relative wrapper for a menu; works with `<details class="au-dropdown">` and no script. |
| `au-menu` | `__heading` `__item` `__item--danger` `__label` `__sep` `__shortcut` | `--end` `--floating` `--toggle` `--up` | Menu box with `__item` (`role="menuitem"`, `__item--danger`), `__label`, `__shortcut`, `__heading`, `__sep`; `--end`, `--up`. |
| `au-modal` | `__body` `__close` `__dialog` `__dialog--lg` `__dialog--sm` `__eyebrow` `__footer` `__header` `__title` `__titles` |  | Scrim plus `__dialog` (`--sm`, `--lg`), `__header`, `__title`, `__body`, `__footer`; also styles `<dialog class="au-modal">`. |
| `au-drawer` | `__body` `__close` `__footer` `__header` `__panel` `__panel--lg` `__title` `__titles` | `--start` | Scrim plus `__panel` sliding from the end edge (`--start` for the start edge). |
| `au-toasts` |  |  | Fixed bottom-left stack; give it `aria-live="polite"`. |
| `au-toast` | `__action` `__actions` `__body` `__close` `__msg` `__timer` `__title` | `--error` | Toast; `--error` is inverse (use `role="alert"`); `__action` (Undo), `__close`, `__timer`. |
| `au-cmdk` | `__arrow` `__bar` `__empty` `__footer` `__group` `__input` `__item` `__item-end` `__item-hint` `__item-main` `__item-title` `__list` `__panel` `__prompt` |  | Command palette: scrim, `__panel`, `__input`, `__list`, `__group`, `__item` (`aria-selected="true"` inverts), `__footer`. |
| `au-shortcuts` | `__row` |  | Two-column shortcut sheet rows. |

### Feedback

| Class | Elements | Modifiers | Use |
|---|---|---|---|
| `au-banner` | `__actions` `__body` `__close` `__text` `__title` | `--hatch` `--note` `--success` | Inverse block with `!` (default); `--hatch`, `--note` (bordered, `i`), `--success` (bordered, check). |
| `au-empty` | `__actions` `__art` `__body` `__desc` `__eyebrow` `__suggestions` `__title` | `--center` `--compact` | Empty state with halftone art (`__art`), title, description, actions and suggestions; `--compact`, `--center`. |
| `au-skeleton` |  | `--block` `--row` `--text` `--title` `--w-25` `--w-50` `--w-75` | Hatch placeholder (`--text`, `--title`, `--block`, `--row`, `--w-25\|50\|75`). |
| `au-skeleton-stack` |  |  | Column of skeletons. |
| `au-progress` | `__bar` `__head` `__track` | `--active` `--done` `--indeterminate` `--sm` `--solid` | Hatch-filled bar: set `--au-progress: 62%`; `--active`, `--solid`, `--indeterminate`, `--sm`. |
| `au-timeline` | `__body` `__detail` `__head` `__item` `__item--cancelled` `__item--failed` `__item--queued` `__item--running` `__item--succeeded` `__item--waiting` `__marker` `__meta` `__time` `__title` | `--compact` | Vertical run events (`ol`); items `__item--succeeded\|running\|waiting\|failed\|cancelled\|queued`. |

### Code

| Class | Elements | Modifiers | Use |
|---|---|---|---|
| `au-code` | `__bar` `__copy` `__lang` `__line` `__name` `__pre` | `--float` `--lines` `--wrap` | Code block: `__bar` (`__lang` or `__name`, `__copy`), `__pre`; `--lines` numbers each `__line`, `--wrap`, `--float`. |
| `au-tok-*` |  |  | Monochrome syntax by weight and style only: `au-tok-key` bold, `-str` regular, `-num` underlined, `-bool`/`-null` italic, `-kw`, `-fn`, `-com` italic grey, `-punct`, `-tag`, `-err`, `-add`. |
| `au-json` | `__key` `__row` `__spacer` `__summary` `__toggle` `__value` |  | Collapsible JSON viewer (`__row`, `__toggle` with `aria-expanded`, `__key`, `__value`, `__summary`). |

### Console parts

| Class | Elements | Modifiers | Use |
|---|---|---|---|
| `au-node` | `__body` `__foot` `__glyph` `__handles` `__head` `__status` `__sub` `__title` `__type` | `--agent` `--approval` `--branch` `--end` `--llm` `--tool` | Workflow node card: `--llm` (solid), `--agent` (double), `--tool` (dashed), `--branch` (dotted), `--approval` (thick, inverse header), `--end` (inverse). `is-selected`, `is-executing` (pulse), `is-error`. |
| `au-handle` |  | `--bottom` `--in` `--out` `--top` | Square connection handle (`--in`, `--out`, `--top`, `--bottom`); also works as an xyflow Handle class. |
| `au-tree` | `__group` `__icon` `__icon--folder` `__label` `__meta` `__row` `__twisty` `__twisty--none` |  | File tree (`role="tree"`): `__row`, `__twisty`, `__icon`, `__label`, `__meta`; indent with `--au-level`. |
| `au-dropzone` | `__hint` `__list` `__title` |  | Dashed drop target (`is-over`, `is-error`) with `__title`, `__hint`, `__list`. |
| `au-file` | `__error` `__name` `__progress` `__size` |  | File row in a dropzone list with `__name`, `__size`, `__progress`, `__error`. |
| `au-editor` | `__bar` `__status` |  | Frame for the code editor (`__bar`, `__status`). |

### Utilities

| Class | Elements | Modifiers | Use |
|---|---|---|---|
| `au-m-0, au-mt-1..7, au-mb-2..6, au-p-4/5` |  |  | Margin and padding on the 4px scale. |
| `au-border, au-border-t, au-border-b, au-surface, au-surface-2, au-inverse, au-hatch, au-hatch-inverse` |  |  | Borders, surfaces, inversion and hatch backgrounds. |
| `au-w-full, au-text-end, au-text-center, au-block, au-flex, au-hidden, au-gap-2/4/5, au-items-center, au-justify-between, au-fs-sm, au-fs-xs, au-fw-600, au-pointer` |  |  | Small layout and text helpers. |

### State hooks

States are classes or ARIA attributes, never colour alone:

| Hook | Used for |
|---|---|
| `is-active`, `[aria-current]` | Active nav link, tab, pressed segmented item. |
| `is-selected`, `[aria-selected="true"]` | Selected row, node, tree item, list row, stage. |
| `is-loading`, `[aria-busy="true"]` | Button with the hatch progress bar. |
| `is-confirming` | Danger button at its inverted confirm step. |
| `is-executing`, `is-error` | Workflow node states. |
| `is-done`, `is-active`, `is-waiting`, `is-failed`, `is-skipped`, `is-pending` | Stage strip steps. |
| `is-over`, `is-error` | Dropzone states. |
| `is-copied` | Code copy button after copying. |
| `[aria-invalid="true"]` | Input, select, textarea: 2px border. |
| `[aria-sort]` | Sortable table header. |
| `[disabled]`, `[aria-disabled="true"]` | 40% opacity and `not-allowed`. |

## Markup recipes for server-rendered pages

**Status badge** (text plus a glyph; the glyph is drawn by the class):

```html
<span class="au-badge au-badge--running">Running</span>
<span class="au-badge au-badge--succeeded">Succeeded</span>
<span class="au-badge au-badge--failed">Failed</span>
```

**Field with an error** (the error block starts with `!` automatically):

```html
<div class="au-field">
  <label class="au-field__label" for="name">Name<span class="au-field__req">Required</span></label>
  <input id="name" class="au-input" aria-invalid="true" aria-describedby="name-err">
  <div class="au-field__error" id="name-err" role="alert">Enter a name.</div>
</div>
```

**Sortable table** (set `aria-sort` on the header; the button draws the arrow):

```html
<div class="au-table-wrap au-table-wrap--scroll" style="--au-table-max-h: 420px">
  <table class="au-table">
    <thead><tr>
      <th scope="col" aria-sort="descending"><a class="au-table__sort" href="?sort=run&dir=asc">Run</a></th>
      <th scope="col">Status</th>
      <th scope="col" class="au-num">Duration</th>
    </tr></thead>
    <tbody>
      <tr aria-selected="true"><td class="au-mono">run_4821</td><td><span class="au-badge au-badge--waiting">Waiting</span></td><td class="au-num">9.4 s</td></tr>
    </tbody>
  </table>
</div>
```

**Menu without script** (native `details`):

```html
<details class="au-dropdown">
  <summary class="au-btn au-btn--secondary">Actions</summary>
  <div class="au-menu"><a class="au-menu__item" href="/export">Export</a></div>
</details>
```

**Tooltip without script:** `<button class="au-btn au-btn--secondary" data-au-tip="Copy link">...</button>`.

**Modal without script:** use a native dialog, `<dialog class="au-modal"><div class="au-modal__dialog">...</div></dialog>`, and call `dialog.showModal()`.

**Progress:** `<div class="au-progress" role="progressbar" aria-valuenow="62" aria-valuemin="0" aria-valuemax="100" aria-label="Indexing" style="--au-progress: 62%"><div class="au-progress__track"><div class="au-progress__bar"></div></div></div>`.

**With HTMX:** nothing needs re-initialising after a swap. Theme toggles use event delegation and `halftone.js` starts any canvas that is added later. Put `aria-live="polite"` on the region you swap results into, show `au-skeleton` blocks while loading (`hx-indicator`), and use `is-loading` or `aria-busy="true"` on the submitting button.

**Rendered answers and citations:** wrap the HTML in `class="au-prose"` and mark citations as `<a class="au-cite" href="#source-1" aria-label="Source 1">1</a>`; mark search hits with `<mark class="au-hit">`.

**Pipeline stage strip:** an `ol.au-stepper` with one `li.au-step` per stage (state class on the `li`), a `button.au-step__btn` inside, and `.au-step__marker`, `.au-step__num`, `.au-step__label`, `.au-step__meta` in the button. The selected stage carries `aria-pressed="true"`. Eight stages fit at 1280px and scroll sideways below that.

## Halftone

`halftone.js` draws a black and white dither field (value noise through an ordered 8x8 Bayer matrix, cells 6 to 10px) into every `canvas[data-au-halftone]`, in the current theme's foreground colour, drifting slowly. It redraws when the theme changes, is capped at 12 fps, pauses off screen and in hidden tabs, and draws a single still frame under `prefers-reduced-motion`.

```html
<div class="au-halftone-box" style="height: 220px">
  <canvas class="au-halftone" data-au-halftone data-variant="orb" data-cell="8" data-seed="4" data-speed="0.8"></canvas>
</div>
```

| Attribute | Values | Default |
|---|---|---|
| `data-variant` | `field` (terrain of dots), `orb` (dithered sphere with an orbit ring), `rings` (concentric bands) | `field` |
| `data-cell` | cell size in CSS px (4 to 16; design range 6 to 10) | `8` |
| `data-seed` | integer, changes the pattern | `7` |
| `data-speed` | drift multiplier, `0` keeps it still | `1` |
| `data-density` | 0 (sparse) to 1 (dense) | `0.5` |
| `data-contrast` | contrast of the noise | `1.4` |
| `data-fps` | frame cap | `12` |

The canvas is decorative (`aria-hidden`) unless it has an `aria-label`. API: `window.AtliqHalftone.init(el)`, `.initAll(root)`, `.destroy(el)`.

## React components

`@atliq/ui` renders the classes above. Components accept every native attribute of the element they render (`className` is merged, refs are forwarded where it makes sense); the tables list only the props the library adds. Controlled and uncontrolled forms follow one pattern: `value` / `defaultValue` / `onValueChange`. Everything is SSR-safe (no `window` access during render).

Import the stylesheet once (`import "@atliq/ui/styles.css"`). The package exports 114 runtime symbols and 118 types; each is documented below.

### Foundations

#### `<Icon>`

A glyph drawn with a clip-path polygon (no icon font, no data URI).

| Prop | Type | Description |
|---|---|---|
| `name` | `IconName` |  |
| `size?` | `IconSize` |  |
| `label?` | `string` | Accessible name. Without it the glyph is decorative (aria-hidden). |

```tsx
<Icon name="arrow" />
<Icon name="check" size="lg" label="Done" />
```

##### `ICON_NAMES`

Every glyph defined in src/css/02-glyphs.css.

```ts
const ICON_NAMES: readonly ["arrow", "arrow-left", "arrow-up", "arrow-down", "arrow-up-right", "check", "cross", "plus", "minus", "chevron-down", "chevron-up", "chevron-right", "
```

```tsx
ICON_NAMES.map((name) => <Icon key={name} name={name} />)
```

#### `<Mark>`

The Atliq mark: a ring with a solid lower-right quarter, drawn in currentColor.

| Prop | Type | Description |
|---|---|---|
| `large?` | `boolean` |  |

```tsx
<Mark />
```

#### `cx`

Joins class names, dropping falsy values.

```ts
cx(...values: ClassValue[]) => string
```

```tsx
cx("au-btn", isActive && "is-active", { "au-btn--sm": small })
```

#### `formatBytes`

Human readable byte size, e.g. 2.4 MB.

```ts
formatBytes(bytes: number) => string
```

```tsx
formatBytes(2_411_724); // "2.3 MB"
```

### Buttons and forms

#### `<Button>`

Mono 12px square button. Variants: primary (inverse), secondary (hairline), ghost, danger.

| Prop | Type | Description |
|---|---|---|
| `variant?` | `ButtonVariant` |  |
| `size?` | `ButtonSize` |  |
| `loading?` | `boolean` | Shows the hatch progress bar, sets aria-busy and ignores clicks. The label is unchanged. |
| `arrow?` | `boolean` | Primary buttons end with an arrow by default (set false to hide it); other variants can opt in. |
| `block?` | `boolean` |  |
| `confirm?` | `boolean` | Danger only: a two-step action. The first click inverts the button and shows `confirmLabel` (name what will be deleted); the second click runs `onClick`. Blur, Escape or 5 s resets it. |
| `confirmLabel?` | `string` |  |

```tsx
<Button variant="primary" onClick={save}>New agent</Button>
<Button variant="secondary" loading>Saving</Button>
<Button variant="danger" confirm confirmLabel="Delete Returns triage" onClick={remove}>Delete agent</Button>
```

#### `<IconButton>`

Square icon-only button (36px, or 32px with size="sm").

| Prop | Type | Description |
|---|---|---|
| `aria-label` | `string` | Required: icon-only buttons need an accessible name. |
| `icon` | `IconName` |  |
| `variant?` | `ButtonVariant` |  |
| `size?` | `ButtonSize` |  |
| `loading?` | `boolean` | Shows the hatch progress bar, sets aria-busy and ignores clicks. The label is unchanged. |
| `block?` | `boolean` |  |

```tsx
<IconButton icon="plus" aria-label="Add step" variant="secondary" onClick={addStep} />
```

#### `<FormField>`

Label above, help below, error as an inverse block. Wires htmlFor, aria-describedby and aria-invalid.

| Prop | Type | Description |
|---|---|---|
| `label` | `ReactNode` |  |
| `help?` | `ReactNode` |  |
| `error?` | `ReactNode` | An error message. Rendered as an inverse block starting with `!`; the control gets aria-invalid. |
| `required?` | `boolean` |  |
| `hideLabel?` | `boolean` | Visually hide the label (it stays available to screen readers). |
| `controlId?` | `string` | Use a specific control id instead of a generated one. |
| `children` | `ReactNode \| ((props: FormFieldControlProps) => ReactNode)` | Either controls that read the wiring from context, or a render function receiving the props. |

```tsx
<FormField label="Agent name" help="Shown in the agent list." error={errors.name} required>
  <Input value={name} onChange={(e) => setName(e.target.value)} />
</FormField>
```

##### `useFormField`

Id helper for building your own field markup.

```ts
useFormField(idProp?: string | undefined) => UseFormFieldResult
```

```tsx
const { id, getControlProps } = useFormField();
// <input {...getControlProps({ hasHelp: true, error: Boolean(error) })} />
```

##### `useFormFieldContext`

Inside a FormField, Input/Textarea/Select/Checkbox read their id and ARIA wiring from here.

```ts
useFormFieldContext() => FormFieldControlProps | null
```

```tsx
const field = useFormFieldContext(); // null outside a FormField
```

#### `<Input>`

A 36px text input on the surface colour with a 1px control border. Accepts every native input attribute.

| Prop | Type | Description |
|---|---|---|
| `mono?` | `boolean` | Mono font, for ids, keys and numbers. |
| `size?` | `"sm" \| "md"` |  |
| `invalid?` | `boolean` |  |

```tsx
<Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="agent_order_status" mono />
```

#### `<Textarea>`

A multi-line input. Accepts every native textarea attribute.

| Prop | Type | Description |
|---|---|---|
| `code?` | `boolean` | Mono font, no wrapping: for code and YAML. |
| `invalid?` | `boolean` |  |

```tsx
<Textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={6} />
```

#### `<Select>`

A native select with the drawn chevron.

| Prop | Type | Description |
|---|---|---|
| `size?` | `"sm" \| "md"` |  |
| `invalid?` | `boolean` |  |

```tsx
<Select value={model} onChange={(e) => setModel(e.target.value)}>
  <option>northwind-small</option>
  <option>northwind-large</option>
</Select>
```

#### `<Checkbox>`

Square checkbox with a drawn check. Without `label` it renders the bare input (give it an aria-label).

| Prop | Type | Description |
|---|---|---|
| `label?` | `ReactNode` |  |
| `description?` | `ReactNode` |  |
| `indeterminate?` | `boolean` |  |
| `invalid?` | `boolean` |  |

```tsx
<Checkbox label="Run failed" checked={on} onChange={(e) => setOn(e.target.checked)} />
<Checkbox aria-label="Select all" indeterminate />
```

#### `<Radio>`

Circular radio with a centre dot. Inside a RadioGroup it reads name and selection from the group.

| Prop | Type | Description |
|---|---|---|
| `label?` | `ReactNode` |  |
| `value` | `string` |  |

```tsx
<Radio value="hybrid" label="Hybrid" />
```

#### `<RadioGroup>`

A fieldset with role="radiogroup"; native radios give arrow-key movement.

| Prop | Type | Description |
|---|---|---|
| `legend?` | `ReactNode` |  |
| `name?` | `string` |  |
| `value?` | `string` |  |
| `defaultValue?` | `string` |  |
| `onValueChange?` | `((value: string) => void)` |  |

```tsx
<RadioGroup legend="Retrieval" name="mode" value={mode} onValueChange={setMode}>
  <Radio value="hybrid" label="Hybrid" />
  <Radio value="vector" label="Vector only" />
</RadioGroup>
```

#### `<Switch>`

A square track with a sliding block. A native checkbox with role="switch".

| Prop | Type | Description |
|---|---|---|
| `label?` | `ReactNode` |  |
| `showState?` | `boolean` | Show on/off text next to the label. |

```tsx
<Switch label="Require approval" checked={on} onChange={(e) => setOn(e.target.checked)} showState />
```

#### `<Segmented>`

A radiogroup of buttons with a roving tabindex. Arrow keys move and select, Home and End jump to the ends.

| Prop | Type | Description |
|---|---|---|
| `options` | `SegmentedOption[]` |  |
| `value?` | `string` |  |
| `defaultValue?` | `string` |  |
| `onValueChange?` | `((value: string) => void)` |  |
| `size?` | `"sm" \| "md"` |  |
| `block?` | `boolean` |  |
| `aria-label` | `string` | Required: a radiogroup needs a name. |

```tsx
<Segmented aria-label="Period" value={period} onValueChange={setPeriod}
  options={[{ value: "1d", label: "24 h" }, { value: "7d", label: "7 days" }]} />
```

#### `<SearchField>`

A search input with a `/` shortcut hint while empty and a clear button once it has text. Escape clears.

| Prop | Type | Description |
|---|---|---|
| `value?` | `string` |  |
| `defaultValue?` | `string` |  |
| `onValueChange?` | `((value: string) => void)` |  |
| `onChange?` | `((event: ChangeEvent<HTMLInputElement>) => void)` | Native change event, if you need it. |
| `onClear?` | `(() => void)` |  |
| `label?` | `string` | Accessible name (visually hidden label). |
| `hotkey?` | `boolean` | Focus the field when `/` is pressed outside any text field. |
| `size?` | `"sm" \| "md"` |  |

```tsx
<SearchField label="Search runs" value={q} onValueChange={setQ} hotkey />
```

### Status, tags and identity

#### `<StatusBadge>`

Text plus a glyph, never colour alone: `● RUNNING`, `○ QUEUED`, `◐ WAITING`, `✓ SUCCEEDED`, `✕ FAILED`, `– CANCELLED`.

| Prop | Type | Description |
|---|---|---|
| `status` | `StatusKey` |  |
| `size?` | `"sm" \| "md"` |  |
| `children?` | `ReactNode` | Overrides the default text label (the glyph still follows `status`). |

```tsx
<StatusBadge status="running" />
<StatusBadge status="failed" size="sm" />
```

##### `STATUS_LABELS`

```ts
const STATUS_LABELS: Record<StatusKey, string>
```

```tsx
STATUS_LABELS.waiting; // "Waiting"
```

#### `<Badge>`

A generic mono caps label (no status meaning). Use StatusBadge for states.

| Prop | Type | Description |
|---|---|---|
| `variant?` | `BadgeVariant` |  |
| `size?` | `"sm" \| "md"` |  |

```tsx
<Badge>Draft</Badge>
<Badge variant="solid">New</Badge>
```

#### `<Tag>`



| Prop | Type | Description |
|---|---|---|
| `solid?` | `boolean` |  |
| `onRemove?` | `(() => void)` | Renders a remove button; the accessible name is "Remove <removeLabel>". |
| `removeLabel?` | `string` |  |

```tsx
<Tag onRemove={() => drop("pdf")} removeLabel="pdf">pdf</Tag>
```

#### `<TagList>`

A wrapping row of tags.

_No props of its own beyond the native element attributes._

```tsx
<TagList><Tag>orders</Tag><Tag>returns</Tag></TagList>
```

#### `<Chip>`

A toggle filter chip (`aria-pressed`).

| Prop | Type | Description |
|---|---|---|
| `pressed?` | `boolean` |  |
| `defaultPressed?` | `boolean` |  |
| `onPressedChange?` | `((pressed: boolean) => void)` |  |

```tsx
<Chip pressed={mine} onPressedChange={setMine}>Mine</Chip>
```

#### `<Kbd>`

A keyboard key, for example `<Kbd>Esc</Kbd>`.

_No props of its own beyond the native element attributes._

```tsx
<Kbd>Esc</Kbd>
```

#### `<KbdSeq>`

A key combination such as Ctrl K.

| Prop | Type | Description |
|---|---|---|
| `keys` | `string[]` |  |

```tsx
<KbdSeq keys={["Ctrl", "K"]} />
```

#### `<Avatar>`

A circle with mono initials (or a greyscale image).

| Prop | Type | Description |
|---|---|---|
| `name` | `string` | Used for the initials and the accessible name. |
| `src?` | `string` |  |
| `imgProps?` | `Omit<ImgHTMLAttributes<HTMLImageElement>, "alt" \| "src">` |  |
| `size?` | `"sm" \| "md" \| "lg"` |  |
| `inverse?` | `boolean` |  |

```tsx
<Avatar name="Northwind Admin" />
<Avatar name="Sam Jones" size="lg" inverse />
```

##### `initialsOf`

```ts
initialsOf(name: string) => string
```

```tsx
initialsOf("Northwind Admin"); // "NA"
```

#### `<AvatarGroup>`

Overlaps a row of avatars.

_No props of its own beyond the native element attributes._

```tsx
<AvatarGroup><Avatar name="Ana K" /><Avatar name="Ben W" /></AvatarGroup>
```

### Navigation

#### `<Tabs>`

Tabs with automatic activation. Arrow keys move between tabs, Home and End jump to the ends. Use `items` for the short form, or compose TabList, Tab and TabPanel.

| Prop | Type | Description |
|---|---|---|
| `value?` | `string` |  |
| `defaultValue?` | `string` |  |
| `onValueChange?` | `((value: string) => void)` |  |
| `items?` | `TabItem[]` | Convenience: renders the list and the panels from data. |
| `aria-label?` | `string` | Accessible name of the tab list when using `items`. |
| `unmountInactive?` | `boolean` | Unmount panels that are not selected (default: keep them mounted but hidden). |

```tsx
<Tabs aria-label="Agent sections" defaultValue="overview" items={[
  { value: "overview", label: "Overview", content: <Overview /> },
  { value: "runs", label: "Runs", count: 128, content: <Runs /> },
]} />
```

#### `<TabList>`

The `role="tablist"` row of a composed Tabs.

| Prop | Type | Description |
|---|---|---|
| `boxed?` | `boolean` |  |

```tsx
<Tabs defaultValue="a">
  <TabList aria-label="Sections"><Tab value="a">One</Tab><Tab value="b">Two</Tab></TabList>
  <TabPanel value="a">First</TabPanel>
  <TabPanel value="b">Second</TabPanel>
</Tabs>
```

#### `<Tab>`

One tab of a composed Tabs; `value` ties it to its TabPanel.

| Prop | Type | Description |
|---|---|---|
| `value` | `string` |  |
| `count?` | `string \| number` |  |

```tsx
<Tab value="runs" count={128}>Runs</Tab>
```

#### `<TabPanel>`

The panel of one tab.

| Prop | Type | Description |
|---|---|---|
| `value` | `string` |  |

```tsx
<TabPanel value="runs"><RunsTable /></TabPanel>
```

#### `<Breadcrumb>`

`Agents / Order status agent / Run run_4821`. The last item is `aria-current="page"`.

| Prop | Type | Description |
|---|---|---|
| `items` | `BreadcrumbItem[]` |  |
| `renderLink?` | `((props: { item: BreadcrumbItem; current: boolean; children: ReactNode; }) => ReactNode)` | Render links through your router (for example a React Router Link); `children` is the label. |

```tsx
<Breadcrumb items={[{ label: "Agents", href: "/agents" }, { label: "Order status agent" }]} />
```

#### `<Pagination>`

Previous and next buttons around numbered pages; the current page is `aria-current="page"`.

| Prop | Type | Description |
|---|---|---|
| `page` | `number` |  |
| `pageCount` | `number` |  |
| `onPageChange` | `(page: number) => void` |  |
| `info?` | `ReactNode` | Text at the left, e.g. "Showing 21 to 40 of 128". |
| `siblings?` | `number` |  |

```tsx
<Pagination page={page} pageCount={7} onPageChange={setPage} info="Showing 21 to 40 of 128" />
```

##### `getPageRange`

Page numbers with gaps, always the same width: [1, 2, 3, 4, 5, "gap", 20], [1, "gap", 9, 10, 11, "gap", 20], [1, "gap", 16, 17, 18, 19, 20]. Small page counts list every page.

```ts
getPageRange(page: number, pageCount: number, siblings?: number) => (number | "gap")[]
```

```tsx
getPageRange(4, 9); // [1, "gap", 3, 4, 5, "gap", 9]
```

#### `<LoadMore>`



| Prop | Type | Description |
|---|---|---|
| `onLoadMore` | `() => void` |  |
| `loading?` | `boolean` |  |
| `hasMore?` | `boolean` | Hides the control when there is nothing more to load. |
| `shown?` | `number` |  |
| `total?` | `number` |  |
| `label?` | `ReactNode` |  |

```tsx
<LoadMore onLoadMore={loadNext} loading={loading} shown={20} total={128} />
```

#### `<Stepper>`

The horizontal stage strip (typically 8 stages) joined by hairlines. Each stage is a button that sets `aria-pressed`; the running stage carries `aria-current="step"`. Arrow keys move focus, Enter or Space selects.

| Prop | Type | Description |
|---|---|---|
| `steps` | `StepperStep[]` |  |
| `selectedId?` | `string \| null` |  |
| `defaultSelectedId?` | `string \| null` |  |
| `onSelect?` | `((id: string) => void)` |  |
| `aria-label` | `string` | Required: a stage strip needs a name. |

```tsx
<Stepper aria-label="Pipeline stages" selectedId={stage} onSelect={setStage} steps={[
  { id: "ingest", label: "Ingest", status: "done", meta: "0.4 s" },
  { id: "index", label: "Index", status: "active", meta: "running" },
  { id: "answer", label: "Answer", status: "pending" },
]} />
```

### Tables

#### `<DataTable>`

A data-driven table: sortable headers (`aria-sort`), selectable rows (`aria-selected`), sticky header, dense mode.

| Prop | Type | Description |
|---|---|---|
| `columns` | `DataTableColumn<T>[]` |  |
| `rows` | `readonly T[]` |  |
| `rowKey` | `(row: T, index: number) => string` |  |
| `sort?` | `SortState \| null` | Controlled sort. |
| `defaultSort?` | `SortState \| null` |  |
| `onSortChange?` | `((sort: SortState \| null) => void)` |  |
| `manualSort?` | `boolean` | Rows are already sorted (server-side): only the header state changes. |
| `selectionMode?` | `SelectionMode` |  |
| `selectedKeys?` | `string[]` |  |
| `defaultSelectedKeys?` | `string[]` |  |
| `onSelectionChange?` | `((keys: string[]) => void)` |  |
| `onRowClick?` | `((row: T) => void)` |  |
| `rowLabel?` | `((row: T) => string)` | Used in accessible names: "Select <label>". |
| `actions?` | `((row: T) => ReactNode)` | Hover actions at the end of each row. |
| `dense?` | `boolean` |  |
| `flat?` | `boolean` |  |
| `maxHeight?` | `string \| number` |  |
| `caption?` | `ReactNode` |  |
| `empty?` | `ReactNode` | Shown when there are no rows. |
| `aria-label?` | `string` | Defines a string value that labels the current element. |

```tsx
<DataTable
  aria-label="Runs"
  rows={runs}
  rowKey={(r) => r.id}
  defaultSort={{ key: "duration", direction: "descending" }}
  columns={[
    { key: "id", header: "Run", mono: true, sortable: true },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { key: "duration", header: "Duration", numeric: true, sortable: true },
  ]}
  selectionMode="single"
  onRowClick={(r) => open(r.id)}
/>
```

##### `useSort`

Sort state plus the sorted rows. Pair with DataTable (`sort`, `onSortChange`, `manualSort`) or your own table.

```ts
useSort<T>(rows: readonly T[], options?: UseSortOptions<T>) => UseSortResult<T>
```

```tsx
const { sorted, toggle, ariaSort } = useSort(runs, { initial: { key: "duration", direction: "descending" } });
// <TH sort={ariaSort("duration")} onSort={() => toggle("duration")}>Duration</TH>
```

##### `sortRows`

Returns a sorted copy. Stable; empty values (null, undefined, NaN) always go last. `key` is a property name or an accessor. `direction` "none" returns the rows in their original order.

```ts
sortRows<T>(rows: readonly T[], key: string | ((row: T) => unknown), direction: AriaSort, compare?: Comparator) => T[]
```

```tsx
sortRows(runs, "duration", "ascending");
```

##### `nextSortDirection`

none, then ascending, then descending, then none again.

```ts
nextSortDirection(current: AriaSort | undefined) => AriaSort
```

```tsx
nextSortDirection("none"); // "ascending"
```

##### `defaultCompare`

Numbers numerically, dates by time, booleans false first, strings with natural (numeric) ordering.

```ts
defaultCompare(a: unknown, b: unknown) => number
```

```tsx
defaultCompare("run_10", "run_9"); // 1: numeric-aware, so run_10 sorts after run_9
```

#### `<Table>`

The table inside a horizontally scrollable wrapper. Headers stay sticky when `maxHeight` is set.

| Prop | Type | Description |
|---|---|---|
| `dense?` | `boolean` |  |
| `roomy?` | `boolean` |  |
| `flat?` | `boolean` | Without a border (inside a panel). |
| `maxHeight?` | `string \| number` | Scroll vertically past this height with a sticky header. |
| `caption?` | `ReactNode` |  |
| `wrapProps?` | `HTMLAttributes<HTMLDivElement>` | Props for the scroll wrapper. |

```tsx
<Table dense maxHeight={320}>
  <THead><TR><TH sort="ascending" onSort={sortByName}>Name</TH><TH numeric>Tokens</TH></TR></THead>
  <TBody><TR><TD>run_4821</TD><TD numeric>4,812</TD></TR></TBody>
</Table>
```

#### `<THead>`

`<thead>` for Table (sticky when the table has a `maxHeight`).

_No props of its own beyond the native element attributes._

```tsx
<THead><TR><TH>Run</TH></TR></THead>
```

#### `<TBody>`

`<tbody>` for Table.

_No props of its own beyond the native element attributes._

```tsx
<TBody><TR><TD>run_4821</TD></TR></TBody>
```

#### `<TR>`

`<tr>` with a `selected` state (`aria-selected`).

| Prop | Type | Description |
|---|---|---|
| `selected?` | `boolean` |  |

```tsx
<TR selected={id === current}><TD>run_4821</TD></TR>
```

#### `<TH>`

`<th scope="col">`; pass `sort` to make it a sortable header.

| Prop | Type | Description |
|---|---|---|
| `numeric?` | `boolean` |  |
| `narrow?` | `boolean` |  |
| `sort?` | `AriaSort` | When set, the header is sortable: shows a button and exposes aria-sort. |
| `onSort?` | `(() => void)` |  |

```tsx
<TH numeric sort="descending" onSort={toggle}>Duration</TH>
```

#### `<TD>`

`<td>` with numeric, mono and wrapping options.

| Prop | Type | Description |
|---|---|---|
| `numeric?` | `boolean` |  |
| `mono?` | `boolean` |  |
| `wrap?` | `boolean` | Allow long text to wrap (URLs, ids). |

```tsx
<TD numeric>1,284</TD>
<TD mono wrap>https://api.northwind.example/v1/orders</TD>
```

### Layout

#### `<AppShell>`

The app frame: a sticky top bar (mark, wordmark, product, navigation, palette hint, theme dot, account), the vertical side label, a skip link and the main region.

| Prop | Type | Description |
|---|---|---|
| `product` | `string` | Product name in the top bar, e.g. "AgentBuilder". |
| `brandHref?` | `string` |  |
| `navItems?` | `NavItem[]` |  |
| `activeId?` | `string` | The current id, path or predicate decides which link is active. |
| `activePath?` | `string` |  |
| `isActive?` | `((item: NavItem) => boolean)` |  |
| `renderLink?` | `((props: NavLinkRenderProps) => ReactNode)` | Render links through your router (React Router's NavLink, for example). |
| `sideLabel?` | `string` | Vertical caption on the left edge (default "Atliq AI · <product>"). |
| `onOpenPalette?` | `(() => void)` | Called by the palette hint button (Ctrl K). Omit to hide the hint. |
| `paletteKeys?` | `string[]` |  |
| `actions?` | `ReactNode` | Extra controls before the theme dot. |
| `account?` | `ReactNode` | The account menu (an Avatar or Menu trigger). |
| `footer?` | `ReactNode` |  |
| `applyBodyClass?` | `boolean` | Sets `class="au-body"` on <body> so the base styles apply (default true). |
| `children` | `ReactNode` |  |

```tsx
<AppShell
  product="AgentBuilder"
  navItems={[{ id: "agents", label: "Agents", href: "/agents" }, { id: "runs", label: "Runs", href: "/runs" }]}
  activePath={location.pathname}
  renderLink={({ item, className, children }) => <NavLink to={item.href} className={className}>{children}</NavLink>}
  onOpenPalette={() => setPaletteOpen(true)}
  account={<Avatar name="Northwind Admin" />}
>
  <Page>...</Page>
</AppShell>
```

#### `<Page>`

The width-constrained page container with the 24px gutter.

| Prop | Type | Description |
|---|---|---|
| `narrow?` | `boolean` | Narrow (880px) instead of the full 1280px. |

```tsx
<Page narrow><PageHeader title="Settings" /></Page>
```

#### `<PageHeader>`

Eyebrow, 44px italic serif title, a one-line description and the primary action. Answers: where am I, what next?

| Prop | Type | Description |
|---|---|---|
| `eyebrow?` | `ReactNode` | Mono eyebrow with a section number, e.g. "01 — Agents". |
| `title` | `ReactNode` |  |
| `title2?` | `ReactNode` | A quieter second line. |
| `description?` | `ReactNode` |  |
| `actions?` | `ReactNode` | The primary action, right-aligned on desktop and below on phones. |
| `ruled?` | `boolean` |  |

```tsx
<PageHeader eyebrow="01 — Agents" title="Agents" title2="and what they did today." description="Build, test and publish agents."
  actions={<Button variant="primary">New agent</Button>} />
```

#### `<Section>`

A numbered section header with a rule above.

| Prop | Type | Description |
|---|---|---|
| `num?` | `ReactNode` | Section number, e.g. "02". |
| `title` | `ReactNode` |  |
| `aside?` | `ReactNode` |  |
| `description?` | `ReactNode` |  |

```tsx
<Section num="02" title="Recent runs" aside="24 in the last hour">...</Section>
```

#### `<Panel>`

A boxed panel with an optional mono caption row (`Fig. 3. Run timeline`). Panels never nest more than one level.

| Prop | Type | Description |
|---|---|---|
| `fig?` | `ReactNode` | Figure number, e.g. "Fig. 3." |
| `title?` | `ReactNode` |  |
| `actions?` | `ReactNode` | Right-aligned actions in the caption row. |
| `footer?` | `ReactNode` |  |
| `variant?` | `PanelVariant` |  |
| `flush?` | `boolean` | No padding in the body (tables, lists). |
| `roomy?` | `boolean` | Larger body padding. |
| `as?` | `ElementType` |  |

```tsx
<Panel fig="Fig. 3." title="Run timeline" actions={<Button size="sm" variant="ghost">Expand</Button>} footer="12 events">
  <Timeline events={events} compact />
</Panel>
```

#### `<StatGrid>`

A row of Stat cells separated by hairlines.

| Prop | Type | Description |
|---|---|---|
| `boxed?` | `boolean` |  |
| `cells?` | `"sm" \| "md" \| "lg"` | Minimum cell width: sm 140px, md 180px (default), lg 240px. |

```tsx
<StatGrid>
  <Stat label="Runs today" value="1,284" note="since 00:00 UTC" />
  <Stat label="Median latency" value="1.82" unit="s" />
</StatGrid>
```

#### `<Stat>`

Mono caps label above a 28px serif value. No deltas.

| Prop | Type | Description |
|---|---|---|
| `label` | `ReactNode` |  |
| `value` | `ReactNode` |  |
| `unit?` | `ReactNode` |  |
| `note?` | `ReactNode` |  |
| `mono?` | `boolean` | Mono value, for ids. |

```tsx
<Stat label="Latest run" value="run_4821" mono />
```

#### `<Metric>`

A standalone big number with its label.

| Prop | Type | Description |
|---|---|---|
| `label` | `ReactNode` |  |
| `value` | `ReactNode` |  |
| `unit?` | `ReactNode` |  |
| `note?` | `ReactNode` |  |
| `mono?` | `boolean` | Mono value, for ids. |

```tsx
<Metric label="Documents indexed" value="48,210" note="across 6 collections" />
```

#### `<List>`

A hairline list that holds ListRows.

| Prop | Type | Description |
|---|---|---|
| `panel?` | `boolean` |  |

```tsx
<List><ListRow title="Order status agent" description="Answers order questions." href="/agents/1" /></List>
```

#### `<ListRow>`

A hairline row: title, description and a `→` that nudges on hover. The whole row is the link.

| Prop | Type | Description |
|---|---|---|
| `title` | `ReactNode` |  |
| `description?` | `ReactNode` |  |
| `lead?` | `ReactNode` | Mono text at the left, e.g. "01". |
| `meta?` | `ReactNode` | Right side, before the arrow (badges, counts). |
| `href?` | `string` |  |
| `as?` | `"button" \| "a" \| "div" \| "li"` | Force an element. Default: `a` with href, `button` with onClick, otherwise `div`. |
| `arrow?` | `boolean` | Show the nudging arrow (default: when the row is a link or button). |
| `selected?` | `boolean` |  |
| `target?` | `string` |  |
| `rel?` | `string` |  |

```tsx
<ListRow lead="01" title="Returns triage" description="Classifies return requests." meta={<StatusBadge status="waiting" size="sm" />} href="/agents/2" />
```

#### `<KeyValue>`

A definition list: mono caps keys, 13px values, hairline rows.

| Prop | Type | Description |
|---|---|---|
| `items` | `KeyValueItem[]` |  |
| `stacked?` | `boolean` |  |
| `mono?` | `boolean` | Mono values. |

```tsx
<KeyValue items={[{ key: "Run id", value: "run_4821", mono: true }, { key: "Duration", value: "1.82 s" }]} />
```

#### `<Toolbar>`

A wrapping filter bar above tables: search, segmented control, actions.

| Prop | Type | Description |
|---|---|---|
| `end?` | `ReactNode` | Right-aligned content. |

```tsx
<Toolbar end={<Button size="sm">Export</Button>}><SearchField label="Search" value={q} onValueChange={setQ} /></Toolbar>
```

#### `<Figure>`



| Prop | Type | Description |
|---|---|---|
| `fig?` | `ReactNode` | "Fig. 2." prefix. |
| `caption?` | `ReactNode` |  |

```tsx
<Figure fig="Fig. 6." caption="Field, cell 8"><Halftone variant="field" /></Figure>
```

#### `<Hero>`

A boxed hero: big italic title on the left, the halftone on the right.

| Prop | Type | Description |
|---|---|---|
| `eyebrow?` | `ReactNode` |  |
| `title` | `ReactNode` |  |
| `title2?` | `ReactNode` | Second line, quieter. |
| `lede?` | `ReactNode` |  |
| `actions?` | `ReactNode` |  |
| `fig?` | `ReactNode` | Caption in the corner, e.g. "Fig. 0. A dithered orbit". |
| `variant?` | `HalftoneVariant` |  |
| `seed?` | `number` |  |
| `cell?` | `number` |  |
| `speed?` | `number` |  |

```tsx
<Hero eyebrow="00 — Atliq UI 1.0" title="Black and white," title2="on purpose." lede="One quiet design system." actions={<Button variant="primary">Start</Button>} fig="Fig. 0. A dithered orbit" variant="orb" />
```

#### `<Halftone>`

The dither motif on a canvas, in the current theme's colours. It sizes itself to its container (give the canvas or its parent a height), pauses off screen, and stops under reduced motion. Decorative unless you pass `aria-label`.

| Prop | Type | Description |
|---|---|---|
| `variant?` | `HalftoneVariant` |  |
| `cell?` | `number` | Cell size in CSS px, 6 to 10 by design. |
| `seed?` | `number` |  |
| `speed?` | `number` | Drift speed multiplier; 0 keeps it still. |
| `density?` | `number` |  |
| `contrast?` | `number` |  |
| `fps?` | `number` | Frame cap (default 12). |

```tsx
<div style={{ height: 200 }}><Halftone variant="field" cell={8} seed={3} speed={1} /></div>
```

##### `BAYER_8`

```ts
const BAYER_8: number[][]
```

```tsx
BAYER_8[0][0]; // normalised 8x8 ordered-dither threshold
```

##### `DEFAULT_HALFTONE`

```ts
const DEFAULT_HALFTONE: HalftoneOptions
```

```tsx
startHalftone(canvas, { ...DEFAULT_HALFTONE, variant: "rings" });
```

##### `renderHalftone`

Draws one frame. `seconds` is the animation time (already multiplied by nothing; speed is applied here).

```ts
renderHalftone(ctx: HalftoneContext, width: number, height: number, dpr: number, seconds: number, options: HalftoneOptions, color: string, reducedMotion?: boolean) => number
```

```tsx
renderHalftone(ctx, 320, 200, 1, 0, DEFAULT_HALFTONE, "#f6f6f2"); // draw one frame
```

##### `startHalftone`

Attaches the animation to a canvas. It pauses while the canvas is off screen or the tab is hidden, and under reduced motion it draws a single still frame. Returns a no-op handle when the canvas has no 2d context.

```ts
startHalftone(canvas: HTMLCanvasElement, partial?: Partial<HalftoneOptions>) => HalftoneHandle
```

```tsx
const handle = startHalftone(canvas, { variant: "orb" });
handle.destroy();
```

### Overlays

#### `<Tooltip>`

An inverse mono bubble shown on hover and keyboard focus. The trigger gets `aria-describedby` while the tooltip is visible; Escape hides it.

| Prop | Type | Description |
|---|---|---|
| `content` | `ReactNode` |  |
| `children` | `ReactElement<any, string \| JSXElementConstructor<any>>` | A single element that can receive focus and mouse events (a button, link or input). |
| `delay?` | `number` | Delay before showing, in ms (default 250). Focus shows after a short 0 ms delay. |
| `placement?` | `"top" \| "bottom"` |  |
| `disabled?` | `boolean` |  |

```tsx
<Tooltip content="Copy link"><IconButton icon="copy" aria-label="Copy link" /></Tooltip>
```

#### `<Menu>`

A dropdown menu. Arrow keys move, Home and End jump, typing a letter jumps to a matching item, Escape closes and returns focus to the trigger, Tab or an outside click closes.

| Prop | Type | Description |
|---|---|---|
| `trigger` | `ReactElement<any, string \| JSXElementConstructor<any>>` | The element that opens the menu (usually a Button). It receives aria-haspopup and aria-expanded. |
| `items` | `MenuEntry[]` |  |
| `label` | `string` | Accessible name of the menu. |
| `align?` | `"start" \| "end"` | Align the menu to the trigger's end edge. |
| `up?` | `boolean` | Open upwards. |
| `open?` | `boolean` |  |
| `onOpenChange?` | `((open: boolean) => void)` |  |
| `className?` | `string` |  |

```tsx
<Menu label="Run actions" trigger={<Button variant="secondary">Actions</Button>} items={[
  { label: "Duplicate", shortcut: "D", onSelect: duplicate },
  { label: "Pin to top", checked: pinned, onSelect: togglePin },
  { type: "separator" },
  { label: "Delete run", danger: true, onSelect: remove },
]} />
```

#### `<Dialog>`

A modal dialog: scrim, labelled panel, focus trap, Escape to close, focus restored to the trigger, page scroll locked while open.

| Prop | Type | Description |
|---|---|---|
| `open` | `boolean` |  |
| `onClose` | `() => void` |  |
| `title` | `ReactNode` | Required: it names the dialog (`aria-labelledby`). |
| `eyebrow?` | `ReactNode` |  |
| `description?` | `ReactNode` | Short text under the title, wired to `aria-describedby`. |
| `children?` | `ReactNode` |  |
| `footer?` | `ReactNode` | The action row; the primary action goes bottom-right. |
| `size?` | `"sm" \| "md" \| "lg"` |  |
| `role?` | `"dialog" \| "alertdialog"` | Use "alertdialog" for confirmations of destructive actions. |
| `initialFocusRef?` | `RefObject<HTMLElement \| null>` | The element to focus first (default: the first field, then a footer button). |
| `closeOnScrim?` | `boolean` | Close when the scrim is pressed (default true). |
| `hideClose?` | `boolean` |  |
| `className?` | `string` |  |

```tsx
<Dialog open={open} onClose={() => setOpen(false)} title="New collection"
  footer={<><Button variant="ghost" onClick={close}>Cancel</Button><Button variant="primary" onClick={create}>Create</Button></>}>
  <FormField label="Name"><Input /></FormField>
</Dialog>
```

##### `useOverlay`

Shared behaviour of dialogs, drawers and palettes: scroll lock, initial focus, a Tab/Shift+Tab focus trap, Escape to close, and restoring focus to whatever opened the overlay.

```ts
useOverlay({ open, onClose, containerRef, initialFocusRef, lockBodyScroll, closeOnEscape }: UseOverlayOptions) => void
```

```tsx
useOverlay({ open, onClose, containerRef }); // focus trap, Escape, scroll lock, focus restore
```

#### `<ConfirmDialog>`

An alertdialog that confirms an action. Focus starts on Cancel (or on the name field).

| Prop | Type | Description |
|---|---|---|
| `open` | `boolean` |  |
| `onClose` | `() => void` |  |
| `onConfirm` | `() => void` |  |
| `title` | `ReactNode` |  |
| `description?` | `ReactNode` | Name what will happen, e.g. "This removes the agent, its 14 versions and its run history." |
| `confirmLabel?` | `string` | Label of the confirm button; name the action, e.g. "Delete agent". |
| `cancelLabel?` | `string` |  |
| `confirmName?` | `string` | Require typing this name before the confirm button is enabled (use for destructive actions). Without it a single click on the confirm button confirms. |
| `destructive?` | `boolean` | Style the confirm button as a danger action (default true). |
| `loading?` | `boolean` |  |
| `children?` | `ReactNode` |  |

```tsx
<ConfirmDialog open={open} onClose={close} onConfirm={remove} title="Delete \u201cReturns triage\u201d?"
  description="This removes the agent, its 14 versions and its run history." confirmLabel="Delete agent" confirmName="Returns triage" />
```

#### `<Drawer>`

A panel that slides in from the edge. Same trap, Escape and focus restoration as Dialog.

| Prop | Type | Description |
|---|---|---|
| `open` | `boolean` |  |
| `onClose` | `() => void` |  |
| `title` | `ReactNode` |  |
| `eyebrow?` | `ReactNode` |  |
| `children?` | `ReactNode` |  |
| `footer?` | `ReactNode` |  |
| `side?` | `"start" \| "end"` | Which edge it slides from (default end). |
| `size?` | `"md" \| "lg"` |  |
| `initialFocusRef?` | `RefObject<HTMLElement \| null>` |  |
| `closeOnScrim?` | `boolean` |  |
| `className?` | `string` |  |

```tsx
<Drawer open={open} onClose={close} title="run_4821" footer={<Button onClick={close}>Close</Button>}>...</Drawer>
```

#### `<ToastProvider>`

Provides `useToast()` and renders the bottom-left stack. The region is `aria-live="polite"`; errors use `role="alert"`. Toasts auto-dismiss after 6 s, pausing while hovered or focused.

| Prop | Type | Description |
|---|---|---|
| `children` | `ReactNode` |  |
| `label?` | `string` | Label of the notification region (default "Notifications"). |

```tsx
<ToastProvider><App /></ToastProvider>

// anywhere below the provider:
const { toast } = useToast();
toast({ message: "Agent saved.", undo: () => restore() });
toast({ title: "Run failed", message: "Timed out after 10 s.", kind: "error" });
```

##### `useToast`

Shows toasts from anywhere below the provider.

```ts
useToast() => ToastApi
```

```tsx
const { toast, dismiss, dismissAll } = useToast();
const id = toast({ message: "Agent saved.", undo: restore });
```

#### `<CommandPalette>`

The command palette (Ctrl/Cmd+K): a filterable combobox over a listbox. Arrow keys move, Enter runs, Escape closes, focus is trapped and restored.

| Prop | Type | Description |
|---|---|---|
| `open` | `boolean` |  |
| `onOpenChange` | `(open: boolean) => void` |  |
| `items` | `CommandItem[]` |  |
| `placeholder?` | `string` |  |
| `emptyLabel?` | `string` |  |
| `hotkey?` | `string \| false` | Global shortcut that toggles the palette (default "mod+k"). `false` disables it. |
| `label?` | `string` | Accessible name of the dialog. |

```tsx
<CommandPalette open={open} onOpenChange={setOpen} items={[
  { id: "agents", title: "Agents", group: "Go to", onSelect: () => navigate("/agents") },
  { id: "retry", title: "Retry last failed run", group: "Actions", shortcut: "R", onSelect: retry },
]} />
```

##### `useHotkeys`

Registers global keyboard shortcuts: `useHotkeys({ "mod+k": open, "/": focusSearch, "?": showHelp })`. Shortcuts without Ctrl or Cmd are ignored while typing in a field unless `allowInInputs` is set.

```ts
useHotkeys(map: HotkeyMap, options?: UseHotkeysOptions) => void
```

```tsx
useHotkeys({ "mod+k": () => setOpen(true), "/": focusSearch, "?": showShortcuts });
```

##### `parseCombo`

Parses "mod+k", "ctrl+shift+p", "/", "?", "shift+/". `mod` means Ctrl or Cmd.

```ts
parseCombo(combo: string) => ParsedCombo
```

```tsx
parseCombo("mod+shift+k");
```

##### `matchesCombo`

Whether a keyboard event matches a combo.

```ts
matchesCombo(parsed: ParsedCombo, event: KeyboardEvent) => boolean
```

```tsx
matchesCombo(parseCombo("mod+k"), keyboardEvent);
```

##### `fuzzyFilter`

Filters and ranks items; groups keep their first-appearance order, items rank within a group.

```ts
fuzzyFilter(items: CommandItem[], query: string) => CommandItem[]
```

```tsx
fuzzyFilter(items, "ret"); // best matches first
```

##### `fuzzyScore`

Subsequence score: higher is better, -1 means no match. An empty query scores 0.

```ts
fuzzyScore(query: string, text: string) => number
```

```tsx
fuzzyScore("ret", "Retry last failed run"); // higher is better, -1 means no match
```

### Feedback

#### `<Banner>`

An inverse block with `!` for things that need attention; quieter bordered variants for notes.

| Prop | Type | Description |
|---|---|---|
| `variant?` | `BannerVariant` | alert: inverse with `!`; hatch: inverse, hatched; note: bordered with `i`; success: bordered with a check. |
| `title?` | `ReactNode` |  |
| `actions?` | `ReactNode` |  |
| `onDismiss?` | `(() => void)` |  |

```tsx
<Banner title="3 runs are waiting for your approval" actions={<a href="/approvals">Review approvals</a>} onDismiss={dismiss}>The oldest has been waiting 2 hours.</Banner>
<Banner variant="note" title="Draft saved">Publish when you are ready.</Banner>
```

#### `<EmptyState>`

Every empty state names the next step and offers it as a button; the halftone replaces an illustration.

| Prop | Type | Description |
|---|---|---|
| `eyebrow?` | `ReactNode` |  |
| `title` | `ReactNode` |  |
| `description?` | `ReactNode` | Names the next step. |
| `actions?` | `ReactNode` | Buttons: the first is the primary next step. |
| `suggestions?` | `ListRowProps[]` | Suggestions shown as list rows below. |
| `art?` | `ReactNode` | Custom art; default is the halftone field. Pass `false` for none. |
| `halftone?` | `HalftoneVariant` |  |
| `seed?` | `number` |  |
| `compact?` | `boolean` | Smaller, without art. |
| `center?` | `boolean` |  |

```tsx
<EmptyState eyebrow="Collections" title="No collections yet" description="Add your first files to start answering questions."
  actions={<Button variant="primary">Create a collection</Button>}
  suggestions={[{ title: "Upload PDFs and Markdown", description: "Drag files in or pick them from disk.", href: "/upload" }]} />
```

#### `<Skeleton>`

A diagonal hatch placeholder (no shimmer under reduced motion). Decorative: hidden from assistive tech.

| Prop | Type | Description |
|---|---|---|
| `variant?` | `SkeletonVariant` |  |
| `width?` | `Width<string \| number>` | Width as a CSS length or percentage. |
| `height?` | `Height<string \| number>` |  |

```tsx
<Skeleton variant="title" />
<Skeleton variant="text" width="75%" />
```

#### `<SkeletonStack>`

Groups skeletons and marks the region busy.

| Prop | Type | Description |
|---|---|---|
| `label?` | `string` | Announced to screen readers while loading (default "Loading"). |

```tsx
<SkeletonStack label="Loading runs"><Skeleton variant="row" /><Skeleton variant="row" /></SkeletonStack>
```

#### `<ProgressBar>`

A hatch-filled bar with `role="progressbar"`. Give it a visible `label` or an `aria-label`.

| Prop | Type | Description |
|---|---|---|
| `value?` | `number` | 0 to `max`. Leave undefined for an indeterminate bar. |
| `max?` | `number` |  |
| `label?` | `ReactNode` |  |
| `showValue?` | `boolean` | Show the percentage next to the label. |
| `active?` | `boolean` | Animate the hatch while work is in progress. |
| `solid?` | `boolean` | A solid fill instead of hatch. |
| `size?` | `"sm" \| "md"` |  |

```tsx
<ProgressBar label="Indexing" value={62} showValue active />
<ProgressBar label="Waiting for a result" />
```

#### `<Timeline>`

A vertical list of run events with square status markers.

| Prop | Type | Description |
|---|---|---|
| `events` | `TimelineEvent[]` |  |
| `compact?` | `boolean` |  |
| `showStatus?` | `boolean` | Show the status badge in each event (default true). |

```tsx
<Timeline events={[
  { id: "1", time: "09:41:07", title: "Run started", status: "succeeded" },
  { id: "2", time: "09:41:08", title: "Approval requested", body: "Refund of 42.00", status: "waiting" },
]} />
```

### Theme

#### `<ThemeToggle>`

The theme dot: a filled circle that inverts the theme. It reads and writes `data-theme` on `<html>` and the `atliq-theme` key in localStorage (like theme.js) and follows the system until the person chooses.

_No props of its own beyond the native element attributes._

```tsx
<ThemeToggle />
```

##### `useTheme`

Reads and writes the theme (`data-theme` on `<html>` and localStorage `atliq-theme`).

```ts
useTheme() => UseThemeResult
```

```tsx
const { theme, preference, setTheme, toggle } = useTheme();
setTheme("light"); // or "dark" | "system"
```

##### `getResolvedTheme`

The theme that is actually showing.

```ts
getResolvedTheme() => Theme
```

```tsx
getResolvedTheme(); // "dark" | "light"
```

##### `getThemePreference`

The stored choice, or "system" when none is stored.

```ts
getThemePreference() => ThemePreference
```

```tsx
getThemePreference(); // "dark" | "light" | "system"
```

##### `setThemePreference`

Sets the theme. "system" forgets the stored choice and follows the operating system again.

```ts
setThemePreference(preference: ThemePreference) => void
```

```tsx
setThemePreference("light"); // or "system" to follow the OS again
```

##### `THEME_STORAGE_KEY`

Same key as src/css/theme.js, so server-rendered and React pages share one choice.

```ts
const THEME_STORAGE_KEY: "atliq-theme"
```

```tsx
localStorage.getItem(THEME_STORAGE_KEY); // "atliq-theme"
```

### Console parts

#### `<NodeCard>`

A workflow canvas node: type glyph, title, subtitle, status and handle slots. It is a focusable button that reports its selection with `aria-pressed` (the visual state is `is-selected`).

| Prop | Type | Description |
|---|---|---|
| `type` | `NodeType` | Told apart by glyph and border style, never by colour: llm solid, agent double, tool dashed, branch dotted, approval thick, end inverse. |
| `title` | `ReactNode` |  |
| `subtitle?` | `ReactNode` |  |
| `status?` | `StatusKey` |  |
| `footer?` | `ReactNode` |  |
| `selected?` | `boolean` |  |
| `executing?` | `boolean` | Pulsing outline while the node runs (steady under reduced motion). |
| `error?` | `boolean` |  |
| `inputs?` | `ReactNode` | Input handle slot. `true` draws the default square handle; or pass your own (an xyflow `<Handle className="au-handle au-handle--in" />`). |
| `outputs?` | `ReactNode` | Output handle slot. |
| `onActivate?` | `(() => void)` | Enter, Space and click call this. |

```tsx
<NodeCard type="llm" title="Classify request" subtitle="northwind-small" status="succeeded" selected={id === sel}
  inputs outputs onActivate={() => select(id)} />

// With xyflow handles:
<NodeCard type="tool" title="lookup_order" inputs={<Handle type="target" position={Position.Left} className="au-handle au-handle--in" />}
  outputs={<Handle type="source" position={Position.Right} className="au-handle au-handle--out" />} />
```

##### `NODE_TYPES`

```ts
const NODE_TYPES: NodeType[]
```

```tsx
NODE_TYPES; // ["llm", "agent", "tool", "branch", "approval", "end"]
```

##### `NODE_TYPE_LABELS`

```ts
const NODE_TYPE_LABELS: Record<NodeType, string>
```

```tsx
NODE_TYPE_LABELS.approval; // "Approval"
```

#### `<CodeEditor>`

A CodeMirror 6 editor for YAML and JSON with a monochrome theme that follows the app theme, line numbers, lint markers (`diagnostics`) and a controlled `value`.

| Prop | Type | Description |
|---|---|---|
| `value` | `string` | The document. The editor is controlled: it only changes when this differs from its content. |
| `onChange?` | `((value: string) => void)` |  |
| `language?` | `EditorLanguage` |  |
| `readOnly?` | `boolean` |  |
| `lineNumbers?` | `boolean` | Show line numbers (default true). |
| `diagnostics?` | `EditorDiagnostic[]` | Lint markers: wavy underline for errors, dotted for warnings, dashed for info; a text glyph in the gutter. |
| `onCursor?` | `((cursor: CursorInfo) => void)` |  |
| `ariaLabel?` | `string` | Accessible name of the text area (required for screen readers). |
| `height?` | `string \| number` | Fixed height, or use minHeight and maxHeight. Numbers are px. |
| `minHeight?` | `string \| number` |  |
| `maxHeight?` | `string \| number` |  |
| `indentWithTab?` | `boolean` | Make Tab indent (default false, so Tab leaves the editor). When true, press Escape and then Tab to move focus out, as in other code editors. |
| `wrap?` | `boolean` | Wrap long lines. |
| `placeholder?` | `string` |  |
| `title?` | `ReactNode` | A bar above the editor: file name and status. |
| `status?` | `ReactNode` |  |

```tsx
<CodeEditor ariaLabel="Workflow YAML" language="yaml" value={yaml} onChange={setYaml}
  diagnostics={validateYaml(yaml)} height={360} />
```

##### `validateJson`

Parses JSON and reports a syntax error with its position, or no diagnostics when valid.

```ts
validateJson(text: string) => EditorDiagnostic[]
```

```tsx
validateJson('{ "a": }'); // [{ from, to, severity: "error", message }]
```

##### `validateYaml`

Parses YAML with the editor's grammar and reports syntax errors (no schema checks).

```ts
validateYaml(text: string) => EditorDiagnostic[]
```

```tsx
validateYaml("steps:\n  - id: a\n  - id"); // EditorDiagnostic[]
```

##### `diffRange`

The smallest single change turning `from` into `to` (keeps the cursor where it is).

```ts
diffRange(from: string, to: string) => { from: number; to: number; insert: string; }
```

```tsx
diffRange("abc", "abXc"); // { from: 2, to: 2, insert: "X" }
```

#### `<CodeBlock>`

A code block with a copy button, optional line numbers and monochrome syntax (JSON and YAML).

| Prop | Type | Description |
|---|---|---|
| `code` | `string` |  |
| `language?` | `string` | Language label ("yaml", "json", "shell"). JSON and YAML are highlighted. |
| `title?` | `ReactNode` | A file name; replaces the language label in the bar. |
| `lineNumbers?` | `boolean` |  |
| `plain?` | `boolean` | Turn highlighting off. |
| `wrap?` | `boolean` |  |
| `maxHeight?` | `string \| number` |  |
| `markedLines?` | `number[]` | A 1-based list of lines to mark. |
| `onCopy?` | `((code: string) => void)` |  |

```tsx
<CodeBlock language="yaml" title="agent.yaml" lineNumbers code={"name: order_status\nmodel: northwind-small\n"} />
```

##### `copyToClipboard`

Copies text to the clipboard; falls back to a hidden textarea. Resolves true on success.

```ts
copyToClipboard(text: string) => Promise<boolean>
```

```tsx
await copyToClipboard("npm install ./atliq-ui-1.0.0.tgz");
```

##### `highlightJson`

JSON text as monochrome token spans.

```ts
highlightJson(text: string) => ReactNode
```

```tsx
<pre>{highlightJson('{"a": 1}')}</pre>
```

##### `highlightYaml`

YAML text as monochrome token spans.

```ts
highlightYaml(text: string) => ReactNode
```

```tsx
<pre>{highlightYaml("name: order_status")}</pre>
```

##### `tokenizeJson`

Splits JSON text into tokens (it never throws, malformed input just yields plain tokens).

```ts
tokenizeJson(source: string) => CodeToken[]
```

```tsx
tokenizeJson('{"a": 1}'); // [{ type: "punct", text: "{" }, ...]
```

##### `tokenizeYaml`

Splits YAML text into tokens: keys, scalars, list dashes, comments. Line-based and forgiving.

```ts
tokenizeYaml(source: string) => CodeToken[]
```

```tsx
tokenizeYaml("a: 1");
```

##### `renderTokens`

Wraps tokens in `au-tok-*` spans.

```ts
renderTokens(tokens: CodeToken[]) => ReactNode
```

```tsx
renderTokens(tokenizeJson(text)); // spans with au-tok-* classes
```

##### `splitTokenLines`

Splits tokens at newlines so each line can be wrapped (line numbers, marked lines).

```ts
splitTokenLines(tokens: CodeToken[]) => CodeToken[][]
```

```tsx
splitTokenLines(tokenizeYaml(text)); // CodeToken[][] by line
```

#### `<FileTree>`

A nested, expandable file tree. ArrowUp and ArrowDown move, ArrowRight expands (or enters), ArrowLeft collapses (or goes to the parent), Home and End jump, Enter and Space select, `*` expands the siblings, letters jump by name.

| Prop | Type | Description |
|---|---|---|
| `nodes` | `FileTreeNode[]` |  |
| `selectedId?` | `string \| null` |  |
| `defaultSelectedId?` | `string \| null` |  |
| `onSelect?` | `((id: string, node: FileTreeNode) => void)` |  |
| `expandedIds?` | `string[]` |  |
| `defaultExpandedIds?` | `string[]` |  |
| `onToggle?` | `((id: string, expanded: boolean) => void)` |  |
| `aria-label` | `string` | Required: names the tree. |

```tsx
<FileTree aria-label="Project files" selectedId={file} onSelect={setFile} nodes={[
  { id: "agent", label: "agent.yaml", meta: "1.2 KB" },
  { id: "tools", label: "tools", children: [{ id: "lookup", label: "lookup_order.json" }] },
]} />
```

#### `<FileDropzone>`

Drag and drop plus a button (a real file input). Validates extension, size and count; rejected files stay in the list with an `!` error until removed. Pass `onUpload` to get per-file progress.

| Prop | Type | Description |
|---|---|---|
| `accept?` | `string[]` | Allowed extensions (".pdf", ".md") or MIME types ("text/plain", "image/*"). Empty allows everything. |
| `maxSize?` | `number` | Maximum size of one file in bytes. |
| `maxFiles?` | `number` | Maximum number of accepted files in the list. |
| `multiple?` | `boolean` |  |
| `disabled?` | `boolean` |  |
| `title?` | `ReactNode` |  |
| `hint?` | `ReactNode` |  |
| `buttonLabel?` | `string` |  |
| `onFilesAccepted?` | `((files: File[]) => void)` | Called with the files that passed validation. |
| `onFilesRejected?` | `((rejections: { file: File; reason: string; }[]) => void)` | Called with a message per rejected file. |
| `onRemove?` | `((file: File) => void)` | Called when a file is removed from the list. |
| `onUpload?` | `((file: File, onProgress: (percent: number) => void) => Promise<void>)` | Uploads one file; call `onProgress(0..100)` while it runs. Resolve when done, reject to mark it failed. |
| `progress?` | `Record<string, number>` | External progress by file name (0 to 100), for uploads you run elsewhere. |

```tsx
<FileDropzone accept={[".pdf", ".md", ".txt"]} maxSize={20 * 1024 * 1024} multiple
  onFilesAccepted={(files) => upload(files)}
  onUpload={(file, onProgress) => api.upload(file, onProgress)} />
```

##### `validateFile`

Reasons a file is rejected; null when it is acceptable.

```ts
validateFile(file: File, accept: string[] | undefined, maxSize: number | undefined) => string | null
```

```tsx
validateFile(file, [".pdf"], 20_000_000); // null when valid, otherwise a message
```

#### `<JsonViewer>`

A collapsible, monochrome JSON viewer. Keys are bold, strings regular, numbers underlined, booleans and null italic. Toggles are buttons with `aria-expanded`.

| Prop | Type | Description |
|---|---|---|
| `value` | `unknown` |  |
| `defaultExpandedDepth?` | `number` | Levels expanded at first (default 1: the top level open, nested values collapsed). |
| `rootLabel?` | `string` | Label for the root node. Without it the root's entries are listed directly. |

```tsx
<JsonViewer value={response} defaultExpandedDepth={2} rootLabel="response" />
```

### Item and option shapes

The array props above take these shapes.

#### `StatusKey`

```ts
type StatusKey = "running" | "queued" | "waiting" | "succeeded" | "failed" | "cancelled";
```

#### `StepStatus`

```ts
type StepStatus = "waiting" | "failed" | "done" | "active" | "skipped" | "pending";
```

#### `StepperStep`

| Prop | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `label` | `ReactNode` |  |
| `meta?` | `ReactNode` | Small mono text under the label: a duration or state. |
| `status?` | `StepStatus` |  |
| `disabled?` | `boolean` |  |

#### `TimelineEvent`

| Prop | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `time?` | `ReactNode` | A timestamp or "pending". |
| `title` | `ReactNode` |  |
| `body?` | `ReactNode` |  |
| `status?` | `StatusKey` |  |
| `meta?` | `ReactNode` | Extra tags next to the status badge. |
| `detail?` | `ReactNode` | Longer detail (payloads) shown under the event. |

#### `DataTableColumn`

| Prop | Type | Description |
|---|---|---|
| `key` | `string` |  |
| `header` | `ReactNode` |  |
| `accessor?` | `((row: T) => unknown)` | Read the value used for sorting (and for the default cell). |
| `cell?` | `((row: T, index: number) => ReactNode)` |  |
| `sortable?` | `boolean` |  |
| `compare?` | `Comparator` |  |
| `numeric?` | `boolean` |  |
| `mono?` | `boolean` |  |
| `wrap?` | `boolean` |  |
| `narrow?` | `boolean` |  |

#### `SortState`

| Prop | Type | Description |
|---|---|---|
| `key` | `string` |  |
| `direction` | `SortDirection` |  |

#### `MenuItemEntry`

| Prop | Type | Description |
|---|---|---|
| `type?` | `"item"` |  |
| `id?` | `string` |  |
| `label` | `string` |  |
| `onSelect?` | `(() => void)` |  |
| `shortcut?` | `string` | Mono hint at the right, e.g. "D". |
| `disabled?` | `boolean` |  |
| `danger?` | `boolean` | Draws a `!` glyph. |
| `checked?` | `boolean` | Makes the item a `menuitemcheckbox`; the menu stays open when it is chosen. |

#### `MenuEntry`

```ts
type MenuEntry = MenuItemEntry | { type: "separator"; } | { type: "heading"; label: string; };
```

#### `CommandItem`

| Prop | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `title` | `string` |  |
| `hint?` | `string` | Muted second line. |
| `group?` | `string` |  |
| `shortcut?` | `string \| string[]` | Shown at the right, e.g. ["G", "A"] or "R". |
| `keywords?` | `string[]` | Extra words that match in the filter. |
| `disabled?` | `boolean` |  |
| `onSelect` | `() => void` |  |

#### `FileTreeNode`

| Prop | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `label` | `string` |  |
| `children?` | `FileTreeNode[]` | Children make it a folder. An empty array is an empty folder. |
| `meta?` | `ReactNode` | Mono text at the right, e.g. a size. |
| `disabled?` | `boolean` |  |

#### `BreadcrumbItem`

| Prop | Type | Description |
|---|---|---|
| `label` | `ReactNode` |  |
| `href?` | `string` |  |
| `onClick?` | `(() => void)` |  |

#### `TabItem`

| Prop | Type | Description |
|---|---|---|
| `value` | `string` |  |
| `label` | `ReactNode` |  |
| `count?` | `string \| number` | A count shown in superscript. |
| `disabled?` | `boolean` |  |
| `content?` | `ReactNode` |  |

#### `SegmentedOption`

| Prop | Type | Description |
|---|---|---|
| `value` | `string` |  |
| `label` | `ReactNode` |  |
| `disabled?` | `boolean` |  |

#### `KeyValueItem`

| Prop | Type | Description |
|---|---|---|
| `key` | `ReactNode` |  |
| `value` | `ReactNode` |  |
| `mono?` | `boolean` |  |

#### `NavItem`

| Prop | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `label` | `ReactNode` |  |
| `href` | `string` |  |

#### `NavLinkRenderProps`

| Prop | Type | Description |
|---|---|---|
| `item` | `NavItem` |  |
| `active` | `boolean` |  |
| `className` | `string` | Put this on your link element: it includes `is-active` when active. |
| `children` | `ReactNode` | The label wrapped in the span that carries the underline. |

#### `EditorDiagnostic`

The lint marker format used by CodeEditor (`diagnostics`). Positions are document offsets.

| Prop | Type | Description |
|---|---|---|
| `from` | `number` |  |
| `to` | `number` |  |
| `severity` | `"error" \| "warning" \| "info"` |  |
| `message` | `string` |  |

#### `ToastOptions`

| Prop | Type | Description |
|---|---|---|
| `title?` | `ReactNode` |  |
| `message` | `ReactNode` |  |
| `kind?` | `ToastKind` | "error" toasts are inverse, use role="alert" and never auto-dismiss. |
| `undo?` | `(() => void)` | Adds an Undo link that calls this. Use for reversible actions. |
| `duration?` | `number` | Auto-dismiss delay in ms (default 6000). 0 keeps it until dismissed. Ignored for errors. |

#### `ToastApi`

| Prop | Type | Description |
|---|---|---|
| `toast` | `(options: ToastOptions) => number` |  |
| `dismiss` | `(id: number) => void` |  |
| `dismissAll` | `() => void` |  |

#### `UseSortResult`

| Prop | Type | Description |
|---|---|---|
| `sort` | `SortState \| null` |  |
| `setSort` | `(sort: SortState \| null) => void` |  |
| `toggle` | `(key: string) => void` | Cycles none, ascending, descending for a column. |
| `sorted` | `T[]` |  |
| `ariaSort` | `(key: string) => AriaSort` |  |

#### `UseThemeResult`

| Prop | Type | Description |
|---|---|---|
| `theme` | `Theme` | The theme that is showing. |
| `preference` | `ThemePreference` | The stored choice, or "system". |
| `setTheme` | `(preference: ThemePreference) => void` |  |
| `toggle` | `() => void` |  |

#### `NodeType`

```ts
type NodeType = "llm" | "agent" | "tool" | "branch" | "approval" | "end";
```

#### `HalftoneVariant`

```ts
type HalftoneVariant = "field" | "orb" | "rings";
```

#### `EditorLanguage`

```ts
type EditorLanguage = "yaml" | "json" | "text";
```

### Using with React Router

`AppShell` and `Breadcrumb` take a render prop so links go through your router:

```tsx
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { AppShell } from "@atliq/ui";

export function Layout() {
  const { pathname } = useLocation();
  return (
    <AppShell
      product="AgentBuilder"
      navItems={[{ id: "agents", label: "Agents", href: "/agents" }, { id: "runs", label: "Runs", href: "/runs" }]}
      activePath={pathname}
      renderLink={({ item, className, children }) => (
        <NavLink to={item.href} className={className}>{children}</NavLink>
      )}
    >
      <Outlet />
    </AppShell>
  );
}
```

`className` already contains `is-active` for the current item and `children` is the label inside the span that carries the underline.

## Accessibility

- **Contrast:** WCAG AA in both themes, checked by a test that reads the tokens (see [Contrast](#contrast)). Control borders and focus rings meet 3:1, text 4.5:1.
- **Focus:** a 2px outline with a 2px offset on every focusable element (`--au-focus`), never removed. Keyboard focus is always visible.
- **Targets:** at least 32px (36px by default; the `sm` size is 32px).
- **Colour is never the only signal:** status badges, steps, timeline markers and node cards pair a glyph, a fill, a hatch or a border style with text.
- **Motion:** every animation and transition is switched off by `prefers-reduced-motion: reduce`. The halftone draws one still frame; the executing node keeps a steady outline.
- **Semantics:** real `button`, `a`, `table`, `dl`, `fieldset` elements; tabs, menus, trees, dialogs and comboboxes carry the WAI-ARIA roles and keyboard model (arrows, Home, End, Enter, Space, Escape); `aria-sort` on sortable headers; `aria-current` on the active link, page and step.
- **Overlays:** dialogs, drawers and the command palette trap focus, close on `Esc` and give focus back to the trigger; page scroll is locked while a modal is open.
- **Live regions:** toasts are announced through `aria-live="polite"` (errors use `role="alert"` and stay until dismissed); async results should be placed in an `aria-live` region.
- **Forms:** every control has a visible mono label; help and error text are linked with `aria-describedby`; errors set `aria-invalid="true"`.

## Contrast

`tests/contrast.test.ts` reads `src/css/01-tokens.css` (all three colour blocks, including the system-light one), composites translucent tokens over their background and asserts WCAG AA for every text and background pairing the stylesheet uses. It also scans the CSS for rules that set a token colour and a token background together and fails if the pairing is not in the verified list. Run `npm run contrast` for the full table; current values:

| Pairing | Tokens | Dark | Light | Needs |
|---|---|---|---|---|
| Text on page | `fg` on `bg` | 17.44:1 | 17.44:1 | 4.5:1 |
| Text on panels and inputs | `fg` on `surface` | 16.08:1 | 18.89:1 | 4.5:1 |
| Text on hover, selected rows and code | `fg` on `surface-2` | 14.16:1 | 16.12:1 | 4.5:1 |
| Secondary text on page | `fg-2` on `bg` | 10.78:1 | 10.52:1 | 4.5:1 |
| Secondary text on panels (kbd, segmented, menu hints) | `fg-2` on `surface` | 9.93:1 | 11.40:1 | 4.5:1 |
| Secondary text on hover and code strings | `fg-2` on `surface-2` | 8.75:1 | 9.72:1 | 4.5:1 |
| Labels and captions on page | `fg-3` on `bg` | 5.73:1 | 5.13:1 | 4.5:1 |
| Labels, placeholders, table headers on panels | `fg-3` on `surface` | 5.28:1 | 5.55:1 | 4.5:1 |
| Labels on selected rows, code comments | `fg-3` on `surface-2` | 4.65:1 | 4.74:1 | 4.5:1 |
| Text on inverse | `inverse-fg` on `inverse-bg` | 17.44:1 | 17.44:1 | 4.5:1 |
| Secondary text on inverse | `inverse-fg-2` on `inverse-bg` | 10.52:1 | 10.78:1 | 4.5:1 |
| Text on hatched inverse (failed badge) | `inverse-fg` on `inverse-bg+hatch-inverse` | 9.76:1 | 7.87:1 | 4.5:1 |
| Secondary text on hatched inverse (hatch banner) | `inverse-fg-2` on `inverse-bg+hatch-inverse` | 5.89:1 | 4.87:1 | 4.5:1 |
| Control border on page | `control` on `bg` | 5.32:1 | 4.08:1 | 3:1 |
| Control border on panels and inputs | `control` on `surface` | 5.19:1 | 4.17:1 | 3:1 |
| Control border on hover and read-only fields | `control` on `surface-2` | 4.90:1 | 3.99:1 | 3:1 |
| Focus ring on page | `focus` on `bg` | 17.44:1 | 17.44:1 | 3:1 |
| Focus ring on panels | `focus` on `surface` | 16.08:1 | 18.89:1 | 3:1 |
| Focus ring on hover and selected surfaces | `focus` on `surface-2` | 14.16:1 | 16.12:1 | 3:1 |
| Inverse selection bar and filled controls on page | `inverse-bg` on `bg` | 17.44:1 | 17.44:1 | 3:1 |
| Inverse selection bar and filled controls on panels | `inverse-bg` on `surface` | 16.08:1 | 18.89:1 | 3:1 |

## Development

```bash
npm install            # pinned versions, lockfile committed; .npmrc sets legacy-peer-deps
npm run build          # dist/css, styleguide/index.html, src/react/dist, both tarballs
npm test               # Vitest + Testing Library (every interactive component) + contrast + repo hygiene
npm run lint           # ESLint (typescript-eslint strict, react-hooks, jsx-a11y) + tsc --noEmit
npm run contrast       # prints every contrast ratio and fails below WCAG AA
npm run styleguide     # serves the repo on http://127.0.0.1:55170/styleguide/
```

| Path | Contents |
|---|---|
| `src/css/*.css` | The stylesheet, split by concern and concatenated in filename order by `scripts/build-css.mjs` |
| `src/css/theme.js`, `src/css/halftone.js` | The two scripts, copied to `dist/css` |
| `src/react/` | The `@atliq/ui` package (`src/`, `test/`) |
| `styleguide/` | `shell.html` + `pages/*.html` are assembled into `index.html` by `scripts/build-styleguide.mjs`; `example.html` is the composed product screen |
| `tests/` | Contrast test and repository hygiene test |
| `docs/README.template.md` | The hand-written part of this README; `npm run readme` regenerates the tables from the CSS and the TypeScript types |

Adding a class: add it to `src/css`, use it in the style guide, run `npm run readme`. The README build fails if a class or an export is not documented, and the tests fail if a text and background pairing is used that the contrast script does not know.

## Browser support

Current evergreen browsers: Chrome and Edge 111+, Safari 16.4+, Firefox 113+ (the CSS uses `:has()`, logical properties, `clip-path` and `text-wrap`). Layouts are fluid from 320px.

## Licence

Code: all rights reserved (see `LICENSE`). Fonts: SIL Open Font License 1.1 (`LICENSE-FONTS.txt`), redistributed unmodified from the `@fontsource` packages.
