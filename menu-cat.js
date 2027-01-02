/* v114: owner can add, rename, and reorder menu categories in Menu & Harga */
(function () {
  function tx(key, fb) {
    try { if (typeof t === "function") { var v = t(key); if (v && v !== key) return v; } } catch (e) {}
    return fb;
  }
  function isOwnerPage() {
    try {
      if (document.getElementById("view-menu")) return true;
      var p = (location.pathname || "").toLowerCase();
      return p.indexOf("owner") >= 0;
    } catch (e) { return false; }
  }
  function ensureCatList() {
    return (S().categories || []).map(function (c) { return Object.assign({}, c); });
  }
  function buildSelect(m) {
    var cur = String(m.category || "set");
    var ids = ensureCatList().map(function (c) { return c.id; }).filter(function (id) { return id && id !== "semua"; });
    if (ids.indexOf(cur) < 0) ids.push(cur);
    var opts = ids.map(function (id) {
      return '<option value="' + escapeHtml(id) + '"' + (id === cur ? " selected" : "") + ">" + escapeHtml(categoryLabel(id)) + "</option>";
    }).join("");
    return '<select class="field" id="emCat">' + opts +
      '<option value="__new__">' + escapeHtml(tx("addCategoryNew", "+ Tambah kategori baru")) + "</option></select>" +
      '<div id="emCatNewWrap" style="display:none;margin-top:6px">' +
      '<label for="emCatNew">' + escapeHtml(tx("addCategoryName", "Nama kategori baru")) + "</label>" +
      '<input class="field" id="emCatNew" type="text" maxlength="40" placeholder="' + escapeHtml(tx("addCategoryPlaceholder", "cth: Western")) + '" />' +
      "</div>" +
      '<div id="emCatEditWrap" style="margin-top:6px">' +
      '<label for="emCatEdit">' + escapeHtml(tx("editCategoryName", "Edit nama kategori")) + "</label>" +
      '<input class="field" id="emCatEdit" type="text" maxlength="40" value="' + escapeHtml(categoryLabel(cur)) + '" />' +
      '<p class="hint">' + escapeHtml(tx("editCategoryHint", "Tukar nama paparan. Item sedia ada kekal dalam kategori ni.")) + "</p>" +
      "</div>";
  }
  function installSelect() {
    window.menuCategorySelect = function (m) { return buildSelect(m); };
    window.menuCategorySelect.__catPatched = true;
  }
  installSelect();
  setInterval(function () {
    if (typeof window.menuCategorySelect !== "function" || !window.menuCategorySelect.__catPatched) installSelect();
  }, 300);

  function headingHtml(cat) {
    var id = String(cat == null ? "" : cat);
    var label = (typeof categoryLabel === "function") ? categoryLabel(id) : id;
    var order = (typeof menuCategoryOrder === "function") ? menuCategoryOrder((typeof S === "function" ? S().menu : null) || []) : [];
    var ix = order.indexOf(id);
    var upDis = ix <= 0 ? " disabled" : "";
    var downDis = (ix < 0 || ix >= order.length - 1) ? " disabled" : "";
    return '<div class="group-h cat-ord" data-cat="' + escapeHtml(id) + '">' +
      '<span class="cat-ord-label">' + escapeHtml(label) + "</span>" +
      '<span class="mh-ord cat-ord-btns" style="display:inline-flex;gap:4px;margin-left:8px;vertical-align:middle">' +
      '<button type="button" data-move-cat="' + escapeHtml(id) + '" data-d="-1" aria-label="' + escapeHtml(tx("menuUp", "Naik")) + '" title="' + escapeHtml(tx("menuUp", "Naik")) + '"' + upDis + ">▲</button>' +
      '<button type="button" data-move-cat="' + escapeHtml(id) + '" data-d="1" aria-label="' + escapeHtml(tx("menuDown", "Turun")) + '" title="' + escapeHtml(tx("menuDown", "Turun")) + '"' + downDis + ">▼</button>' +
      "</span></div>";
  }

  /* Owner Menu & Harga: category heading with ▲▼ (customer menu stays plain). */
  function installHeading() {
    if (typeof window.categoryHeadingHtml !== "function") return;
    if (window.categoryHeadingHtml.__catOrdPatched) return;
    var orig = window.categoryHeadingHtml;
    window.categoryHeadingHtml = function (cat) {
      if (!isOwnerPage()) return orig(cat);
      return headingHtml(cat);
    };
    window.categoryHeadingHtml.__catOrdPatched = true;
  }
  installHeading();
  setInterval(installHeading, 400);

  /* Backup: inject buttons onto plain .group-h in #view-menu if heading patch missed. */
  function enhancePlainHeadings() {
    var root = document.getElementById("view-menu");
    if (!root || root.classList.contains("hidden")) return;
    var order = (typeof menuCategoryOrder === "function") ? menuCategoryOrder((typeof S === "function" ? S().menu : null) || []) : [];
    var heads = root.querySelectorAll(".group-h");
    if (!heads.length || !order.length) return;
    var hi = 0;
    for (var i = 0; i < heads.length; i++) {
      var el = heads[i];
      if (el.querySelector("[data-move-cat]")) continue;
      if (el.getAttribute("data-group")) continue;
      var cat = order[hi];
      if (!cat) break;
      hi++;
      var label = (typeof categoryLabel === "function") ? categoryLabel(cat) : cat;
      var ix = order.indexOf(cat);
      var upDis = ix <= 0 ? " disabled" : "";
      var downDis = (ix < 0 || ix >= order.length - 1) ? " disabled" : "";
      el.setAttribute("data-cat", cat);
      el.classList.add("cat-ord");
      el.innerHTML = '<span class="cat-ord-label">' + escapeHtml(label) + "</span>" +
        '<span class="mh-ord cat-ord-btns" style="display:inline-flex;gap:4px;margin-left:8px;vertical-align:middle">' +
        '<button type="button" data-move-cat="' + escapeHtml(cat) + '" data-d="-1"' + upDis + ">▲</button>' +
        '<button type="button" data-move-cat="' + escapeHtml(cat) + '" data-d="1"' + downDis + ">▼</button></span>";
    }
  }
  setInterval(enhancePlainHeadings, 600);

  function moveCategory(catId, dir) {
    var menu = (typeof S === "function" ? S().menu : null) || [];
    var order = (typeof menuCategoryOrder === "function") ? menuCategoryOrder(menu).slice() : [];
    var id = String(catId || "");
    var i = order.indexOf(id);
    if (i < 0) return;
    var j = i + (Number(dir) < 0 ? -1 : 1);
    if (j < 0 || j >= order.length) return;
    var tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
    var existing = ensureCatList();
    var byId = {};
    existing.forEach(function (c) { if (c && c.id) byId[c.id] = c; });
    var next = [];
    if (byId.semua) next.push(byId.semua);
    order.forEach(function (cid) {
      if (!cid || cid === "semua") return;
      next.push(byId[cid] || { id: cid, name: (typeof categoryLabel === "function" ? categoryLabel(cid) : cid), emoji: "🍽️" });
    });
    existing.forEach(function (c) {
      if (c && c.id && c.id !== "semua" && order.indexOf(c.id) < 0) next.push(c);
    });
    if (typeof saveSettings === "function") saveSettings({ categories: next });
    if (typeof renderMenuPage === "function") renderMenuPage();
  }

  window.bindMenuCategoryUI = function () {
    var sel = document.getElementById("emCat");
    if (!sel || sel.getAttribute("data-bound") === "1") return;
    sel.setAttribute("data-bound", "1");
    var sync = function () {
      var isNew = sel.value === "__new__";
      var nw = document.getElementById("emCatNewWrap");
      var ew = document.getElementById("emCatEditWrap");
      if (nw) nw.style.display = isNew ? "" : "none";
      if (ew) ew.style.display = isNew ? "none" : "";
      if (!isNew) {
        var ed = document.getElementById("emCatEdit");
        if (ed) ed.value = categoryLabel(sel.value);
      }
    };
    sel.addEventListener("change", sync);
    sync();
  };

  window.resolveMenuCategory = function () {
    var sel = document.getElementById("emCat");
    if (!sel) return { id: "set", categories: null };
    var cats = ensureCatList();
    var ensure = function (id, name) {
      if (!id || id === "semua") return id;
      var ix = cats.findIndex(function (c) { return c && c.id === id; });
      if (ix < 0) cats.push({ id: id, name: name || id, emoji: "🍽️" });
      else if (name) cats[ix] = Object.assign({}, cats[ix], { name: name });
      return id;
    };
    if (sel.value === "__new__") {
      var raw = (document.getElementById("emCatNew") || {}).value || "";
      var name = String(raw).trim();
      if (!name) return { error: "errCategoryName" };
      var id = name.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 24) || "cat";
      var used = {};
      cats.forEach(function (c) { if (c && c.id) used[c.id] = true; });
      var k = id, n = 2;
      while (used[k]) k = id + (n++);
      ensure(k, name);
      return { id: k, categories: cats };
    }
    var cid = sel.value || "set";
    var edit = ((document.getElementById("emCatEdit") || {}).value || "").trim();
    if (edit && edit !== categoryLabel(cid)) ensure(cid, edit);
    else ensure(cid);
    return { id: cid, categories: cats };
  };

  document.addEventListener("click", function (e) {
    var mv = e.target && e.target.closest && e.target.closest("[data-move-cat]");
    if (mv) {
      e.preventDefault();
      e.stopPropagation();
      moveCategory(mv.getAttribute("data-move-cat"), mv.getAttribute("data-d"));
      return;
    }
    var sm = e.target && e.target.closest && e.target.closest("[data-save-menu]");
    if (!sm) return;
    var res = window.resolveMenuCategory();
    if (res.error) {
      e.stopImmediatePropagation();
      e.preventDefault();
      if (typeof showAppToast === "function") showAppToast(tx("errCategoryName", "Sila isi nama kategori."), 3000);
      var inp = document.getElementById("emCatNew");
      if (inp) inp.focus();
      return;
    }
    var sel = document.getElementById("emCat");
    if (sel && sel.value !== res.id) {
      var found = false;
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === res.id) { found = true; break; }
      }
      if (!found) {
        var opt = document.createElement("option");
        opt.value = res.id;
        opt.textContent = res.id;
        sel.appendChild(opt);
      }
      sel.value = res.id;
    }
    window.__pendingCategories = res.categories || null;
  }, true);

  function wrapSaveSettings() {
    if (typeof window.saveSettings !== "function" || window.saveSettings.__catWrapped) return;
    var _saveSettings = window.saveSettings;
    window.saveSettings = function (partial) {
      if (window.__pendingCategories) {
        partial = Object.assign({}, partial || {}, { categories: window.__pendingCategories });
        window.__pendingCategories = null;
      }
      return _saveSettings(partial);
    };
    window.saveSettings.__catWrapped = true;
  }
  wrapSaveSettings();
  setInterval(wrapSaveSettings, 500);

  var _obs = new MutationObserver(function () {
    if (document.getElementById("emCat")) window.bindMenuCategoryUI();
    enhancePlainHeadings();
  });
  if (document.documentElement) _obs.observe(document.documentElement, { childList: true, subtree: true });
})();
