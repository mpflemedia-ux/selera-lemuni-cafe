/* v112: owner can add & rename menu categories in Menu & Harga */
(function () {
  function tx(key, fb) {
    try { if (typeof t === "function") { var v = t(key); if (v && v !== key) return v; } } catch (e) {}
    return fb;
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
  });
  if (document.documentElement) _obs.observe(document.documentElement, { childList: true, subtree: true });
})();
