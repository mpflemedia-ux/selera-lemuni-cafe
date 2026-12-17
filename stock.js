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
  stkRemind: "Belum simpan kiraan malam ini",
  stkHistory: "Sejarah",
  stkBackCount: "Kembali ke kiraan",
  stkHistEmpty: "Belum ada kiraan disimpan.",
  stkOut: "habis",
  stkSavedAt: "Disimpan {t}",
  stkCookLine: "Untuk masak: {b}",
  stkSamePrev: "Sama macam semalam",
  stkSameDone: "Diisi sama macam kiraan {d}",
  stkOutBtn: "Habis",
  stkShareWa: "Kongsi ke WhatsApp",
  stkConfirmTitle: "Semak kiraan sebelum simpan",
  stkConfirmVsSaved: "Dibanding dengan kiraan yang dah disimpan untuk tarikh ini.",
  stkConfirmVsPrev: "Dibanding dengan kiraan lepas ({d}).",
  stkConfirmNone: "Tiada perubahan. Semua sama macam kiraan sebelum ini.",
  stkConfirmSame: "{n} bahan lain tiada perubahan.",
  stkBigChange: "Berubah banyak",
  stkJumpNote: "Ada nombor yang berubah banyak. Semak sekali lagi sebelum simpan.",
  stkBack: "Kembali",
  stkConfirmSave: "Sahkan simpan",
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
  stkRemind: "Tonight's count not saved yet",
  stkHistory: "History",
  stkBackCount: "Back to count",
  stkHistEmpty: "No saved counts yet.",
  stkOut: "out",
  stkSavedAt: "Saved {t}",
  stkCookLine: "Cooking for: {b}",
  stkSamePrev: "Same as last time",
  stkSameDone: "Filled with the count from {d}",
  stkOutBtn: "Out",
  stkShareWa: "Share to WhatsApp",
  stkConfirmTitle: "Check the count before saving",
  stkConfirmVsSaved: "Compared with the count already saved for this date.",
  stkConfirmVsPrev: "Compared with the last count ({d}).",
  stkConfirmNone: "No changes. Everything is the same as the previous count.",
  stkConfirmSame: "{n} other items unchanged.",
  stkBigChange: "Big change",
  stkJumpNote: "Some numbers changed a lot. Check again before saving.",
  stkBack: "Back",
  stkConfirmSave: "Confirm save",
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
  lastSync: 0,
  mode: "count",
  pending: null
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
      '<span class="hint">' + escapeHtml(stockUnitLabel(i.unit, was != null ? was : v)) + (ch ? ' · <b class="stk-ch">' + escapeHtml(t("stkChanged")) + "</b>" : "") +
      (was != null ? " · " + escapeHtml(t("stkLast", { n: was })) : "") + "</span></div>" +
      '<button type="button" class="stk-out" data-stk-out="' + escapeHtml(id) + '" aria-label="' + escapeHtml(t("stkOutBtn") + " " + stockName(i)) + '"' + (v === 0 ? " disabled" : "") + ">" + escapeHtml(t("stkOutBtn")) + "</button>" +
      '<div class="big-step"><button type="button" data-stk-step="' + escapeHtml(id) + '" data-d="-1" aria-label="' + escapeHtml(t("stkMinus") + " " + stockName(i)) + '">−</button>' +
      '<input type="number" inputmode="numeric" pattern="[0-9]*" min="0" step="1" data-stk-cnt="' + escapeHtml(id) + '" value="' + v + '" aria-label="' + escapeHtml(stockName(i) + " (" + stockUnitLabel(i.unit) + ")") + '" />' +
      '<button type="button" class="plus" data-stk-step="' + escapeHtml(id) + '" data-d="1" aria-label="' + escapeHtml(t("stkPlus") + " " + stockName(i)) + '">+</button></div></div>';
  }).join("");
  const sameBtn = prev ? '<button type="button" class="btn-ghost stk-same" data-stk-same>' + escapeHtml(t("stkSamePrev")) + "</button>" : "";
  return stockReminderHtml(false) +
    '<div class="stk-toolbar"><button type="button" class="btn-ghost stk-hist-btn" data-stk-hist-open>' + escapeHtml(t("stkHistory")) + " ›</button></div>" +
    '<div class="stk-head"><label for="stkDate">' + escapeHtml(t("stkCountDate")) + "</label>" +
    '<input class="field" id="stkDate" type="date" data-stk-date value="' + escapeHtml(date) + '" />' +
    '<p class="hint stk-for">' + escapeHtml(t("stkCountFor", { a: stockDayLabel(date), b: stockDayLabel(stockNextCookDay(date)) })) + "</p>" +
    '<div class="stk-hint-row"><p class="hint">' + escapeHtml(hint) + "</p>" + sameBtn + "</div></div>" +

    (items.length ? '<div class="stk-list stk-cnt-list">' + rows + "</div>" +
      '<div class="stk-save"><button type="button" class="btn-primary" data-stk-save-count>' + escapeHtml(t("stkSave")) + "</button>" +
      (saved ? '<button type="button" class="btn-ghost stk-wa" data-stk-wa="' + escapeHtml(date) + '">' + escapeHtml(t("stkShareWa")) + "</button>" : "") +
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
  const hist = StockUI.mode === "history";
  el.innerHTML = '<div class="stk-body" data-stk-pane="' + (hist ? "history" : "kiraan") + '">' + (hist ? stockHistoryHtml() : stockCountHtml()) + "</div>";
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
      const id = c.getAttribute("data-stk-cnt");
      StockUI.draft.map[id] = v;
      StockUI.dirty = true;
      const ob = el.querySelector('[data-stk-out="' + id + '"]');
      if (ob) ob.disabled = v === 0;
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
    if ((x = b("[data-stk-hist-open]"))) { StockUI.mode = "history"; renderStok(); window.scrollTo(0, 0); return; }
    if ((x = b("[data-stk-hist-back]"))) { StockUI.mode = "count"; renderStok(); window.scrollTo(0, 0); return; }
    if ((x = b("[data-stk-remind]"))) { StockUI.mode = "count"; if (x.getAttribute("data-stk-remind") === "dash") showView("stok"); return; }
    if ((x = b("[data-stk-out]"))) {
      const id = x.getAttribute("data-stk-out");
      const inp = el.querySelector('[data-stk-cnt="' + id + '"]');
      if (!inp || !StockUI.draft) return;
      inp.value = 0;
      StockUI.draft.map[id] = 0;
      StockUI.dirty = true;
      x.disabled = true;
      const row = x.closest(".cnt-row");
      if (row) row.classList.add("changed");
      return;
    }
    if ((x = b("[data-stk-same]"))) {
      if (!StockUI.draft) return;
      const prev = stockPrevFor(StockUI.draft.date);
      if (!prev) return;
      stockActiveItems(StockAPI.st.items).forEach((i) => { StockUI.draft.map[String(i.id)] = Number(prev.map[String(i.id)]) || 0; });
      StockUI.dirty = true;
      renderStok();
      showAppToast(t("stkSameDone", { d: stockDayLabel(prev.date) }), 2500);
      return;
    }
    if ((x = b("[data-stk-wa]"))) {
      const url = stockWaUrl(x.getAttribute("data-stk-wa"));
      window.open(url, "_blank", "noopener");
      return;
    }
    if ((x = b("[data-stk-step]"))) {
      const id = x.getAttribute("data-stk-step");
      const inp = el.querySelector('[data-stk-cnt="' + id + '"]');
      if (!inp || !StockUI.draft) return;
      const v = Math.max(0, (Math.round(Number(inp.value) || 0)) + Number(x.getAttribute("data-d")));
      inp.value = v;
      StockUI.draft.map[id] = v;
      StockUI.dirty = true;
      const ob = el.querySelector('[data-stk-out="' + id + '"]');
      if (ob) ob.disabled = v === 0;
      const row = x.closest(".cnt-row");
      if (row) row.classList.add("changed");
      return;
    }
    if ((x = b("[data-stk-save-count]"))) {
      if (!StockUI.draft) return;
      stockOpenConfirm();
      return;
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && typeof view !== "undefined" && view === "stok") stockSync(true);
  });
}

/* ---------- v105: units in EN, confirm sheet, reminder, history, faster entry, WhatsApp share ---------- */
const STOCK_UNIT_EN = {
  ketul: ["piece", "pieces"], keping: ["slice", "slices"], ekor: ["fish", "fish"], biji: ["piece", "pieces"],
  pek: ["pack", "packs"], hiris: ["slice", "slices"], kg: ["kg", "kg"], g: ["g", "g"], gram: ["g", "g"],
  bungkus: ["pack", "packs"], kotak: ["box", "boxes"], botol: ["bottle", "bottles"], ikat: ["bunch", "bunches"],
  biji2: ["piece", "pieces"], unit: ["unit", "units"], pcs: ["pc", "pcs"], tin: ["tin", "tins"],
  beg: ["bag", "bags"], bakul: ["basket", "baskets"], karton: ["carton", "cartons"], liter: ["litre", "litres"], l: ["litre", "litres"]
};
delete STOCK_UNIT_EN.biji2;
/* Display unit: BM as stored; EN via the map (unknown units shown as stored). qty decides singular/plural. */
function stockUnitLabel(unit, qty) {
  const u = String(unit == null ? "" : unit);
  const en = typeof getLang === "function" && getLang() === "en";
  if (!en) return u;
  const m = STOCK_UNIT_EN[u.trim().toLowerCase()];
  if (!m) return u;
  const q = qty == null ? 2 : Math.abs(Number(qty) || 0);
  return q === 1 ? m[0] : m[1];
}
function stockIsEn() { return typeof getLang === "function" && getLang() === "en"; }

/* Jump warning vs the previous value: more than 3x, +20 or more, or 0 -> 10+. */
function stockBigJump(oldV, newV) {
  if (oldV == null) return false;
  const o = Number(oldV) || 0, n = Number(newV) || 0;
  if (n <= o) return false;
  if (o === 0) return n >= 10;
  return n > o * 3 || n - o >= 20;
}

/* Reminder: from 21:00 MYT, if the count for tonight's count date (before-06:00 rule) is not saved. */
const STOCK_REMIND_HOUR = 21;
function stockTonightUnsaved(now) {
  if (!StockAPI.loaded) return false;
  const d = now || new Date();
  const p = klParts(d);
  const evening = p.hour >= STOCK_REMIND_HOUR;
  const afterMidnight = p.hour < STOCK_DAY_START_HOUR;
  if (!evening && !afterMidnight) return false;
  return !stockCountAt(StockAPI.st.counts, stockCountDateFor(d));
}
function stockReminderHtml(forDash) {
  if (!stockTonightUnsaved()) return "";
  return '<button type="button" class="stk-remind"' + (forDash ? ' data-go="stok"' : '') + ' data-stk-remind="' + (forDash ? "dash" : "stok") + '">' +
    '<span class="stk-remind-ic" aria-hidden="true">!</span><span>' + escapeHtml(t("stkRemind")) + "</span>" +
    (forDash ? '<span class="stk-remind-go" aria-hidden="true">›</span>' : "") + "</button>";
}
/* Dashboard: load stock once, then re-render the dashboard so the banner can appear. */
function stockDashReminderHtml() {
  if (!StockAPI.loaded) {
    if (!StockAPI.loading && (!StockAPI.err || Date.now() - StockAPI.errAt > 60000) && DataAPI.getSession && (DataAPI.getSession() || !DataAPI.live())) {
      StockAPI.load().then(() => {
        if (typeof view !== "undefined" && view === "dash" && typeof ownerRerenderSafe === "function") ownerRerenderSafe();
      }).catch(() => {});
    }
    return "";
  }
  return stockReminderHtml(true);
}

function stockPrevFor(date) {
  const prevDate = stockCountDates(StockAPI.st.counts).filter((d) => d < date)[0] || "";
  return prevDate ? stockCountAt(StockAPI.st.counts, prevDate) : null;
}

function stockHistoryHtml() {
  const st = StockAPI.st;
  const dates = stockCountDates(st.counts);
  const all = (st.items || []).filter((i) => i && !i.deleted_at)
    .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
  const back = '<div class="stk-hist-top"><button type="button" class="btn-ghost" data-stk-hist-back>‹ ' + escapeHtml(t("stkBackCount")) + "</button></div>";
  if (!dates.length) return back + '<p class="hint stk-pad">' + escapeHtml(t("stkHistEmpty")) + "</p>";
  const cards = dates.map((d) => {
    const c = stockCountAt(st.counts, d);
    const rows = all.filter((i) => (i.active !== false) || (String(i.id) in c.map)).map((i) => {
      const has = String(i.id) in c.map;
      const q = has ? Number(c.map[String(i.id)]) || 0 : null;
      const zero = has && q === 0;
      return '<div class="hist-tr' + (zero ? " zero" : "") + '"><span class="nm">' + escapeHtml(stockName(i)) + "</span>" +
        '<span class="q">' + (has ? q + " " + escapeHtml(stockUnitLabel(i.unit, q)) : "–") + (zero ? ' <b class="hist-zero">' + escapeHtml(t("stkOut")) + "</b>" : "") + "</span></div>";
    }).join("");
    return '<div class="card hist-card" data-stk-hist="' + escapeHtml(d) + '"><div class="hist-h"><strong>' + escapeHtml(stockDayLabel(d)) + "</strong>" +
      '<span class="hint">' + escapeHtml(t("stkCookLine", { b: stockDayLabel(stockNextCookDay(d)) })) + (c.at ? " · " + escapeHtml(t("stkSavedAt", { t: stockTime(c.at) })) : "") + "</span></div>" +
      rows + "</div>";
  }).join("");
  return back + '<div class="stk-list stk-hist">' + cards + "</div>";
}

/* WhatsApp text is always BM. */
function stockWaText(date) {
  const c = stockCountAt(StockAPI.st.counts, date);
  if (!c) return "";
  const items = stockActiveItems(StockAPI.st.items);
  const lines = ["Kiraan malam " + stockDayLabelBm(date), "Untuk masak: " + stockDayLabelBm(stockNextCookDay(date)), ""];
  items.forEach((i) => {
    const q = String(i.id) in c.map ? Number(c.map[String(i.id)]) || 0 : 0;
    lines.push("- " + i.name_bm + ": " + q + " " + i.unit + (q === 0 ? " (habis)" : ""));
  });
  return lines.join("\n");
}
function stockDayLabelBm(iso) { return iso ? waDayDateMs(iso) : ""; }
function stockWaNumber() {
  let n = "";
  try { const s = typeof S === "function" ? S() : null; n = (s && s.whatsappNumber) || ""; } catch (e) {}
  if (!n && typeof CONFIG !== "undefined" && !CONFIG.whatsappIsPlaceholder) n = CONFIG.whatsappNumber || "";
  n = String(n).replace(/\D/g, "");
  if (/^0/.test(n)) n = "6" + n;
  return n;
}
function stockWaUrl(date) {
  const n = stockWaNumber();
  return "https://wa.me/" + (n ? n : "") + "?text=" + encodeURIComponent(stockWaText(date));
}

/* Confirm sheet before saving. */
function stockEnsureSheet() {
  let sh = document.getElementById("stkConfirmSheet");
  if (sh) return sh;
  sh = document.createElement("section");
  sh.className = "sheet";
  sh.id = "stkConfirmSheet";
  sh.setAttribute("aria-hidden", "true");
  sh.setAttribute("role", "dialog");
  sh.innerHTML = '<div class="sheet-handle"></div><div class="sheet-head"><h2 id="stkConfirmTitle"></h2></div><div class="sheet-body" id="stkConfirmBody"></div>';
  document.body.appendChild(sh);
  sh.addEventListener("click", async (e) => {
    if (e.target.closest("[data-stk-confirm-back]")) { closeUiSheets(); return; }
    const ok = e.target.closest("[data-stk-confirm-save]");
    if (!ok || !StockUI.pending) return;
    ok.disabled = true;
    const p = StockUI.pending;
    try {
      await StockAPI.saveCount(p.date, p.map);
      StockUI.pending = null;
      StockUI.dirty = false;
      StockUI.draft = null;
      closeUiSheets();
      showAppToast(t("stkSaved"), 2500);
      renderStok();
    } catch (err) { ok.disabled = false; stockErr(err); }
  });
  return sh;
}
function stockOpenConfirm() {
  const st = StockAPI.st;
  const date = StockUI.draft.date;
  const items = stockActiveItems(st.items);
  const saved = stockCountAt(st.counts, date);
  const prev = stockPrevFor(date);
  const base = saved || prev;
  const changed = [], same = [];
  let jumps = 0;
  items.forEach((i) => {
    const id = String(i.id);
    const n = Math.max(0, Math.round(Number(StockUI.draft.map[id]) || 0));
    const o = base ? (Number(base.map[id]) || 0) : null;
    if (o != null && o === n) { same.push(i); return; }
    const jump = stockBigJump(o, n);
    if (jump) jumps++;
    changed.push({ i: i, o: o, n: n, jump: jump });
  });
  StockUI.pending = { date: date, map: Object.assign({}, StockUI.draft.map) };
  const sh = stockEnsureSheet();
  sh.querySelector("#stkConfirmTitle").textContent = t("stkConfirmTitle");
  const baseTxt = saved ? t("stkConfirmVsSaved") : (prev ? t("stkConfirmVsPrev", { d: stockDayLabel(prev.date) }) : "");
  const rows = changed.map((r) =>
    '<div class="stk-cf-row' + (r.jump ? " jump" : "") + '" data-stk-cf="' + escapeHtml(String(r.i.id)) + '"><span class="nm">' + escapeHtml(stockName(r.i)) +
    (r.jump ? '<b class="stk-cf-warn">⚠ ' + escapeHtml(t("stkBigChange")) + "</b>" : "") + "</span>" +
    '<span class="chg">' + (r.o == null ? "–" : r.o) + " → <b>" + r.n + "</b> " + escapeHtml(stockUnitLabel(r.i.unit, r.n)) + "</span></div>").join("");
  sh.querySelector("#stkConfirmBody").innerHTML =
    '<p class="hint stk-cf-for">' + escapeHtml(t("stkCountFor", { a: stockDayLabel(date), b: stockDayLabel(stockNextCookDay(date)) })) + "</p>" +
    (baseTxt ? '<p class="hint">' + escapeHtml(baseTxt) + "</p>" : "") +
    (changed.length ? '<div class="stk-cf-list">' + rows + "</div>" : '<p class="stk-cf-none">' + escapeHtml(t("stkConfirmNone")) + "</p>") +
    (same.length && changed.length ? '<p class="hint">' + escapeHtml(t("stkConfirmSame", { n: same.length })) + "</p>" : "") +
    (jumps ? '<div class="hint-banner stk-cf-jumpnote" role="alert">' + escapeHtml(t("stkJumpNote")) + "</div>" : "") +
    '<div class="btn-row stk-cf-btns"><button type="button" class="btn-ghost" data-stk-confirm-back>' + escapeHtml(t("stkBack")) + "</button>" +
    '<button type="button" class="btn-primary" data-stk-confirm-save>' + escapeHtml(t("stkConfirmSave")) + "</button></div>";
  openUiSheet("stkConfirmSheet");
}
