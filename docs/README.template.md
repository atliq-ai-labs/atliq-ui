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

<!-- GENERATED:TOKENS -->

## Class reference

Classes are prefixed `au-` and follow a plain BEM style (`au-btn`, `au-btn--primary`, `au-field__label`), so a server-rendered product can use the CSS alone. The tables below are generated from the stylesheet: every class that exists is listed. Elements are the `__part`s, modifiers the `--variants`. Class names are stable: additions are fine, renames are not.

<!-- GENERATED:CLASSES -->

### State hooks

States are classes or ARIA attributes, never colour alone:

| Hook | Used for |
|---|---|
<!-- GENERATED:STATE_HOOKS -->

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

<!-- GENERATED:REACT -->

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

<!-- GENERATED:CONTRAST -->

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
