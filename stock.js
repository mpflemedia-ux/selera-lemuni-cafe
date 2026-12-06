/* Stok (owner only): kiraan malam -> perlu beli untuk hari masak seterusnya.
   Live: Supabase slc_stock_items / slc_menu_recipes / slc_stock_counts (RLS owner).
   No backend (local mode): localStorage, seeded like the SQL migration.
   No notifications of any kind: only the drawer badge + colours on the Perlu beli tab. */

Object.assign(I18N.ms, {
  stock: "Stok",
  stkTabCount: "Kiraan malam",
  stkTabBuy: "Perlu beli",
  stkTabSettings: "Tetapan",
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
  stkCountK: "Kiraan",
  stkCookK: "Untuk masak",
  stkCountLine: "Kiraan: {a}",
  stkCookLine: "Untuk masak: {b}",
  stkOrdersOne: "{n} pesanan",
  stkOrdersMany: "{n} pesanan",
  stkItemsToBuy: "Bahan perlu beli",
  stkSavedAt: "Disimpan {t}",
  stkNoCount: "Belum ada kiraan malam. Isi Kiraan malam dulu supaya senarai beli tepat.",
  stkGoCount: "Isi kiraan malam",
  stkStale: "Kiraan ini untuk hari masak yang dah lepas. Sila kira semula malam ini.",
  stkThItem: "Bahan",
  stkThHave: "Ada",
  stkThNeed: "Perlu",
  stkThBuy: "Beli",
  stkStShort: "Tak cukup",
  stkStSafe: "Stok selamat",
  stkStOk: "Cukup",
  stkSafeN: "selamat {n}",
  stkNeedUse: "Perlu {p} {u} ({r} {x})",
  stkFormula: "Beli = Perlu + stok selamat − Ada. Dikira semula bila pesanan baru masuk.",
  stkOpenCook: "Lihat Senarai Masak ({d})",
  stkEmptyItems: "Tiada bahan aktif. Tambah bahan di Tetapan.",
  stkIngredients: "Bahan",
  stkAddItem: "+ Tambah bahan",
  stkNameBm: "Nama (BM)",
  stkNameEn: "Nama (EN)",
  stkUnit: "Unit kiraan",
  stkSafety: "Stok selamat",
  stkUseUnit: "Unit guna (pilihan)",
  stkPerUnit: "1 {u} = N unit guna",
  stkUseUnitHint: "Kosongkan jika resipi guna unit kiraan terus. Contoh Limau: unit kiraan biji, unit guna hiris, 1 biji = 5 hiris.",
  stkUseUnitWarn: "Resipi bahan ini guna {u} — semak semula qty.",
  stkConv: "1 {u} = {n} {x}",
  stkActive: "Aktif",
  stkInactive: "Tak aktif",
  stkUp: "Naik",
  stkDown: "Turun",
  stkEdit: "Ubah",
  stkCancel: "Batal",
  stkSaveBtn: "Simpan",
  stkItemSaved: "Bahan disimpan",
  stkErrName: "Sila isi nama (BM) dan unit kiraan.",
  stkErrUse: "Isi unit guna dan nilai 1 {u} = N (lebih dari 0), atau kosongkan kedua-duanya.",
  stkErrSafety: "Stok selamat mesti 0 atau lebih.",
  stkRecipes: "Resipi",
  stkRecipeHint: "Bahan untuk 1 unit menu. Qty dalam unit guna jika bahan ada unit guna.",
  stkNoIngredient: "Tiada bahan — tidak dikira",
  stkAddLine: "+ Bahan",
  stkRemove: "Buang",
  stkRecipeSaved: "Resipi disimpan",
  stkCookRules: "Ikut cara masak",
  stkCookRulesHint: "Ditambah pada setiap hidangan dengan cara masak ini.",
  stkAddRule: "+ Tambah peraturan",
  stkRuleOption: "Cara masak",
  stkErrRule: "Pilih cara masak dan sekurang-kurangnya satu bahan.",
  stkNotCounted: "Tidak dikira (tiada bahan)",
  stkLoadFail: "Stok tak dapat dimuatkan.",
  stkRetry: "Cuba lagi",
  stkQty: "Qty",
  stkToBuyAria: "Bahan perlu beli"
});
Object.assign(I18N.en, {
  stock: "Stock",
  stkTabCount: "Night count",
  stkTabBuy: "To buy",
  stkTabSettings: "Settings",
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
  stkCountK: "Count",
  stkCookK: "Cooking for",
  stkCountLine: "Count: {a}",
  stkCookLine: "Cooking for: {b}",
  stkOrdersOne: "{n} order",
  stkOrdersMany: "{n} orders",
  stkItemsToBuy: "Items to buy",
  stkSavedAt: "Saved {t}",
  stkNoCount: "No night count yet. Fill in the night count first so the list is accurate.",
  stkGoCount: "Fill in night count",
  stkStale: "This count is for a cook day that has passed. Please count again tonight.",
  stkThItem: "Item",
  stkThHave: "Have",
  stkThNeed: "Need",
  stkThBuy: "Buy",
  stkStShort: "Short",
  stkStSafe: "Safety top-up",
  stkStOk: "Enough",
  stkSafeN: "safety {n}",
  stkNeedUse: "Need {p} {u} ({r} {x})",
  stkFormula: "Buy = Need + safety stock − Have. Recalculated when new orders come in.",
  stkOpenCook: "View Cook List ({d})",
  stkEmptyItems: "No active ingredients. Add one in Settings.",
  stkIngredients: "Ingredients",
  stkAddItem: "+ Add ingredient",
  stkNameBm: "Name (BM)",
  stkNameEn: "Name (EN)",
  stkUnit: "Count unit",
  stkSafety: "Safety stock",
  stkUseUnit: "Use unit (optional)",
  stkPerUnit: "1 {u} = N use units",
  stkUseUnitHint: "Leave empty if recipes use the count unit directly. Example Lime: count unit biji, use unit hiris, 1 biji = 5 hiris.",
  stkUseUnitWarn: "Recipes for this item use {u} — check the quantities again.",
  stkConv: "1 {u} = {n} {x}",
  stkActive: "Active",
  stkInactive: "Inactive",
  stkUp: "Move up",
  stkDown: "Move down",
  stkEdit: "Edit",
  stkCancel: "Cancel",
  stkSaveBtn: "Save",
  stkItemSaved: "Ingredient saved",
  stkErrName: "Please fill in the name (BM) and count unit.",
  stkErrUse: "Fill in the use unit and 1 {u} = N (above 0), or leave both empty.",
  stkErrSafety: "Safety stock must be 0 or more.",
  stkRecipes: "Recipes",
  stkRecipeHint: "Ingredients for 1 unit of a menu item. Quantity is in the use unit when the item has one.",
  stkNoIngredient: "No ingredient — not counted",
  stkAddLine: "+ Ingredient",
  stkRemove: "Remove",
  stkRecipeSaved: "Recipe saved",
  stkCookRules: "By cooking style",
  stkCookRulesHint: "Added to every dish cooked this way.",
  stkAddRule: "+ Add rule",
  stkRuleOption: "Cooking style",
  stkErrRule: "Choose a cooking style and at least one ingredient.",
  stkNotCounted: "Not counted (no ingredient)",
  stkLoadFail: "Stock could not be loaded.",
  stkRetry: "Try again",
  stkQty: "Qty",
  stkToBuyAria: "Items to buy"
});

if (typeof ICONS !== "undefined" && !ICONS.box) ICONS.box = '<path d="M4 8l8-4 8 4v8l-8 4-8-4V8z"/><path d="M4 8l8 4 8-4M12 12v8"/>';

const STOCK_LOCAL_KEY = "slc-stock";
const STOCK_TAB_KEY = "slc-stok-tab";
const STOCK_DAY_START_HOUR = 6;
const STOCK_UNITS = ["ketul", "keping", "ekor", "biji", "kg", "pek", "hiris"];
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
  },
  saveItem: async function (f) {
    const rec = { name_bm: f.name_bm, name_en: f.name_en || null, unit: f.unit, use_unit: f.use_unit || null,
      per_unit: f.use_unit ? Number(f.per_unit) : null, safety_qty: Number(f.safety_qty) || 0 };
    if (StockAPI.live()) {
      const sb = StockAPI.sb();
      let q;
      if (f.id) q = sb.from("slc_stock_items").update(rec).eq("tenant_id", StockAPI.tid()).eq("id", f.id);
      else {
        const max = (StockAPI.st.items || []).reduce((n, i) => Math.max(n, Number(i.sort_order) || 0), 0);
        q = sb.from("slc_stock_items").insert(Object.assign({ tenant_id: StockAPI.tid(), sort_order: max + 1, active: true }, rec));
      }
      const { error } = await q;
      if (error) throw error;
      await StockAPI.load(true);
    } else {
      const o = StockAPI._readLocal();
      if (f.id) Object.assign(o.items.find((i) => String(i.id) === String(f.id)) || {}, rec);
      else {
        const max = o.items.reduce((n, i) => Math.max(n, Number(i.sort_order) || 0), 0);
        o.items.push(Object.assign({ id: stockUuid(), code: null, sort_order: max + 1, active: true, deleted_at: null }, rec));
      }
      StockAPI._writeLocal(o);
      StockAPI.st = o;
    }
  },
  _patchItems: async function (patches) {
    if (!patches.length) return;
    if (StockAPI.live()) {
      const sb = StockAPI.sb();
      for (const p of patches) {
        const { error } = await sb.from("slc_stock_items").update(p.set).eq("tenant_id", StockAPI.tid()).eq("id", p.id);
        if (error) throw error;
      }
      await StockAPI.load(true);
    } else {
      const o = StockAPI._readLocal();
      patches.forEach((p) => { const it = o.items.find((i) => String(i.id) === String(p.id)); if (it) Object.assign(it, p.set); });
      StockAPI._writeLocal(o);
      StockAPI.st = o;
    }
  },
  moveItem: async function (id, dir) {
    const list = (StockAPI.st.items || []).filter((i) => !i.deleted_at).slice()
      .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
    const ix = list.findIndex((i) => String(i.id) === String(id));
    const jx = ix + dir;
    if (ix < 0 || jx < 0 || jx >= list.length) return;
    const tmp = list[ix]; list[ix] = list[jx]; list[jx] = tmp;
    const patches = [];
    list.forEach((it, i) => { if (Number(it.sort_order) !== i + 1) patches.push({ id: it.id, set: { sort_order: i + 1 } }); });
    await StockAPI._patchItems(patches);
  },
  setActive: async function (id, on) { await StockAPI._patchItems([{ id: id, set: { active: !!on } }]); },
  /* Replace the lines of one recipe / rule: soft-delete the old lines, insert the new ones. */
  saveRule: async function (type, target, lines, oldTarget) {
    const merged = {};
    (lines || []).forEach((l) => {
      const q = Number(l.qty);
      if (!l.item_id || !(q > 0)) return;
      merged[String(l.item_id)] = (merged[String(l.item_id)] || 0) + q;
    });
    const col = type === "menu" ? "menu_code" : "cook_option";
    const targets = [target];
    if (oldTarget && oldTarget !== target) targets.push(oldTarget);
    const now = new Date().toISOString();
    const ins = Object.keys(merged).map((id) => ({ tenant_id: StockAPI.tid(), rule_type: type,
      menu_code: type === "menu" ? target : null, cook_option: type === "cook" ? target : null, item_id: id, qty: merged[id] }));
    if (StockAPI.live()) {
      const sb = StockAPI.sb();
      const { error } = await sb.from("slc_menu_recipes").update({ deleted_at: now })
        .eq("tenant_id", StockAPI.tid()).eq("rule_type", type).in(col, targets).is("deleted_at", null);
      if (error) throw error;
      if (ins.length) {
        const r2 = await sb.from("slc_menu_recipes").insert(ins);
        if (r2.error) throw r2.error;
      }
      await StockAPI.load(true);
    } else {
      const o = StockAPI._readLocal();
      o.recipes.forEach((r) => { if (!r.deleted_at && r.rule_type === type && targets.indexOf(r[col]) >= 0) r.deleted_at = now; });
      ins.forEach((r) => { o.recipes.push(Object.assign({ id: stockUuid(), deleted_at: null }, r)); });
      StockAPI._writeLocal(o);
      StockAPI.st = o;
    }
  }
};

/* ---------- UI ---------- */
const StockUI = {
  tab: (function () { try { return localStorage.getItem(STOCK_TAB_KEY) || "kiraan"; } catch (e) { return "kiraan"; } })(),
  countDate: "",
  draft: null,
  dirty: false,
  editItem: null,
  editRule: null,
  lastSync: 0
};
function stockUiBusy() { return !!(StockUI.dirty || StockUI.editItem || StockUI.editRule); }
function stockName(i) {
  if (!i) return "";
  return (typeof getLang === "function" && getLang() === "en" && i.name_en) ? i.name_en : i.name_bm;
}
function stockOtherName(i) {
  const en = typeof getLang === "function" && getLang() === "en";
  const o = en ? i.name_bm : i.name_en;
  return o && o !== stockName(i) ? o : "";
}
function stockNum(n) { const v = Math.round((Number(n) || 0) * 100) / 100; return String(v); }
function stockItemById(id) { return (StockAPI.st.items || []).find((i) => String(i.id) === String(id)) || null; }
function stockQtyLabel(it, q) {
  if (!it) return stockNum(q);
  return it.use_unit ? stockNum(q) + " " + it.use_unit + " " + stockName(it) : stockNum(q) + " × " + stockName(it);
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
function stockShortDay(iso) {
  return stockDayLabel(iso).split(",")[0];
}
function stockBadgeCount() {
  if (!StockAPI.loaded) {
    if (!StockAPI.loading && (!StockAPI.err || Date.now() - StockAPI.errAt > 60000) && DataAPI.getSession && (DataAPI.getSession() || !DataAPI.live())) {
      StockAPI.load().then(() => { if (typeof renderDrawer === "function") renderDrawer(); }).catch(() => {});
    }
    return 0;
  }
  const plan = stockPlan(DataAPI.listOrders(), StockAPI.st);
  return plan.last ? plan.toBuy : 0;
}
function stockMenuList() {
  const menu = (typeof activeMenu === "function") ? activeMenu() : [];
  return menu.filter((m) => m && m.code);
}
function stockCookOptions() {
  const opt = (typeof S === "function" ? S().options : null) || {};
  const out = [];
  Object.keys(opt).forEach((k) => {
    if (!/^cook/i.test(k)) return;
    ((opt[k] && opt[k].keys) || []).forEach((v) => { if (out.indexOf(v) < 0) out.push(v); });
  });
  return out;
}

function stockTabsHtml(plan) {
  const tabs = [["kiraan", t("stkTabCount"), 0], ["beli", t("stkTabBuy"), plan && plan.last ? plan.toBuy : 0], ["tetapan", t("stkTabSettings"), 0]];
  return '<div class="seg stk-tabs" role="tablist">' + tabs.map((x) =>
    '<button type="button" role="tab" aria-selected="' + (StockUI.tab === x[0]) + '" class="' + (StockUI.tab === x[0] ? "on" : "") + '" data-stk-tab="' + x[0] + '">' +
    escapeHtml(x[1]) + (x[2] ? ' <span class="d-count stk-tab-count" aria-label="' + escapeHtml(t("stkToBuyAria")) + '">' + x[2] + "</span>" : "") + "</button>").join("") + "</div>";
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

function stockBuyHtml(plan) {
  const head = '<div class="buy-sum">' +
    '<div class="card"><div class="k">' + escapeHtml(t("stkCountK")) + '</div><div class="v">' + escapeHtml(plan.last ? stockDayLabel(plan.countDate) : "–") + "</div>" +
    '<div class="hint">' + escapeHtml(plan.last && plan.last.at ? t("stkSavedAt", { t: stockTime(plan.last.at) }) : "") + "</div></div>" +
    '<div class="card"><div class="k">' + escapeHtml(t("stkCookK")) + '</div><div class="v">' + escapeHtml(stockDayLabel(plan.cookDate)) + "</div>" +
    '<div class="hint">' + escapeHtml(tn(plan.orders, "stkOrdersOne", "stkOrdersMany")) + "</div></div></div>" +
    '<p class="hint stk-pad stk-flow">' + escapeHtml(t("stkCountLine", { a: plan.last ? stockDayLabel(plan.countDate) : "–" })) + " → " +
    escapeHtml(t("stkCookLine", { b: stockDayLabel(plan.cookDate) })) + "</p>";
  const warn = !plan.last
    ? '<div class="hint-banner stk-warn">' + escapeHtml(t("stkNoCount")) + '<div class="stk-actions"><button type="button" class="btn-primary" data-stk-tab="kiraan">' + escapeHtml(t("stkGoCount")) + "</button></div></div>"
    : (plan.stale ? '<div class="hint-banner stk-warn">' + escapeHtml(t("stkStale")) + "</div>" : "");
  if (!plan.rows.length) return head + warn + '<p class="hint stk-pad">' + escapeHtml(t("stkEmptyItems")) + "</p>";
  let rows = '<div class="buy-tr th"><span>' + escapeHtml(t("stkThItem")) + '</span><span class="n">' + escapeHtml(t("stkThHave")) + '</span><span class="n">' +
    escapeHtml(t("stkThNeed")) + '</span><span class="b">' + escapeHtml(t("stkThBuy")) + "</span></div>";
  plan.rows.forEach((r) => {
    const i = r.item;
    const st = r.status === "ok" ? '<span class="spill ok">' + escapeHtml(t("stkStOk")) + "</span>"
      : (r.status === "short" ? '<span class="spill warn">' + escapeHtml(t("stkStShort")) + "</span>" : '<span class="spill amber">' + escapeHtml(t("stkStSafe")) + "</span>");
    const sub = (i.use_unit && r.raw > 0 ? t("stkNeedUse", { p: r.need, u: i.unit, r: stockNum(r.raw), x: i.use_unit }) : i.unit) +
      (r.safe ? " · " + t("stkSafeN", { n: stockNum(r.safe) }) : "");
    rows += '<div class="buy-tr' + (r.buy === 0 ? " is-zero" : "") + '" data-stk-buy="' + escapeHtml(i.code || String(i.id)) + '"><div class="nm"><strong>' + escapeHtml(stockName(i)) + "</strong>" +
      '<span class="hint">' + escapeHtml(sub) + "</span>" + st + "</div>" +
      '<span class="n" data-have>' + (plan.last ? r.have : "–") + '</span><span class="n" data-need>' + r.need + "</span>" +
      '<span class="b"><span class="buy-num' + (r.buy === 0 ? " zero" : "") + '" data-buy>' + r.buy + "</span></span></div>";
  });
  return head + warn + '<div class="card buy-tbl">' + rows + "</div>" +
    '<p class="hint stk-pad">' + escapeHtml(t("stkFormula")) + "</p>" +
    '<div class="stk-actions stk-pad"><button type="button" class="btn-ghost" data-stk-cook="' + escapeHtml(plan.cookDate) + '">' +
    escapeHtml(t("stkOpenCook", { d: stockShortDay(plan.cookDate) })) + "</button></div>";
}

function stockItemFormHtml(f) {
  const changedUse = f.id && f.hasRules && ((f.use_unit || "") !== (f.orig_use_unit || "") || String(f.per_unit || "") !== String(f.orig_per_unit || ""));
  const units = '<datalist id="stkUnits">' + STOCK_UNITS.map((u) => '<option value="' + u + '"></option>').join("") + "</datalist>";
  return '<div class="card ing-form" data-stk-form>' + units +
    '<div class="field-row"><div><label for="stkFBm">' + escapeHtml(t("stkNameBm")) + '</label><input class="field" id="stkFBm" data-f="name_bm" value="' + escapeHtml(f.name_bm || "") + '" /></div>' +
    '<div><label for="stkFEn">' + escapeHtml(t("stkNameEn")) + '</label><input class="field" id="stkFEn" data-f="name_en" value="' + escapeHtml(f.name_en || "") + '" /></div></div>' +
    '<div class="field-row"><div><label for="stkFUnit">' + escapeHtml(t("stkUnit")) + '</label><input class="field" id="stkFUnit" list="stkUnits" data-f="unit" value="' + escapeHtml(f.unit || "") + '" /></div>' +
    '<div><label for="stkFSafe">' + escapeHtml(t("stkSafety")) + '</label><input class="field" id="stkFSafe" type="number" inputmode="numeric" min="0" step="1" data-f="safety_qty" value="' + escapeHtml(String(f.safety_qty != null ? f.safety_qty : 0)) + '" /></div></div>' +
    '<div class="field-row"><div><label for="stkFUse">' + escapeHtml(t("stkUseUnit")) + '</label><input class="field" id="stkFUse" list="stkUnits" data-f="use_unit" value="' + escapeHtml(f.use_unit || "") + '" /></div>' +
    '<div><label for="stkFPer" data-stk-per-lbl>' + escapeHtml(t("stkPerUnit", { u: f.unit || "unit" })) + '</label><input class="field" id="stkFPer" type="number" inputmode="numeric" min="1" step="1" data-f="per_unit" value="' + escapeHtml(f.per_unit != null ? String(f.per_unit) : "") + '" /></div></div>' +
    '<p class="hint">' + escapeHtml(t("stkUseUnitHint")) + "</p>" +
    '<p class="hint stk-warn-line' + (changedUse ? "" : " hidden") + '" data-stk-use-warn role="status">' + escapeHtml(t("stkUseUnitWarn", { u: f.orig_use_unit || f.orig_unit || f.unit || "" })) + "</p>" +
    '<div class="btn-row stk-btns"><button type="button" class="btn-ghost" data-stk-item-cancel>' + escapeHtml(t("stkCancel")) + "</button>" +
    '<button type="button" class="btn-primary" data-stk-item-save>' + escapeHtml(t("stkSaveBtn")) + "</button></div></div>";
}

function stockRuleLines(type, target) {
  const col = type === "menu" ? "menu_code" : "cook_option";
  return (StockAPI.st.recipes || []).filter((r) => !r.deleted_at && r.rule_type === type && r[col] === target && stockItemById(r.item_id));
}
function stockRuleEditHtml(er) {
  const items = stockActiveItems(StockAPI.st.items);
  const opts = (sel) => items.map((i) => '<option value="' + escapeHtml(String(i.id)) + '"' + (String(i.id) === String(sel) ? " selected" : "") + ">" + escapeHtml(stockName(i)) + "</option>").join("");
  let top = "";
  if (er.type === "cook") {
    const used = {};
    (StockAPI.st.recipes || []).forEach((r) => { if (!r.deleted_at && r.rule_type === "cook") used[r.cook_option] = 1; });
    const choices = stockCookOptions().filter((o) => !used[o] || o === er.target || o === er.oldTarget);
    top = '<label for="stkRuleOpt">' + escapeHtml(t("stkRuleOption")) + '</label><select class="field" id="stkRuleOpt" data-stk-rule-opt>' +
      '<option value=""></option>' + choices.map((o) => '<option' + (o === er.target ? " selected" : "") + ">" + escapeHtml(o) + "</option>").join("") + "</select>";
  }
  return '<div class="rcp-edit" data-stk-rule-edit>' + top + er.lines.map((l, ix) => {
    const it = stockItemById(l.item_id) || items[0];
    return '<div class="rcp-line"><select class="field" data-stk-line-item="' + ix + '" aria-label="' + escapeHtml(t("stkThItem")) + '">' + opts(l.item_id) + "</select>" +
      '<input class="field qty" type="number" inputmode="decimal" min="0" step="any" data-stk-line-qty="' + ix + '" value="' + escapeHtml(String(l.qty)) + '" aria-label="' + escapeHtml(t("stkQty")) + '" />' +
      '<span class="hint stk-unit">' + escapeHtml(it ? (it.use_unit || it.unit) : "") + "</span>" +
      '<button type="button" class="icon-btn" data-stk-line-del="' + ix + '" aria-label="' + escapeHtml(t("stkRemove")) + '" title="' + escapeHtml(t("stkRemove")) + '">✕</button></div>';
  }).join("") +
    '<button type="button" class="btn-ghost stk-addline" data-stk-line-add>' + escapeHtml(t("stkAddLine")) + "</button>" +
    '<div class="btn-row stk-btns"><button type="button" class="btn-ghost" data-stk-rule-cancel>' + escapeHtml(t("stkCancel")) + "</button>" +
    '<button type="button" class="btn-primary" data-stk-rule-save>' + escapeHtml(t("stkSaveBtn")) + "</button></div></div>";
}

function stockRuleCard(type, target, title, sub) {
  const er = StockUI.editRule;
  const editing = er && er.type === type && (er.target === target || er.oldTarget === target) && !er.isNew;
  const lines = stockRuleLines(type, target);
  const chips = lines.length
    ? "<ul>" + lines.map((r) => "<li>" + escapeHtml((type === "cook" ? "+" : "") + stockQtyLabel(stockItemById(r.item_id), r.qty)) + "</li>").join("") + "</ul>"
    : '<p class="hint">' + escapeHtml(t("stkNoIngredient")) + "</p>";
  return '<div class="card rcp" data-stk-rule="' + escapeHtml(type + ":" + target) + '"><div class="rcp-top"><div><strong>' + escapeHtml(title) + "</strong>" +
    (sub ? '<div class="hint">' + escapeHtml(sub) + "</div>" : "") + "</div>" +
    (editing ? "" : '<button type="button" class="btn-ghost" data-stk-rule-open="' + escapeHtml(type) + '" data-target="' + escapeHtml(target) + '">' + escapeHtml(t("stkEdit")) + "</button>") +
    "</div>" + (editing ? stockRuleEditHtml(er) : chips) + "</div>";
}

function stockSettingsHtml() {
  const st = StockAPI.st;
  const all = (st.items || []).filter((i) => !i.deleted_at).slice().sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
  const ei = StockUI.editItem;
  const itemsHtml = all.map((i, ix) => {
    const id = String(i.id);
    if (ei && String(ei.id) === id) return stockItemFormHtml(ei);
    const sub = [stockOtherName(i), i.unit, i.use_unit ? t("stkConv", { u: i.unit, n: stockNum(i.per_unit), x: i.use_unit }) : "",
      t("stkSafeN", { n: stockNum(i.safety_qty) }), i.active === false ? t("stkInactive") : ""].filter(Boolean).join(" · ");
    return '<div class="card ing-row' + (i.active === false ? " off" : "") + '" data-stk-item="' + escapeHtml(id) + '"><div class="ord-btns">' +
      '<button type="button" data-stk-move="' + escapeHtml(id) + '" data-d="-1" aria-label="' + escapeHtml(t("stkUp") + " " + stockName(i)) + '" title="' + escapeHtml(t("stkUp")) + '"' + (ix === 0 ? " disabled" : "") + ">▲</button>" +
      '<button type="button" data-stk-move="' + escapeHtml(id) + '" data-d="1" aria-label="' + escapeHtml(t("stkDown") + " " + stockName(i)) + '" title="' + escapeHtml(t("stkDown")) + '"' + (ix === all.length - 1 ? " disabled" : "") + ">▼</button></div>" +
      '<div class="nm"><strong>' + escapeHtml(stockName(i)) + '</strong><span class="hint">' + escapeHtml(sub) + "</span></div>" +
      '<button type="button" class="btn-ghost stk-edit" data-stk-item-edit="' + escapeHtml(id) + '">' + escapeHtml(t("stkEdit")) + "</button>" +
      '<button type="button" class="stk-sw" role="switch" aria-checked="' + (i.active !== false) + '" data-stk-active="' + escapeHtml(id) + '" aria-label="' + escapeHtml(t("stkActive") + " " + stockName(i)) + '" title="' + escapeHtml(t("stkActive")) + '">' +
      '<span class="switch' + (i.active !== false ? " on" : "") + '" aria-hidden="true"><i></i></span></button></div>';
  }).join("");
  const addHtml = (ei && !ei.id) ? stockItemFormHtml(ei)
    : '<button type="button" class="btn-primary stk-full" data-stk-item-new>' + escapeHtml(t("stkAddItem")) + "</button>";

  const menu = stockMenuList();
  const codes = {};
  menu.forEach((m) => { codes[m.code] = 1; });
  const withRules = menu.filter((m) => stockRuleLines("menu", m.code).length || (StockUI.editRule && StockUI.editRule.type === "menu" && StockUI.editRule.target === m.code));
  const without = menu.filter((m) => withRules.indexOf(m) < 0);
  const orphan = {};
  (st.recipes || []).forEach((r) => { if (!r.deleted_at && r.rule_type === "menu" && !codes[r.menu_code]) orphan[r.menu_code] = 1; });
  const recipesHtml = withRules.map((m) => stockRuleCard("menu", m.code, itemDisplayName(m), m.code)).join("") +
    Object.keys(orphan).sort().map((c) => stockRuleCard("menu", c, c, "")).join("");
  const notCounted = without.length
    ? '<div class="card norcp"><strong>' + escapeHtml(t("stkNotCounted")) + '</strong><div class="chips">' +
      without.map((m) => '<button type="button" class="chip" data-stk-rule-open="menu" data-target="' + escapeHtml(m.code) + '">' + escapeHtml(itemDisplayName(m)) + "</button>").join("") + "</div></div>"
    : "";

  const cookTargets = [];
  (st.recipes || []).forEach((r) => { if (!r.deleted_at && r.rule_type === "cook" && cookTargets.indexOf(r.cook_option) < 0) cookTargets.push(r.cook_option); });
  cookTargets.sort();
  const er = StockUI.editRule;
  const cookHtml = cookTargets.map((c) => stockRuleCard("cook", c, c, "")).join("") +
    ((er && er.type === "cook" && er.isNew)
      ? '<div class="card rcp" data-stk-rule="cook:new">' + stockRuleEditHtml(er) + "</div>"
      : '<button type="button" class="btn-ghost stk-full" data-stk-rule-new>' + escapeHtml(t("stkAddRule")) + "</button>");

  return '<div class="set-sec"><h3>' + escapeHtml(t("stkIngredients")) + "</h3></div>" +
    '<div class="stk-list">' + itemsHtml + addHtml + "</div>" +
    '<div class="set-sec"><h3>' + escapeHtml(t("stkRecipes")) + "</h3></div>" +
    '<p class="hint stk-pad">' + escapeHtml(t("stkRecipeHint")) + "</p>" +
    '<div class="stk-list">' + recipesHtml + notCounted + "</div>" +
    '<div class="set-sec"><h3>' + escapeHtml(t("stkCookRules")) + "</h3></div>" +
    '<p class="hint stk-pad">' + escapeHtml(t("stkCookRulesHint")) + "</p>" +
    '<div class="stk-list stk-last">' + cookHtml + "</div>";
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
  if (["kiraan", "beli", "tetapan"].indexOf(StockUI.tab) < 0) StockUI.tab = "kiraan";
  const plan = stockPlan(DataAPI.listOrders(), StockAPI.st);
  const body = StockUI.tab === "kiraan" ? stockCountHtml() : (StockUI.tab === "beli" ? stockBuyHtml(plan) : stockSettingsHtml());
  el.innerHTML = stockTabsHtml(plan) + '<div class="stk-body" data-stk-pane="' + StockUI.tab + '">' + body + "</div>";
  if (typeof renderDrawer === "function") renderDrawer();
}

function stockErr(e) {
  if (typeof ownerActionError === "function") ownerActionError(e);
  else showAppToast((e && e.message) || "Error", 3500);
}
function stockSetTab(tab) {
  StockUI.tab = tab;
  try { localStorage.setItem(STOCK_TAB_KEY, tab); } catch (e) {}
  renderStok();
  window.scrollTo(0, 0);
}
function stockReadItemForm(root) {
  const f = Object.assign({}, StockUI.editItem);
  root.querySelectorAll("[data-f]").forEach((inp) => { f[inp.getAttribute("data-f")] = inp.value.trim(); });
  return f;
}
function stockReadRuleForm(root) {
  const er = StockUI.editRule;
  if (!er) return;
  root.querySelectorAll("[data-stk-line-item]").forEach((s) => { const ix = Number(s.getAttribute("data-stk-line-item")); if (er.lines[ix]) er.lines[ix].item_id = s.value; });
  root.querySelectorAll("[data-stk-line-qty]").forEach((s) => { const ix = Number(s.getAttribute("data-stk-line-qty")); if (er.lines[ix]) er.lines[ix].qty = s.value; });
  const opt = root.querySelector("[data-stk-rule-opt]");
  if (opt) er.target = opt.value;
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
    const form = e.target.closest("[data-stk-form]");
    if (form && StockUI.editItem) {
      const f = stockReadItemForm(form);
      const lbl = form.querySelector("[data-stk-per-lbl]");
      if (lbl) lbl.textContent = t("stkPerUnit", { u: f.unit || "unit" });
      const w = form.querySelector("[data-stk-use-warn]");
      if (w) {
        const ch = f.id && f.hasRules && ((f.use_unit || "") !== (f.orig_use_unit || "") || String(f.per_unit || "") !== String(f.orig_per_unit || ""));
        w.classList.toggle("hidden", !ch);
      }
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
    if (e.target.closest("[data-stk-line-item]") || e.target.closest("[data-stk-rule-opt]")) {
      stockReadRuleForm(el);
      renderStok();
    }
  });
  el.addEventListener("click", async (e) => {
    const b = (sel) => e.target.closest(sel);
    let x;
    if ((x = b("[data-stk-retry]"))) { StockAPI.err = ""; renderStok(); return; }
    if ((x = b("[data-stk-tab]"))) { stockSetTab(x.getAttribute("data-stk-tab")); return; }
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
        stockSetTab("beli");
      } catch (err) { x.disabled = false; stockErr(err); }
      return;
    }
    if ((x = b("[data-stk-cook]"))) {
      try { cookDate = x.getAttribute("data-stk-cook"); } catch (err) {}
      showView("cook");
      return;
    }
    if ((x = b("[data-stk-move]"))) {
      x.disabled = true;
      try { await StockAPI.moveItem(x.getAttribute("data-stk-move"), Number(x.getAttribute("data-d"))); renderStok(); } catch (err) { x.disabled = false; stockErr(err); }
      return;
    }
    if ((x = b("[data-stk-active]"))) {
      const it = stockItemById(x.getAttribute("data-stk-active"));
      if (!it) return;
      x.disabled = true;
      try { await StockAPI.setActive(it.id, it.active === false); StockUI.draft = null; renderStok(); } catch (err) { x.disabled = false; stockErr(err); }
      return;
    }
    if ((x = b("[data-stk-item-edit]"))) {
      const it = stockItemById(x.getAttribute("data-stk-item-edit"));
      if (!it) return;
      StockUI.editRule = null;
      StockUI.editItem = { id: it.id, name_bm: it.name_bm, name_en: it.name_en || "", unit: it.unit, safety_qty: Number(it.safety_qty) || 0,
        use_unit: it.use_unit || "", per_unit: it.per_unit != null ? Number(it.per_unit) : "",
        orig_use_unit: it.use_unit || "", orig_per_unit: it.per_unit != null ? Number(it.per_unit) : "", orig_unit: it.unit,
        hasRules: (StockAPI.st.recipes || []).some((r) => !r.deleted_at && String(r.item_id) === String(it.id)) };
      renderStok();
      return;
    }
    if ((x = b("[data-stk-item-new]"))) {
      StockUI.editRule = null;
      StockUI.editItem = { id: null, name_bm: "", name_en: "", unit: "", safety_qty: 0, use_unit: "", per_unit: "" };
      renderStok();
      const f = el.querySelector("#stkFBm");
      if (f) f.focus();
      return;
    }
    if ((x = b("[data-stk-item-cancel]"))) { StockUI.editItem = null; renderStok(); return; }
    if ((x = b("[data-stk-item-save]"))) {
      const f = stockReadItemForm(x.closest("[data-stk-form]"));
      if (!f.name_bm || !f.unit) { showAppToast(t("stkErrName"), 3000); return; }
      const per = Number(f.per_unit);
      if ((f.use_unit && !(per > 0)) || (!f.use_unit && f.per_unit !== "" && f.per_unit != null)) { showAppToast(t("stkErrUse", { u: f.unit }), 3500); return; }
      if (!(Number(f.safety_qty) >= 0) || f.safety_qty === "") { showAppToast(t("stkErrSafety"), 3000); return; }
      const warn = f.id && f.hasRules && ((f.use_unit || "") !== (f.orig_use_unit || "") || String(f.per_unit || "") !== String(f.orig_per_unit || ""));
      x.disabled = true;
      try {
        await StockAPI.saveItem(f);
        StockUI.editItem = null;
        StockUI.draft = null;
        showAppToast(warn ? t("stkUseUnitWarn", { u: f.orig_use_unit || f.orig_unit || f.unit }) : t("stkItemSaved"), warn ? 4500 : 2500);
        renderStok();
      } catch (err) { x.disabled = false; stockErr(err); }
      return;
    }
    if ((x = b("[data-stk-rule-open]"))) {
      const type = x.getAttribute("data-stk-rule-open"), target = x.getAttribute("data-target");
      const lines = stockRuleLines(type, target).map((r) => ({ item_id: String(r.item_id), qty: stockNum(r.qty) }));
      const first = stockActiveItems(StockAPI.st.items)[0];
      if (!lines.length && first) lines.push({ item_id: String(first.id), qty: "1" });
      StockUI.editItem = null;
      StockUI.editRule = { type: type, target: target, oldTarget: target, lines: lines, isNew: false };
      renderStok();
      return;
    }
    if ((x = b("[data-stk-rule-new]"))) {
      const first = stockActiveItems(StockAPI.st.items)[0];
      StockUI.editItem = null;
      StockUI.editRule = { type: "cook", target: "", oldTarget: "", lines: first ? [{ item_id: String(first.id), qty: "1" }] : [], isNew: true };
      renderStok();
      return;
    }
    if ((x = b("[data-stk-line-add]"))) {
      stockReadRuleForm(el);
      const first = stockActiveItems(StockAPI.st.items)[0];
      if (first) StockUI.editRule.lines.push({ item_id: String(first.id), qty: "1" });
      renderStok();
      return;
    }
    if ((x = b("[data-stk-line-del]"))) {
      stockReadRuleForm(el);
      StockUI.editRule.lines.splice(Number(x.getAttribute("data-stk-line-del")), 1);
      renderStok();
      return;
    }
    if ((x = b("[data-stk-rule-cancel]"))) { StockUI.editRule = null; renderStok(); return; }
    if ((x = b("[data-stk-rule-save]"))) {
      stockReadRuleForm(el);
      const er = StockUI.editRule;
      const good = er.lines.filter((l) => l.item_id && Number(l.qty) > 0);
      if (er.type === "cook" && (!er.target || !good.length)) { showAppToast(t("stkErrRule"), 3000); return; }
      x.disabled = true;
      try {
        await StockAPI.saveRule(er.type, er.target, good, er.oldTarget);
        StockUI.editRule = null;
        showAppToast(t("stkRecipeSaved"), 2500);
        renderStok();
      } catch (err) { x.disabled = false; stockErr(err); }
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && typeof view !== "undefined" && view === "stok") stockSync(true);
  });
}
