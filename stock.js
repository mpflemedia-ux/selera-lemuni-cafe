/* Stok (owner only): kiraan malam. v104: Perlu beli + Tetapan tabs removed from the UI;
   item list / units still come from slc_stock_items (read only here).
   Live: Supabase slc_stock_items / slc_menu_recipes / slc_stock_counts (RLS owner).
   No backend (local mode): localStorage, seeded like the SQL migration.
   No notifications or badges. */

Object.assign(I18N.ms, {
  stock: "Stok",
  stkCountDate: "Tarikh kiraan",
  stkCountFor: "Kiraan {a} → untuk masak {b}",
  stkHintPrev: "Diisi dengan kiraan lepas ({d}). Ubah yang berubah sahaja, kemudian Simpan.",
  stkHintSaved: "Kiraan tarikh ini dah disimpan ({t}). Simpan semula untuk kemas kini.",
  stkHintFirst: "Belum ada kiraan. Isi semua bahan, kemudian Simpan.",
  stkSave: "Simpan kiraan",
  stkSaveHint: "Simpan semula pada tarikh sama = kemas kini kiraan tarikh itu.",
  stkSaved: "Kiraan disimpan",
  stkChanged: "diubah",
  stkLast: "lepas: {n}",
  stkMinus: "Kurang 1",
  stkPlus: "Tambah 1",
  stkEmptyItems: "Tiada bahan aktif.",
  stkLoadFail: "Stok tak dapat dimuatkan.",
  stkRetry: "Cuba lagi",
});
Object.assign(I18N.en, {
  stock: "Stock",
  stkCountDate: "Count date",
  stkCountFor: "Count {a} → cooking {b}",
  stkHintPrev: "Prefilled with the last count ({d}). Change only what changed, then Save.",
  stkHintSaved: "A count for this date is saved ({t}). Save again to update it.",
  stkHintFirst: "No count yet. Fill in every item, then Save.",
  stkSave: "Save count",
  stkSaveHint: "Saving again on the same date updates that date's count.",
  stkSaved: "Count saved",
  stkChanged: "changed",
  stkLast: "last: {n}",
  stkMinus: "Minus 1",
  stkPlus: "Plus 1",
  stkEmptyItems: "No active ingredients.",
  stkLoadFail: "Stock could not be loaded.",
  stkRetry: "Try again",
});

if (typeof ICONS !== "undefined" && !ICONS.box) ICONS.box = '<path d="M4 8l8-4 8 4v8l-8 4-8-4V8z"/><path d="M4 8l8 4 8-4M12 12v8"/>';

const STOCK_LOCAL_KEY = "slc-stock";
const STOCK_DAY_START_HOUR = 6;
/* Same seed as sql/stock/2026-12-06_stock.sql (local mode only). */
const STOCK_SEED_ITEMS = [
  ["ayam", "Ayam", "Chicken", "ketul", null, null], ["cb", "Chicken Breast (CB)", "Chicken Breast (CB)", "keping", null, null],
  ["siakap", "Ikan Siakap", "Barramundi", "ekor", null, null], ["tenggiri", "Ikan Tenggiri", "Spanish Mackerel", "ketul", null, null],
  ["merah", "Ikan Merah", "Red Snapper", "ketul", null, null], ["salmon", "Salmon", "Salmon", "keping", null, null],
  ["oren", "Buah Oren", "Orange", "biji", null, null], ["limau", "Limau", "Lime", "biji", "hiris", 5], ["lemon", "Lemon", "Lemon", "biji", "hiris", 5]
];
const STOCK_SEED_RULES = [
  ["menu", "SLC-SET-01", "ayam", 1], ["menu", "SLC-SET-01", "oren", 1], ["menu", "SLC-SET-02", "siakap", 1], ["menu", "SLC-SET-02", "oren", 1],
  ["menu", "SLC-SET-03", "tenggiri", 1], ["menu", "SLC-SET-03", "oren", 1], ["menu", "SLC-SET-04", "merah", 1], ["menu", "SLC-SET-04", "oren", 1],
  ["menu", "SLC-SET-05", "salmon", 1], ["menu", "SLC-SET-05", "oren", 1], ["menu", "SLC-GRILL-01", "cb", 1], ["menu", "SLC-GRILL-01", "oren", 1],
  ["menu", "SLC-GRILL-02", "salmon", 1], ["menu", "SLC-GRILL-02", "oren", 1], ["menu", "SLC-ITEM-05", "oren", 1],
  ["menu", "SLC-LAUK-01", "ayam", 1], ["menu", "SLC-LAUK-02", "siakap", 1], ["menu", "SLC-LAUK-03", "tenggiri", 1],
  ["menu", "SLC-LAUK-05", "merah", 1], ["menu", "SLC-ITEM-01", "salmon", 1], ["menu", "SLC-ADD-05", "oren", 1],
  ["cook", "Stim Limau", "limau", 2], ["cook", "Stim Lemon", "lemon", 2]
];

function stockUuid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}
function stockSeedLocal() {
  const items = STOCK_SEED_ITEMS.map((r, i) => ({ id: stockUuid(), code: r[0], name_bm: r[1], name_en: r[2], unit: r[3], use_unit: r[4], per_unit: r[5],
    safety_qty: 0, sort_order: i + 1, active: true, deleted_at: null }));
  const byCode = {};
  items.forEach((it) => { byCode[it.code] = it; });
  const recipes = STOCK_SEED_RULES.map((r) => ({ id: stockUuid(), rule_type: r[0], menu_code: r[0] === "menu" ? r[1] : null,
    cook_option: r[0] === "cook" ? r[1] : null, item_id: byCode[r[2]].id, qty: r[3], deleted_at: null }));
  return { items: items, recipes: recipes, counts: [] };
}

/* ---------- Pure calculation ---------- */
/* A count saved before 06:00 belongs to the previous night. */
function stockCountDateFor(now) {
  const p = klParts(now || new Date());
  const iso = isoFromYmd(p.year, p.month, p.day);
  return p.hour < STOCK_DAY_START_HOUR ? addDaysISO(iso, -1) : iso;
}
/* Next open day after the count date: skips Sat/Sun (isClosedDay) and blockedDates. Friday night -> Monday. */
function stockNextCookDay(countDate) {
  let d = addDaysISO(countDate, 1);
  for (let i = 0; i < 60; i++) {
    if (!isClosedDay(d) && !isBlockedDate(d)) return d;
    d = addDaysISO(d, 1);
  }
  return d;
}
/* Sum raw use-unit quantities for the whole day first, then convert once (never per order). */
function stockToCountUnit(item, raw) {
  const r = Math.round((Number(raw) || 0) * 1000) / 1000;
  const per = Number(item && item.per_unit);
  const v = (item && item.use_unit && per > 0) ? Math.ceil(r / per - 1e-9) : Math.ceil(r - 1e-9);
  return Math.max(0, v) || 0;
}
function stockNorm(s) { return String(s == null ? "" : s).trim().toLowerCase().replace(/\s+/g, " "); }
function stockCookMatches(cook, opt) {
  const c = stockNorm(cook), o = stockNorm(opt);
  return !!o && (c === o || c.slice(-(o.length + 1)) === " " + o);
}
function stockOrderDates(o) {
  if (typeof orderDates === "function") return orderDates(o);
  if (o.mode === "package") return (o.days || []).map((d) => d && d.date).filter(Boolean);
  return o.date ? [o.date] : [];
}
function stockLineCode(l) {
  if (l && l.code) return String(l.code);
  const it = (typeof catalogItemForLine === "function") ? catalogItemForLine(l) : null;
  return it && it.code ? String(it.code) : "";
}
function stockLineCook(l) {
  return (l && l.opts && typeof l.opts === "object") ? l.opts.cook : "";
}
function stockActiveItems(items) {
  return (items || []).filter((i) => i && !i.deleted_at && i.active !== false)
    .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
}
/* Orders counted = same statuses as Senarai Masak (isCookable: payment_confirmed .. done; not awaiting_*, not cancelled),
   on every date of the order (package = each day). Each line counted once: qty x recipe qty, + cooking-style rules. */
function stockDemand(cookDate, orders, items, recipes) {
  const act = stockActiveItems(items);
  const byId = {}, byCode = {}, raw = {};
  act.forEach((i) => { byId[String(i.id)] = i; if (i.code) byCode[String(i.code).toLowerCase()] = i; raw[String(i.id)] = 0; });
  const menuR = {}, cookR = [];
  (recipes || []).filter((r) => r && !r.deleted_at && byId[String(r.item_id)] && Number(r.qty) > 0).forEach((r) => {
    if (r.rule_type === "menu") (menuR[r.menu_code] = menuR[r.menu_code] || []).push(r);
    else if (r.rule_type === "cook") cookR.push(r);
  });
  const add = (id, q) => { raw[String(id)] += q; };
  const cookAdd = (cook, q) => { if (cook) cookR.forEach((r) => { if (stockCookMatches(cook, r.cook_option)) add(r.item_id, Number(r.qty) * q); }); };
  const list = (orders || []).filter((o) => o && isCookable(o) && stockOrderDates(o).indexOf(cookDate) >= 0);
  list.forEach((o) => {
    if (o.mode === "package") {
      (o.days || []).filter((d) => d && d.date === cookDate).forEach((d) => (d.dishes || []).forEach((x) => {
        const it = byCode[String((x && (x.protein || x.id)) || "").toLowerCase()];
        if (it) add(it.id, 1);
        cookAdd(x && x.cook, 1);
      }));
      return;
    }
    (o.items || []).forEach((l) => {
      const q = Number(l && l.qty) || 0;
      if (!q) return;
      (menuR[stockLineCode(l)] || []).forEach((r) => add(r.item_id, Number(r.qty) * q));
      cookAdd(stockLineCook(l), q);
    });
  });
  return { orders: list.length, rows: act.map((i) => ({ item: i, raw: Math.round(raw[String(i.id)] * 1000) / 1000, need: stockToCountUnit(i, raw[String(i.id)]) })) };
}
function stockCountDates(counts) {
  const seen = {};
  (counts || []).forEach((c) => { if (c && !c.deleted_at && c.count_date) seen[c.count_date] = 1; });
  return Object.keys(seen).sort().reverse();
}
function stockCountAt(counts, date) {
  const map = {};
  let at = "", found = false;
  (counts || []).forEach((c) => {
    if (!c || c.deleted_at || c.count_date !== date) return;
    found = true;
    map[String(c.item_id)] = Number(c.qty) || 0;
    const ts = c.updated_at || c.created_at || "";
    if (ts > at) at = ts;
  });
  return found ? { date: date, map: map, at: at } : null;
}
function stockLastCount(counts) {
  const ds = stockCountDates(counts);
  return ds.length ? stockCountAt(counts, ds[0]) : null;
}
/* Perlu beli: cook day comes from the LAST saved count date, not from the clock. */
function stockPlan(orders, st, now) {
  const last = stockLastCount(st.counts);
  const countDate = last ? last.date : stockCountDateFor(now);
  const cookDate = stockNextCookDay(countDate);
  const d = stockDemand(cookDate, orders, st.items, st.recipes);
  const rows = d.rows.map((r) => {
    const have = last ? (Number(last.map[String(r.item.id)]) || 0) : 0;
    const safe = Number(r.item.safety_qty) || 0;
    const buy = Math.max(0, Math.ceil(r.need + safe - have - 1e-9));
    return Object.assign({}, r, { have: have, safe: safe, buy: buy, status: buy === 0 ? "ok" : (have < r.need ? "short" : "safe") });
  });
  return { countDate: countDate, cookDate: cookDate, last: last, orders: d.orders, rows: rows,
    toBuy: rows.filter((r) => r.buy > 0).length, stale: cookDate < todayISO(now) };
}

/* ---------- Data ---------- */
const StockAPI = {
  st: { items: [], recipes: [], counts: [] },
  loaded: false,
  loading: null,
  err: "",
  errAt: 0,
  live: function () { return !!(DataAPI.live && DataAPI.live() && DataAPI.getSession && DataAPI.getSession()); },
  tid: function () { return CONFIG.mcoreTenantId; },
  sb: function () { return DataAPI.client(); },
  _readLocal: function () {
    try {
      const o = JSON.parse(localStorage.getItem(STOCK_LOCAL_KEY) || "null");
      if (o && Array.isArray(o.items) && Array.isArray(o.recipes) && Array.isArray(o.counts)) return o;
    } catch (e) {}
    const seed = stockSeedLocal();
    StockAPI._writeLocal(seed);
    return seed;
  },
  _writeLocal: function (o) { try { localStorage.setItem(STOCK_LOCAL_KEY, JSON.stringify(o)); } catch (e) {} },
  load: function (force) {
    if (StockAPI.loading) return StockAPI.loading;
    if (StockAPI.loaded && !force) return Promise.resolve(StockAPI.st);
    StockAPI.loading = (async () => {
      try {
        if (StockAPI.live()) {
          const sb = StockAPI.sb(), tid = StockAPI.tid();
          const res = await Promise.all([
            sb.from("slc_stock_items").select("*").eq("tenant_id", tid).is("deleted_at", null).order("sort_order", { ascending: true }).order("created_at", { ascending: true }),
            sb.from("slc_menu_recipes").select("*").eq("tenant_id", tid).is("deleted_at", null),
            sb.from("slc_stock_counts").select("*").eq("tenant_id", tid).is("deleted_at", null).order("count_date", { ascending: false }).limit(500)
          ]);
          const e = res[0].error || res[1].error || res[2].error;
          if (e) throw e;
          StockAPI.st = { items: res[0].data || [], recipes: res[1].data || [], counts: res[2].data || [] };
        } else {
          StockAPI.st = StockAPI._readLocal();
        }
        StockAPI.loaded = true;
        StockAPI.err = "";
        return StockAPI.st;
      } catch (e) {
        StockAPI.err = (e && e.message) || "Error";
        StockAPI.errAt = Date.now();
        throw e;
      } finally {
        StockAPI.loading = null;
      }
    })();
    return StockAPI.loading;
  },
  saveCount: async function (date, map) {
    const items = stockActiveItems(StockAPI.st.items);
    const rows = items.map((i) => ({ tenant_id: StockAPI.tid(), count_date: date, item_id: i.id,
      qty: Math.max(0, Math.round(Number(map[String(i.id)]) || 0)), deleted_at: null }));
    if (!rows.length) return;
    if (StockAPI.live()) {
      const { error } = await StockAPI.sb().from("slc_stock_counts").upsert(rows, { onConflict: "tenant_id,count_date,item_id" });
      if (error) throw error;
      await StockAPI.load(true);
    } else {
      const o = StockAPI._readLocal();
      const now = new Date().toISOString();
      rows.forEach((r) => {
        const hit = o.counts.find((c) => c.count_date === r.count_date && String(c.item_id) === String(r.item_id));
        if (hit) { hit.qty = r.qty; hit.deleted_at = null; hit.updated_at = now; }
        else o.counts.push({ id: stockUuid(), count_date: r.count_date, item_id: r.item_id, qty: r.qty, deleted_at: null, created_at: now, updated_at: now });
      });
      StockAPI._writeLocal(o);
      StockAPI.st = o;
    }
  }
};

/* ---------- UI ---------- */
const StockUI = {
  countDate: "",
  draft: null,
  dirty: false,
  lastSync: 0
};
function stockUiBusy() { return !!StockUI.dirty; }
function stockName(i) {
  if (!i) return "";
  return (typeof getLang === "function" && getLang() === "en" && i.name_en) ? i.name_en : i.name_bm;
}
function stockTime(ts) {
  if (!ts) return "";
  const p = klParts(new Date(ts));
  const h = p.hour % 12 || 12;
  return pad2(p.day) + "/" + pad2(p.month) + ", " + h + ":" + pad2(p.minute) + " " + (p.hour < 12 ? "AM" : "PM");
}
function stockDayLabel(iso) {
  if (!iso) return "";
  return formatDateMy(iso);
}


function stockCountHtml() {
  const st = StockAPI.st;
  const items = stockActiveItems(st.items);
  const date = StockUI.countDate || stockCountDateFor();
  StockUI.countDate = date;
  const saved = stockCountAt(st.counts, date);
  const prevDate = stockCountDates(st.counts).filter((d) => d < date)[0] || "";
  const prev = prevDate ? stockCountAt(st.counts, prevDate) : null;
  const base = saved || prev;
  if (!StockUI.draft || StockUI.draft.date !== date) {
    const map = {};
    items.forEach((i) => { map[String(i.id)] = base ? (Number(base.map[String(i.id)]) || 0) : 0; });
    StockUI.draft = { date: date, map: map };
    StockUI.dirty = false;
  }
  const hint = saved ? t("stkHintSaved", { t: stockTime(saved.at) })
    : (prev ? t("stkHintPrev", { d: stockDayLabel(prev.date) }) : t("stkHintFirst"));
  const rows = items.map((i) => {
    const id = String(i.id);
    const v = Number(StockUI.draft.map[id]) || 0;
    const was = base ? (Number(base.map[id]) || 0) : null;
    const ch = was != null && v !== was;
    return '<div class="card cnt-row' + (ch ? " changed" : "") + '" data-stk-row="' + escapeHtml(id) + '"><div class="nm"><strong>' + escapeHtml(stockName(i)) + "</strong>" +
      '<span class="hint">' + escapeHtml(i.unit) + (ch ? ' · <b class="stk-ch">' + escapeHtml(t("stkChanged")) + "</b>" : "") +
      (was != null ? " · " + escapeHtml(t("stkLast", { n: was })) : "") + "</span></div>" +
      '<div class="big-step"><button type="button" data-stk-step="' + escapeHtml(id) + '" data-d="-1" aria-label="' + escapeHtml(t("stkMinus") + " " + stockName(i)) + '">−</button>' +
      '<input type="number" inputmode="numeric" pattern="[0-9]*" min="0" step="1" data-stk-cnt="' + escapeHtml(id) + '" value="' + v + '" aria-label="' + escapeHtml(stockName(i) + " (" + i.unit + ")") + '" />' +
      '<button type="button" class="plus" data-stk-step="' + escapeHtml(id) + '" data-d="1" aria-label="' + escapeHtml(t("stkPlus") + " " + stockName(i)) + '">+</button></div></div>';
  }).join("");
  return '<div class="stk-head"><label for="stkDate">' + escapeHtml(t("stkCountDate")) + "</label>" +
    '<input class="field" id="stkDate" type="date" data-stk-date value="' + escapeHtml(date) + '" />' +
    '<p class="hint stk-for">' + escapeHtml(t("stkCountFor", { a: stockDayLabel(date), b: stockDayLabel(stockNextCookDay(date)) })) + "</p>" +
    '<p class="hint">' + escapeHtml(hint) + "</p></div>" +
    (items.length ? '<div class="stk-list stk-cnt-list">' + rows + "</div>" +
      '<div class="stk-save"><button type="button" class="btn-primary" data-stk-save-count>' + escapeHtml(t("stkSave")) + "</button>" +
      '<p class="hint">' + escapeHtml(t("stkSaveHint")) + "</p></div>"
      : '<p class="hint stk-pad">' + escapeHtml(t("stkEmptyItems")) + "</p>");
}


/* Orders + stock data refresh while the Stok page is open (opening it, or the app coming back). */
function stockSync(force) {
  const now = Date.now();
  if (!force && now - StockUI.lastSync < 60000) return;
  StockUI.lastSync = now;
  Promise.all([
    DataAPI.refreshOrders ? DataAPI.refreshOrders().catch(() => null) : null,
    StockAPI.load(true).catch(() => null)
  ]).then(() => {
    if (typeof view !== "undefined" && view === "stok" && typeof ownerRerenderSafe === "function") ownerRerenderSafe();
    else if (typeof renderDrawer === "function") renderDrawer();
  });
}

async function renderStok() {
  const el = document.getElementById("view-stok");
  if (!el) return;
  if (!StockAPI.loaded) {
    el.innerHTML = '<p class="hint stk-pad">' + escapeHtml(t("expLoading")) + "</p>";
    try { await StockAPI.load(); } catch (e) {
      el.innerHTML = '<div class="hint-banner">' + escapeHtml(t("stkLoadFail")) + " " + escapeHtml(StockAPI.err) +
        '<div class="stk-actions"><button type="button" class="btn-ghost" data-stk-retry>' + escapeHtml(t("stkRetry")) + "</button></div></div>";
      return;
    }
    if (typeof view !== "undefined" && view !== "stok") return;
    StockUI.lastSync = Date.now();
  } else {
    stockSync(false);
  }
  /* v104: only Kiraan malam remains (Perlu beli + Tetapan tabs removed). */
  el.innerHTML = '<div class="stk-body" data-stk-pane="kiraan">' + stockCountHtml() + "</div>";
  if (typeof renderDrawer === "function") renderDrawer();
}

function stockErr(e) {
  if (typeof ownerActionError === "function") ownerActionError(e);
  else showAppToast((e && e.message) || "Error", 3500);
}
function bindStockUi() {
  const el = document.getElementById("view-stok");
  if (!el || el.__stkBound) return;
  el.__stkBound = true;
  el.addEventListener("input", (e) => {
    const c = e.target.closest("[data-stk-cnt]");
    if (c && StockUI.draft) {
      const v = Math.max(0, Math.round(Number(c.value) || 0));
      StockUI.draft.map[c.getAttribute("data-stk-cnt")] = v;
      StockUI.dirty = true;
      return;
    }
  });
  el.addEventListener("change", (e) => {
    const d = e.target.closest("[data-stk-date]");
    if (d) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(d.value)) { StockUI.countDate = d.value; StockUI.draft = null; StockUI.dirty = false; renderStok(); }
      return;
    }
    const c = e.target.closest("[data-stk-cnt]");
    if (c) { c.value = Math.max(0, Math.round(Number(c.value) || 0)); return; }
  });
  el.addEventListener("click", async (e) => {
    const b = (sel) => e.target.closest(sel);
    let x;
    if ((x = b("[data-stk-retry]"))) { StockAPI.err = ""; renderStok(); return; }
    if ((x = b("[data-stk-step]"))) {
      const id = x.getAttribute("data-stk-step");
      const inp = el.querySelector('[data-stk-cnt="' + id + '"]');
      if (!inp || !StockUI.draft) return;
      const v = Math.max(0, (Math.round(Number(inp.value) || 0)) + Number(x.getAttribute("data-d")));
      inp.value = v;
      StockUI.draft.map[id] = v;
      StockUI.dirty = true;
      const row = x.closest(".cnt-row");
      if (row) row.classList.add("changed");
      return;
    }
    if ((x = b("[data-stk-save-count]"))) {
      if (!StockUI.draft) return;
      x.disabled = true;
      try {
        await StockAPI.saveCount(StockUI.draft.date, StockUI.draft.map);
        StockUI.dirty = false;
        StockUI.draft = null;
        showAppToast(t("stkSaved"), 2500);
        renderStok();
      } catch (err) { x.disabled = false; stockErr(err); }
      return;
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && typeof view !== "undefined" && view === "stok") stockSync(true);
  });
}
