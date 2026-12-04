/* Behaviours for the style guide demos (vanilla, delegated). These show how little script
   server-rendered pages need on top of the CSS; the React package implements the same patterns. */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  /* ---------- Tabs ---------- */
  document.addEventListener("click", function (e) {
    var tab = e.target.closest('[role="tab"]');
    if (!tab) return;
    selectTab(tab);
  });
  function selectTab(tab) {
    var list = tab.closest('[role="tablist"]');
    if (!list) return;
    $$('[role="tab"]', list).forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.setAttribute("tabindex", on ? "0" : "-1");
      var panel = t.getAttribute("aria-controls") && document.getElementById(t.getAttribute("aria-controls"));
      if (panel) panel.hidden = !on;
    });
  }
  document.addEventListener("keydown", function (e) {
    var el = e.target.closest('[role="tab"], [role="radio"].au-segmented__item');
    if (!el) return;
    var group = el.closest('[role="tablist"], [role="radiogroup"]');
    if (!group) return;
    var items = $$(el.getAttribute("role") === "tab" ? '[role="tab"]' : '[role="radio"]', group);
    var i = items.indexOf(el), next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % items.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + items.length) % items.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;
    if (next < 0) return;
    e.preventDefault();
    items[next].focus();
    items[next].click();
  });

  /* ---------- Segmented (radiogroup of buttons) ---------- */
  document.addEventListener("click", function (e) {
    var item = e.target.closest('.au-segmented__item[role="radio"]');
    if (!item) return;
    var group = item.closest('[role="radiogroup"]');
    $$('[role="radio"]', group).forEach(function (b) {
      var on = b === item;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.setAttribute("tabindex", on ? "0" : "-1");
    });
    group.dispatchEvent(new CustomEvent("sg-change", { bubbles: true, detail: item.dataset.value }));
  });

  /* ---------- Sortable and selectable tables ---------- */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest(".au-table__sort");
    if (btn) {
      var th = btn.closest("th");
      var table = th.closest("table");
      var index = Array.prototype.indexOf.call(th.parentNode.children, th);
      var dir = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
      $$("th[aria-sort]", table).forEach(function (h) { h.setAttribute("aria-sort", "none"); });
      th.setAttribute("aria-sort", dir);
      var body = $("tbody", table);
      var rows = $$("tr", body);
      var isNum = th.classList.contains("au-num");
      rows.sort(function (a, b) {
        var av = cellValue(a.children[index]), bv = cellValue(b.children[index]);
        var r = isNum ? parseFloat(av) - parseFloat(bv) : av.localeCompare(bv, undefined, { numeric: true });
        return dir === "ascending" ? r : -r;
      });
      rows.forEach(function (r) { body.appendChild(r); });
      var live = $("[data-sg-sort-status]");
      if (live) live.textContent = "Sorted by " + btn.textContent.trim() + ", " + dir;
      return;
    }
    var row = e.target.closest("[data-sg-selectable] tbody tr");
    if (row && !e.target.closest("a, button, input, label")) {
      var on = row.getAttribute("aria-selected") === "true";
      $$("tr[aria-selected]", row.parentNode).forEach(function (r) { r.removeAttribute("aria-selected"); });
      if (!on) row.setAttribute("aria-selected", "true");
    }
  });
  function cellValue(td) { return (td.getAttribute("data-value") || td.textContent).trim(); }

  /* ---------- Stage strip ---------- */
  document.addEventListener("click", function (e) {
    var step = e.target.closest(".au-step__btn");
    if (!step) return;
    var strip = step.closest(".au-stepper");
    $$(".au-step__btn", strip).forEach(function (b) { b.setAttribute("aria-pressed", b === step ? "true" : "false"); });
    var out = $("[data-sg-stage-detail]");
    if (out) out.textContent = step.getAttribute("data-detail") || "";
  });

  /* ---------- Tree ---------- */
  document.addEventListener("click", function (e) {
    var row = e.target.closest(".au-tree__row");
    if (!row) return;
    var item = row.parentNode;
    var tree = item.closest('[role="tree"]');
    if (item.hasAttribute("aria-expanded") && (e.target.closest(".au-tree__twisty") || true)) {
      item.setAttribute("aria-expanded", item.getAttribute("aria-expanded") === "true" ? "false" : "true");
      var group = $('[role="group"]', item);
      if (group) group.hidden = item.getAttribute("aria-expanded") !== "true";
    }
    $$('[role="treeitem"]', tree).forEach(function (t) { t.setAttribute("aria-selected", "false"); t.setAttribute("tabindex", "-1"); });
    item.setAttribute("aria-selected", "true");
    item.setAttribute("tabindex", "0");
    item.focus();
  });
  document.addEventListener("keydown", function (e) {
    var item = e.target.closest('[role="treeitem"]');
    if (!item || e.target !== item) return;
    var tree = item.closest('[role="tree"]');
    var visible = $$('[role="treeitem"]', tree).filter(function (t) {
      var p = t.parentNode.closest('[role="group"]');
      while (p) { if (p.hidden) return false; p = p.parentNode.closest('[role="group"]'); }
      return true;
    });
    var i = visible.indexOf(item), target = null;
    if (e.key === "ArrowDown") target = visible[Math.min(i + 1, visible.length - 1)];
    else if (e.key === "ArrowUp") target = visible[Math.max(i - 1, 0)];
    else if (e.key === "Home") target = visible[0];
    else if (e.key === "End") target = visible[visible.length - 1];
    else if (e.key === "ArrowRight" && item.getAttribute("aria-expanded") === "false") { $(".au-tree__row", item).click(); e.preventDefault(); return; }
    else if (e.key === "ArrowRight" && item.getAttribute("aria-expanded") === "true") target = $('[role="treeitem"]', item);
    else if (e.key === "ArrowLeft" && item.getAttribute("aria-expanded") === "true") { $(".au-tree__row", item).click(); e.preventDefault(); return; }
    else if (e.key === "ArrowLeft") target = item.parentNode.closest('[role="treeitem"]');
    else if (e.key === "Enter" || e.key === " ") { $(".au-tree__row", item).click(); e.preventDefault(); return; }
    if (target) { e.preventDefault(); target.focus(); }
  });

  /* ---------- Dropdown menus ---------- */
  function closeMenus(except) {
    $$('.au-dropdown[data-open="true"]').forEach(function (d) {
      if (d === except) return;
      d.removeAttribute("data-open");
      var menu = $(".au-menu", d), trigger = $("[aria-haspopup]", d);
      if (menu) menu.hidden = true;
      if (trigger) trigger.setAttribute("aria-expanded", "false");
    });
  }
  document.addEventListener("click", function (e) {
    var trigger = e.target.closest('.au-dropdown > [aria-haspopup="menu"]');
    if (trigger) {
      var dd = trigger.parentNode, menu = $(".au-menu", dd);
      var open = dd.getAttribute("data-open") === "true";
      closeMenus(open ? null : dd);
      if (open) { dd.removeAttribute("data-open"); menu.hidden = true; trigger.setAttribute("aria-expanded", "false"); }
      else {
        dd.setAttribute("data-open", "true"); menu.hidden = false; trigger.setAttribute("aria-expanded", "true");
        var first = $('[role^="menuitem"]:not([aria-disabled="true"])', menu);
        if (first) first.focus();
      }
      return;
    }
    var item = e.target.closest('.au-menu [role^="menuitem"]');
    if (item) {
      if (item.getAttribute("aria-disabled") === "true") return;
      var parent = item.closest(".au-dropdown");
      if (item.getAttribute("role") === "menuitemcheckbox") { item.setAttribute("aria-checked", item.getAttribute("aria-checked") === "true" ? "false" : "true"); return; }
      closeMenus();
      var t = parent && $("[aria-haspopup]", parent);
      if (t) t.focus();
      if (item.dataset.sgToast) toast(item.dataset.sgToast);
      return;
    }
    if (!e.target.closest(".au-dropdown")) closeMenus();
  });
  document.addEventListener("keydown", function (e) {
    var menu = e.target.closest(".au-menu");
    if (menu) {
      var items = $$('[role^="menuitem"]:not([aria-disabled="true"])', menu);
      var i = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      else if (e.key === "Home") { e.preventDefault(); items[0].focus(); }
      else if (e.key === "End") { e.preventDefault(); items[items.length - 1].focus(); }
      else if (e.key === "Escape") { var dd = menu.closest(".au-dropdown"); closeMenus(); var tr = dd && $("[aria-haspopup]", dd); if (tr) tr.focus(); }
      else if (e.key === "Tab") closeMenus();
      else if (e.key === "Enter" || e.key === " ") { if (document.activeElement && document.activeElement.getAttribute("role") && document.activeElement.tagName !== "BUTTON") { e.preventDefault(); document.activeElement.click(); } }
      return;
    }
    var trig = e.target.closest('.au-dropdown > [aria-haspopup="menu"]');
    if (trig && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); if (trig.parentNode.getAttribute("data-open") !== "true") trig.click(); }
  });

  /* ---------- Modals and drawers ---------- */
  var opener = null;
  function openOverlay(id, from) {
    var el = document.getElementById(id);
    if (!el) return;
    opener = from || document.activeElement;
    el.hidden = false;
    document.documentElement.style.overflow = "hidden";
    var target = $("[autofocus]", el) || $(FOCUSABLE, $(".au-modal__dialog, .au-drawer__panel, .au-cmdk__panel", el) || el);
    if (target) target.focus();
  }
  function closeOverlay(el) {
    el.hidden = true;
    if (el.hasAttribute("data-sg-clone") && el.parentNode) el.parentNode.removeChild(el);
    document.documentElement.style.overflow = "";
    if (opener && opener.focus) opener.focus();
    opener = null;
  }
  // Opens a live copy of a static preview (modal, drawer) in the page body.
  function openClone(sourceId, from) {
    var source = document.getElementById(sourceId);
    if (!source) return;
    var live = source.cloneNode(true);
    live.removeAttribute("id");
    live.setAttribute("data-sg-live", "");
    live.setAttribute("data-sg-clone", "");
    live.hidden = false;
    live.style.animation = "";
    Array.prototype.forEach.call(live.querySelectorAll("[id]"), function (n) { n.id = n.id + "-live"; });
    Array.prototype.forEach.call(live.querySelectorAll("[for]"), function (n) { n.setAttribute("for", n.getAttribute("for") + "-live"); });
    Array.prototype.forEach.call(live.querySelectorAll("[aria-labelledby], [aria-describedby]"), function (n) {
      ["aria-labelledby", "aria-describedby"].forEach(function (a) { if (n.hasAttribute(a)) n.setAttribute(a, n.getAttribute(a) + "-live"); });
    });
    opener = from || document.activeElement;
    document.body.appendChild(live);
    document.documentElement.style.overflow = "hidden";
    var target = live.querySelector("input, textarea, select") || live.querySelector(FOCUSABLE);
    if (target) target.focus();
  }
  document.addEventListener("click", function (e) {
    var oc = e.target.closest("[data-sg-open-clone]");
    if (oc) { openClone(oc.getAttribute("data-sg-open-clone"), oc); return; }
    var o = e.target.closest("[data-sg-open]");
    if (o) { openOverlay(o.getAttribute("data-sg-open"), o); return; }
    var c = e.target.closest("[data-sg-close]");
    if (c) { var ov = c.closest(".au-modal, .au-drawer, .au-cmdk"); if (ov) closeOverlay(ov); return; }
    if (e.target.classList && (e.target.classList.contains("au-modal") || e.target.classList.contains("au-drawer") || e.target.classList.contains("au-cmdk")) && e.target.hasAttribute("data-sg-live")) closeOverlay(e.target);
  });
  document.addEventListener("keydown", function (e) {
    var ov = $$(".au-modal[data-sg-live]:not([hidden]), .au-drawer[data-sg-live]:not([hidden]), .au-cmdk[data-sg-live]:not([hidden])").pop();
    if (!ov) return;
    if (e.key === "Escape") { e.preventDefault(); closeOverlay(ov); }
    else if (e.key === "Tab" && !ov.classList.contains("au-cmdk")) {
      var f = $$(FOCUSABLE, ov).filter(function (n) { return n.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  // Typing the name to confirm a destructive action.
  document.addEventListener("input", function (e) {
    var input = e.target.closest("[data-sg-confirm-name]");
    if (!input) return;
    var btn = $("[data-sg-confirm-button]", input.closest(".au-modal"));
    if (btn) btn.disabled = input.value.trim() !== input.getAttribute("data-sg-confirm-name");
  });

  /* ---------- Toasts ---------- */
  function toast(message, kind, opts) {
    opts = opts || {};
    var region = document.getElementById("sg-toasts");
    if (!region) return;
    var el = document.createElement("div");
    el.className = "au-toast" + (kind === "error" ? " au-toast--error" : "");
    el.setAttribute("role", kind === "error" ? "alert" : "status");
    var ms = 6000;
    var html = '<div class="au-toast__body"><span class="au-toast__msg"></span></div><div class="au-toast__actions">';
    if (opts.undo !== false && kind !== "error") html += '<button type="button" class="au-toast__action" data-undo>Undo</button>';
    html += '<button type="button" class="au-toast__close" aria-label="Dismiss"></button></div>';
    if (kind !== "error") html += '<span class="au-toast__timer" style="--au-toast-ms:' + ms + 'ms"></span>';
    el.innerHTML = html;
    $(".au-toast__msg", el).textContent = message;
    region.appendChild(el);
    var timer = kind === "error" ? null : setTimeout(remove, ms);
    function remove() { clearTimeout(timer); if (el.parentNode) el.parentNode.removeChild(el); }
    el.addEventListener("click", function (e) {
      if (e.target.closest(".au-toast__close")) remove();
      else if (e.target.closest("[data-undo]")) { remove(); toast("Undone."); }
    });
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-sg-toast]");
    if (t && !t.closest(".au-menu")) toast(t.getAttribute("data-sg-toast"), t.getAttribute("data-sg-toast-kind"));
  });

  /* ---------- Code copy ---------- */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest(".au-code__copy");
    if (!btn) return;
    var pre = $("pre", btn.closest(".au-code"));
    if (!pre) return;
    copy(pre.innerText.replace(/\n$/, ""), function () {
      var label = btn.querySelector("span");
      btn.classList.add("is-copied");
      if (label) label.textContent = "Copied";
      setTimeout(function () { btn.classList.remove("is-copied"); if (label) label.textContent = "Copy"; }, 1600);
    });
  });
  function copy(text, done) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (_) { /* ignore */ }
      document.body.removeChild(ta); done();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }

  /* ---------- JSON viewer, search clear, dropzone ---------- */
  document.addEventListener("click", function (e) {
    var tg = e.target.closest(".au-json__toggle");
    if (tg) {
      var open = tg.getAttribute("aria-expanded") !== "false";
      tg.setAttribute("aria-expanded", open ? "false" : "true");
      var li = tg.closest("li"), ul = li && li.querySelector(":scope > ul"), sum = li && li.querySelector(":scope > .au-json__row .au-json__summary");
      if (ul) ul.hidden = open;
      if (sum) sum.hidden = !open;
      return;
    }
    var clear = e.target.closest(".au-search__clear");
    if (clear) { var input = $(".au-search__input", clear.parentNode); input.value = ""; input.focus(); input.dispatchEvent(new Event("input", { bubbles: true })); }
  });
  document.addEventListener("dragover", function (e) { var z = e.target.closest(".au-dropzone"); if (z) { e.preventDefault(); z.classList.add("is-over"); } });
  document.addEventListener("dragleave", function (e) { var z = e.target.closest(".au-dropzone"); if (z) z.classList.remove("is-over"); });
  document.addEventListener("drop", function (e) { var z = e.target.closest(".au-dropzone"); if (z) { e.preventDefault(); z.classList.remove("is-over"); toast((e.dataTransfer.files.length || 0) + " file(s) received (demo only, nothing is uploaded)."); } });

  /* ---------- Command palette ---------- */
  var palette = null;
  var paletteItems = [];
  function openPalette() {
    if (palette) return;
    var root = document.createElement("div");
    root.className = "au-cmdk";
    root.setAttribute("data-sg-live", "");
    root.innerHTML =
      '<div class="au-cmdk__panel" role="dialog" aria-modal="true" aria-label="Command palette">' +
      '<div class="au-cmdk__bar"><span class="au-cmdk__prompt" aria-hidden="true"></span>' +
      '<input class="au-cmdk__input" role="combobox" aria-expanded="true" aria-controls="sg-cmdk-list" aria-autocomplete="list" placeholder="Jump to a page or run an action" autocomplete="off" spellcheck="false"></div>' +
      '<ul class="au-cmdk__list" id="sg-cmdk-list" role="listbox" aria-label="Results"></ul>' +
      '<div class="au-cmdk__footer"><span><kbd class="au-kbd">&uarr;</kbd><kbd class="au-kbd">&darr;</kbd> navigate</span><span><kbd class="au-kbd">Enter</kbd> open</span><span><kbd class="au-kbd">Esc</kbd> close</span></div></div>';
    document.body.appendChild(root);
    palette = root;
    var input = $(".au-cmdk__input", root), list = $(".au-cmdk__list", root);
    var active = 0, shown = [];
    opener = document.activeElement;
    function render() {
      var q = input.value.trim().toLowerCase();
      shown = paletteItems.filter(function (it) { return !q || (it.title + " " + (it.group || "") + " " + (it.hint || "")).toLowerCase().indexOf(q) >= 0; });
      active = Math.min(active, Math.max(shown.length - 1, 0));
      var html = "", lastGroup = null;
      shown.forEach(function (it, i) {
        if (it.group !== lastGroup) { html += '<li class="au-cmdk__group" role="presentation">' + it.group + "</li>"; lastGroup = it.group; }
        html += '<li class="au-cmdk__item" role="option" id="sg-opt-' + i + '" aria-selected="' + (i === active) + '" data-i="' + i + '"><span class="au-cmdk__item-main"><span class="au-cmdk__item-title">' + it.title + "</span>" + (it.hint ? '<span class="au-cmdk__item-hint">' + it.hint + "</span>" : "") + '</span><span class="au-cmdk__item-end">' + (it.key ? '<kbd class="au-kbd">' + it.key + "</kbd>" : "") + '<span class="au-cmdk__arrow"></span></span></li>';
      });
      if (!shown.length) html = '<li class="au-cmdk__empty" role="presentation">No matches. Try &ldquo;buttons&rdquo; or &ldquo;theme&rdquo;.</li>';
      list.innerHTML = html;
      input.setAttribute("aria-activedescendant", shown.length ? "sg-opt-" + active : "");
      var sel = $('[aria-selected="true"]', list);
      if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: "nearest" });
    }
    function close() { document.removeEventListener("keydown", onKey, true); root.parentNode && root.parentNode.removeChild(root); palette = null; if (opener && opener.focus) opener.focus(); }
    function run(i) { var it = shown[i]; if (!it) return; close(); it.run(); }
    function onKey(e) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); active = Math.min(active + 1, shown.length - 1); render(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); active = Math.max(active - 1, 0); render(); }
      else if (e.key === "Enter") { e.preventDefault(); run(active); }
      else if (e.key === "Tab") { e.preventDefault(); }
    }
    document.addEventListener("keydown", onKey, true);
    input.addEventListener("input", function () { active = 0; render(); });
    list.addEventListener("click", function (e) { var li = e.target.closest("[data-i]"); if (li) run(Number(li.dataset.i)); });
    list.addEventListener("mousemove", function (e) { var li = e.target.closest("[data-i]"); if (li && Number(li.dataset.i) !== active) { active = Number(li.dataset.i); render(); } });
    root.addEventListener("mousedown", function (e) { if (e.target === root) close(); });
    render();
    input.focus();
  }
  document.addEventListener("keydown", function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openPalette(); }
    else if (!typing && e.key === "/" && !e.ctrlKey && !e.metaKey) { var s = $("[data-sg-search]"); if (s) { e.preventDefault(); s.focus(); } else { e.preventDefault(); openPalette(); } }
    else if (!typing && e.key === "?" ) { var m = document.getElementById("sg-shortcuts"); if (m) { e.preventDefault(); openOverlay("sg-shortcuts"); } }
  });
  document.addEventListener("click", function (e) { if (e.target.closest("[data-sg-open-palette]")) openPalette(); });

  window.SgBehaviors = {
    toast: toast,
    openPalette: openPalette,
    setPaletteItems: function (items) { paletteItems = items; },
    openOverlay: openOverlay,
    copy: copy,
  };
})();
