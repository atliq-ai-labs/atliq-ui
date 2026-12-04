/* Style guide chrome: hash router, index, demo decoration (class chips, markup), token swatches. */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var pages = $$(".sg-page");
  var nav = document.getElementById("sg-nav");
  var main = document.getElementById("sg-main");

  /* ---------- Index ---------- */
  function buildNav() {
    var html = "";
    pages.forEach(function (page) {
      var id = page.dataset.page;
      html += '<div class="sg-nav__group" data-page="' + id + '">';
      html += '<a class="sg-nav__link sg-nav__link--page" href="#/' + id + '"><span>' + (page.dataset.num ? page.dataset.num + "&nbsp;&nbsp;" : "") + page.dataset.title + "</span></a>";
      var blocks = $$(".sg-block[data-title]", page);
      if (blocks.length) {
        html += '<ul class="sg-nav__sub">';
        blocks.forEach(function (b) {
          html += '<li><a class="sg-nav__link" href="#/' + id + "/" + b.id + '" data-block="' + b.id + '">' + b.dataset.title + "</a></li>";
        });
        html += "</ul>";
      }
      html += "</div>";
    });
    html += '<div class="sg-nav__group"><a class="sg-nav__link sg-nav__link--page" href="example.html"><span>Full example screen</span></a></div>';
    nav.innerHTML = html;
  }

  /* ---------- Router ---------- */
  function route() {
    var parts = (location.hash || "#/overview").replace(/^#\/?/, "").split("/");
    var pageId = parts[0] || "overview";
    var blockId = parts[1];
    var page = pages.filter(function (p) { return p.dataset.page === pageId; })[0] || pages[0];
    pages.forEach(function (p) { p.hidden = p !== page; });
    $$(".sg-nav__group[data-page]", nav).forEach(function (g) {
      var on = g.dataset.page === page.dataset.page;
      g.setAttribute("data-open", on ? "true" : "false");
      var link = $(".sg-nav__link--page", g);
      if (on) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
    });
    $$(".au-topbar__nav .au-topbar__link").forEach(function (l) {
      var h = l.getAttribute("href");
      var on = (h === "#/overview" && page.dataset.page === "overview") ||
        (h === "#/tokens" && page.dataset.page === "tokens") ||
        (h === "#/motion" && page.dataset.page === "motion") ||
        (h === "#/buttons" && !/^(overview|tokens|motion)$/.test(page.dataset.page));
      if (on) l.setAttribute("aria-current", "page"); else l.removeAttribute("aria-current");
    });
    document.title = page.dataset.title + " | Atliq UI style guide";
    var index = document.getElementById("sg-index");
    if (window.matchMedia("(max-width: 960px)").matches && index) index.open = false;
    if (blockId && document.getElementById(blockId)) {
      var target = document.getElementById(blockId);
      requestAnimationFrame(function () { target.scrollIntoView({ block: "start" }); });
      $$("[data-block]", nav).forEach(function (a) { a.removeAttribute("aria-current"); });
      var cur = $('[data-block="' + blockId + '"]', nav);
      if (cur) cur.setAttribute("aria-current", "location");
    } else {
      window.scrollTo(0, 0);
      $$("[data-block]", nav).forEach(function (a) { a.removeAttribute("aria-current"); });
    }
    if (page.dataset.page === "tokens") fillTokens();
  }

  /* ---------- Demos: caption, class chips, markup ---------- */
  var VOID = { br: 1, hr: 1, img: 1, input: 1, meta: 1, link: 1, source: 1, wbr: 1 };
  var INLINE = { a: 1, span: 1, b: 1, strong: 1, em: 1, i: 1, code: 1, kbd: 1, mark: 1, small: 1, sup: 1, sub: 1, abbr: 1, label: 1 };
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function attrs(el) {
    var out = "";
    Array.prototype.forEach.call(el.attributes, function (a) {
      if (/^data-sg-/.test(a.name) || a.name === "style" && /--au-progress|--au-toast/.test(a.value) === false && false) return;
      out += a.value === "" ? " " + a.name : " " + a.name + '="' + a.value.replace(/"/g, "&quot;") + '"';
    });
    return out;
  }
  function pretty(node, depth) {
    var pad = new Array(depth + 1).join("  ");
    if (node.nodeType === 3) { var t = node.textContent.replace(/\s+/g, " ").trim(); return t ? pad + esc(t) + "\n" : ""; }
    if (node.nodeType === 8) return pad + "<!--" + node.textContent + "-->\n";
    if (node.nodeType !== 1) return "";
    var tag = node.tagName.toLowerCase();
    if (tag === "canvas") return pad + "<canvas" + attrs(node) + "></canvas>\n";
    if (VOID[tag]) return pad + "<" + tag + attrs(node) + ">\n";
    var kids = Array.prototype.slice.call(node.childNodes).filter(function (c) { return c.nodeType !== 3 || c.textContent.trim(); });
    var onlyInline = kids.every(function (c) { return c.nodeType === 3 || (c.nodeType === 1 && (INLINE[c.tagName.toLowerCase()] || c.className && /au-ic/.test(c.className)) && !c.children.length); });
    var flat = node.innerHTML.replace(/\s+/g, " ").trim();
    if (!kids.length) return pad + "<" + tag + attrs(node) + "></" + tag + ">\n";
    if (onlyInline && flat.length < 90) return pad + "<" + tag + attrs(node) + ">" + flat + "</" + tag + ">\n";
    var inner = "";
    kids.forEach(function (c) { inner += pretty(c, depth + 1); });
    return pad + "<" + tag + attrs(node) + ">\n" + inner + pad + "</" + tag + ">\n";
  }
  function markupOf(stage) {
    var clone = stage.cloneNode(true);
    $$("[data-sg-skip]", clone).forEach(function (n) { n.parentNode.removeChild(n); });
    var out = "";
    Array.prototype.forEach.call(clone.childNodes, function (c) { out += pretty(c, 0); });
    return out.trimEnd();
  }
  function classesOf(stage) {
    var set = {};
    $$("*", stage).concat([stage]).forEach(function (el) {
      if (el.hasAttribute && el.hasAttribute("data-sg-skip")) return;
      (el.getAttribute && el.getAttribute("class") || "").split(/\s+/).forEach(function (c) { if (/^au-/.test(c) && !/^au-ic(--|$)/.test(c)) set[c] = 1; });
    });
    return Object.keys(set).sort(function (a, b) { return a.length - b.length || a.localeCompare(b); });
  }
  function copyText(text, el) {
    window.SgBehaviors.copy(text, function () {
      el.classList.add("is-copied");
      var old = el.textContent;
      if (el.classList.contains("sg-chip")) el.textContent = "copied";
      setTimeout(function () { el.classList.remove("is-copied"); if (el.classList.contains("sg-chip")) el.textContent = old; }, 1200);
    });
  }
  function decorateDemos() {
    $$(".sg-demo").forEach(function (demo, i) {
      var stage = $(".sg-demo__stage", demo);
      if (!stage || demo.dataset.ready) return;
      demo.dataset.ready = "1";
      var title = demo.dataset.title;
      if (title) {
        var cap = document.createElement("div");
        cap.className = "sg-demo__cap";
        cap.innerHTML = "<b></b>";
        cap.firstChild.textContent = title;
        demo.insertBefore(cap, stage);
      }
      var foot = document.createElement("div");
      foot.className = "sg-demo__foot";
      var classes = classesOf(stage).slice(0, 14);
      classes.forEach(function (c) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "sg-chip";
        b.textContent = c;
        b.setAttribute("aria-label", "Copy class " + c);
        b.addEventListener("click", function () { copyText(c, b); });
        foot.appendChild(b);
      });
      var toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "au-btn au-btn--ghost au-btn--sm sg-demo__toggle";
      toggle.textContent = "Markup";
      toggle.setAttribute("aria-expanded", "false");
      foot.appendChild(toggle);
      demo.appendChild(foot);
      var holder = document.createElement("div");
      holder.className = "sg-demo__markup";
      holder.hidden = true;
      var uid = "sg-markup-" + i;
      holder.id = uid;
      toggle.setAttribute("aria-controls", uid);
      holder.innerHTML = '<div class="au-code"><div class="au-code__bar"><span class="au-code__lang">html</span><button type="button" class="au-code__copy"><span>Copy</span></button></div><pre class="au-code__pre"><code></code></pre></div>';
      demo.appendChild(holder);
      toggle.addEventListener("click", function () {
        var open = holder.hidden;
        if (open) $("code", holder).textContent = markupOf(stage);
        holder.hidden = !open;
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.textContent = open ? "Hide markup" : "Markup";
      });
    });
  }

  /* ---------- Tokens: swatches and contrast ---------- */
  function parseColor(str) {
    str = (str || "").trim();
    var m = str.match(/^#([0-9a-f]{6})$/i);
    if (m) return { r: parseInt(m[1].slice(0, 2), 16), g: parseInt(m[1].slice(2, 4), 16), b: parseInt(m[1].slice(4, 6), 16), a: 1 };
    m = str.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:\s*[/,]\s*([\d.]+))?\s*\)$/i);
    if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
    return { r: 0, g: 0, b: 0, a: 1 };
  }
  function over(fg, bg) { return { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 }; }
  function lum(c) { function f(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); } return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); }
  function ratio(a, b) { var l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
  var TOKENS = [
    ["--au-bg", "page"], ["--au-surface", "panels, inputs"], ["--au-surface-2", "hover, selected rows, code"],
    ["--au-line", "hairlines"], ["--au-line-strong", "panel borders, dividers"], ["--au-control", "input and control borders (3:1)"],
    ["--au-fg", "text"], ["--au-fg-2", "secondary text"], ["--au-fg-3", "labels, captions"],
    ["--au-inverse-bg", "primary buttons, selected tabs, tooltips, error blocks"], ["--au-inverse-fg", "text on inverse"],
    ["--au-inverse-fg-2", "secondary text on inverse"], ["--au-focus", "focus outline"], ["--au-scrim", "modal backdrop"],
  ];
  var PAIRS = [
    ["--au-fg", "--au-bg", 4.5, "Text on page"], ["--au-fg", "--au-surface", 4.5, "Text on panel"], ["--au-fg", "--au-surface-2", 4.5, "Text on hover and code"],
    ["--au-fg-2", "--au-bg", 4.5, "Secondary on page"], ["--au-fg-2", "--au-surface", 4.5, "Secondary on panel"],
    ["--au-fg-3", "--au-bg", 4.5, "Labels on page"], ["--au-fg-3", "--au-surface", 4.5, "Labels on panel"], ["--au-fg-3", "--au-surface-2", 4.5, "Labels on selected"],
    ["--au-inverse-fg", "--au-inverse-bg", 4.5, "Text on inverse"], ["--au-inverse-fg-2", "--au-inverse-bg", 4.5, "Secondary on inverse"],
    ["--au-control", "--au-surface", 3, "Control border on panel"], ["--au-control", "--au-bg", 3, "Control border on page"], ["--au-focus", "--au-bg", 3, "Focus ring on page"],
  ];
  var tokensFilled = false;
  function fillTokens() {
    if (tokensFilled) return;
    tokensFilled = true;
    $$(".sg-theme").forEach(function (island) {
      var cs = getComputedStyle(island);
      var get = function (n) { return cs.getPropertyValue(n).trim(); };
      var bg = parseColor(get("--au-bg"));
      var sw = $(".sg-swatches", island);
      if (sw) {
        sw.innerHTML = TOKENS.map(function (t) {
          return '<div class="sg-swatch"><span class="sg-swatch__chip" style="background:var(' + t[0] + ')"></span><span class="sg-swatch__name"><code>' + t[0] + '</code><span class="sg-swatch__val">' + get(t[0]) + '</span></span><span class="sg-swatch__use">' + t[1] + "</span></div>";
        }).join("");
      }
      var tbody = $("tbody", island);
      if (tbody) tbody.innerHTML = PAIRS.map(function (p) {
        var base = over(parseColor(get(p[1])), bg);
        var fg = over(parseColor(get(p[0])), base);
        var r = ratio(fg, base);
        var pass = r >= p[2];
        return '<tr><td>' + p[3] + '</td><td class="au-mono">' + p[0].replace("--au-", "") + " / " + p[1].replace("--au-", "") + '</td><td class="au-num"><span class="sg-ratio">' + r.toFixed(2) + ':1</span></td><td><span class="au-badge au-badge--sm ' + (pass ? "au-badge--succeeded" : "au-badge--failed") + '">' + (p[2] === 3 ? "3:1 " : "AA ") + (pass ? "pass" : "fail") + "</span></td></tr>";
      }).join("");
    });
  }

  /* ---------- Palette items ---------- */
  function paletteItems() {
    var items = [];
    pages.forEach(function (p) {
      items.push({ group: "Pages", title: p.dataset.title, hint: p.dataset.lead || "", run: function () { location.hash = "#/" + p.dataset.page; } });
      $$(".sg-block[data-title]", p).forEach(function (b) {
        items.push({ group: "Components", title: b.dataset.title, hint: p.dataset.title, run: function () { location.hash = "#/" + p.dataset.page + "/" + b.id; } });
      });
    });
    items.push({ group: "Actions", title: "Toggle theme", hint: "Dark and light", key: "T", run: function () { window.AtliqTheme.toggle(); } });
    items.push({ group: "Actions", title: "Open the full example screen", hint: "A product page composed from the kit", run: function () { location.href = "example.html"; } });
    return items;
  }

  /* ---------- Generated demo content ---------- */
  var GLYPHS = ["arrow", "arrow-left", "arrow-up", "arrow-down", "arrow-up-right", "check", "cross", "plus", "minus",
    "chevron-down", "chevron-up", "chevron-right", "chevron-left", "dots", "exclam", "info", "play", "stop", "slash",
    "file", "folder", "grip", "copy", "search", "node-llm", "node-agent", "node-tool", "node-branch", "node-approval", "node-end"];
  function fillGenerated() {
    var g = document.getElementById("sg-glyphs");
    if (g) {
      g.innerHTML = GLYPHS.map(function (n) {
        return '<span class="sg-glyph"><span class="au-ic au-ic--xl au-ic--' + n + '" aria-hidden="true"></span><code>au-ic--' + n + "</code></span>";
      }).join("");
    }
    var idx = document.getElementById("sg-overview-index");
    if (idx) {
      idx.innerHTML = pages.filter(function (p) { return p.dataset.page !== "overview"; }).map(function (p) {
        var blocks = $$(".sg-block[data-title]", p).map(function (b) { return b.dataset.title; });
        return '<a class="au-list-row" href="#/' + p.dataset.page + '"><span class="au-list-row__lead">' + (p.dataset.num || "") +
          '</span><span class="au-list-row__main"><span class="au-list-row__title">' + p.dataset.title +
          '</span><span class="au-list-row__desc">' + (blocks.join(", ") || p.dataset.lead || "") +
          '</span></span><span class="au-list-row__arrow" aria-hidden="true"></span></a>';
      }).join("");
    }
  }

  /* ---------- Boot ---------- */
  fillGenerated();
  var indeterminate = document.getElementById("sg-indet");
  if (indeterminate) indeterminate.indeterminate = true;
  buildNav();
  decorateDemos();
  window.SgBehaviors.setPaletteItems(paletteItems());
  window.addEventListener("hashchange", route);
  document.addEventListener("keydown", function (e) {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "t" || e.key === "T") window.AtliqTheme.toggle();
  });
  // The index is always open on wide screens and collapsible on phones and tablets.
  var narrow = window.matchMedia("(max-width: 960px)");
  var syncIndex = function () { var d = document.getElementById("sg-index"); if (d) d.open = !narrow.matches; };
  if (narrow.addEventListener) narrow.addEventListener("change", syncIndex);
  syncIndex();
  route();
  if (window.AtliqTheme) window.AtliqTheme.onChange(function () { /* swatch values come from CSS and update with the island themes only */ });
  if (main && !location.hash) main.removeAttribute("tabindex");
})();
