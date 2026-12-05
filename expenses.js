/* Belanja (expenses) + Untung Rugi for the owner app.
   Live: Supabase slc_expenses (+ lines, recurring) and slc-receipt-ocr (Groq vision).
   No backend (local mode): localStorage fallback, same as orders. */

Object.assign(I18N.ms, {
  secFinance: "Kewangan",
  expenses: "Belanja",
  pnl: "Untung Rugi",
  expAdd: "Tambah belanja",
  expAddPhoto: "Ambil gambar resit",
  expAddPhotoSub: "AI baca tarikh, kedai dan jumlah. Owner semak sebelum simpan.",
  expAddGallery: "Pilih dari galeri",
  expAddGallerySub: "Pilih gambar resit yang sudah ada dalam telefon.",
  expAddManual: "Isi manual",
  expAddManualSub: "Untuk belanja tanpa resit, contohnya beli di pasar.",
  expTitleReview: "Semak resit",
  expTitleManual: "Isi manual",
  expTitleEdit: "Edit belanja",
  expTotalToday: "Jumlah belanja hari ini",
  expTotalWeek: "Jumlah belanja minggu ini",
  expTotalMonth: "Jumlah belanja bulan ini",
  expTotalLastMonth: "Jumlah belanja bulan lepas",
  expTotalRange: "Jumlah belanja {from} – {to}",
  expRangeRequired: "Pilih tarikh Dari dan Hingga.",
  expRangeOrder: "Tarikh Dari mesti sama atau sebelum Hingga.",
  expRecords: "{n} rekod",
  expEmpty: "Belum ada belanja dalam tempoh ini. Tekan Tambah belanja untuk mula.",
  expLoading: "Memuatkan…",
  expRecurringBadge: "Berulang",
  expAiBanner: "Dibaca oleh AI — sila semak",
  expAiReading: "AI sedang baca resit…",
  expAiFail: "AI tak dapat baca resit ini. Sila isi sendiri.",
  expAiNeedLogin: "Baca resit dengan AI perlukan log masuk owner. Sila isi sendiri.",
  expDate: "Tarikh",
  expAmount: "Jumlah (RM)",
  expVendor: "Kedai / Pembekal",
  expCategory: "Kategori",
  expAiSuggest: "Cadangan AI: {c}",
  expSplit: "Pecahkan ikut item",
  expSplitSub: "Guna bila satu resit ada barang bercampur",
  expItemsDetected: "Item dikesan",
  expItemsSplit: "Item (pecahkan kategori)",
  expItemsTotal: "Jumlah",
  expSplitMismatch: "Jumlah item {a} tidak sama dengan jumlah resit {b}. Baki dikira dalam kategori utama.",
  expNote: "Nota",
  expAttach: "Lampirkan gambar (pilihan)",
  expAttachChange: "Tukar gambar",
  expRecurring: "Belanja berulang setiap bulan",
  expRecurringSub: "Masuk sendiri pada hari yang sama",
  expRecurringDay: "Hari setiap bulan",
  expDup: "Resit serupa dah wujud: {list}",
  expDupConfirmTitle: "Resit serupa dah wujud",
  expDupConfirm: "Simpan juga?",
  expSave: "Simpan",
  expSaved: "Belanja disimpan",
  expDeleted: "Belanja dipadam",
  expDelete: "Padam belanja",
  expDeleteConfirm: "Padam rekod belanja ini?",
  expDeleteRecurring: "Padam rekod ini dan hentikan belanja berulang?",
  expNeedAmount: "Sila isi jumlah.",
  expAmountInvalid: "Jumlah tidak sah. Guna nombor sahaja, contoh 1,250.50 atau 12.50.",
  expAmountZero: "Jumlah mesti lebih daripada RM 0.",
  expAmountMax: "Jumlah maksimum ialah RM 999,999.99.",
  expReplace: "Tukar gambar resit",
  expNeedDate: "Sila isi tarikh.",
  expSaveFail: "Gagal simpan: {e}",
  catBahan: "Bahan mentah",
  catPack: "Pembungkusan",
  catGas: "Gas & utiliti",
  catGaji: "Gaji",
  catSewa: "Sewa",
  catLain: "Lain-lain",
  pnlProfitToday: "Untung hari ini",
  pnlProfitWeek: "Untung minggu ini",
  pnlProfitMonth: "Untung bulan ini",
  pnlProfitLastMonth: "Untung bulan lepas",
  pnlProfitRange: "Untung {from}–{to}",
  pnlLossToday: "Rugi hari ini",
  pnlLossWeek: "Rugi minggu ini",
  pnlLossMonth: "Rugi bulan ini",
  pnlLossLastMonth: "Rugi bulan lepas",
  pnlLossRange: "Rugi {from}–{to}",
  pnlFormula: "Jualan {a} − Belanja {b}",
  pnlMargin: "Margin {p}",
  dashSalesExp: "Jualan {a} · Belanja {b}",
  dashNoExp: "Belum ada belanja direkod",
  pnlVsToday: "berbanding semalam",
  pnlVsWeek: "berbanding minggu lepas",
  pnlVsMonth: "berbanding bulan lepas",
  pnlVsLastMonth: "berbanding bulan sebelumnya",
  pnlVsRange: "berbanding tempoh sebelumnya",
  pnlBreakdown: "Pecahan",
  pnlSales: "Jualan",
  pnlSalesNote: "Tidak termasuk caj rider",
  pnlExpenses: "Belanja",
  pnlNoExp: "Tiada belanja dalam tempoh ini.",
  pnlRiderNote: "Caj rider tak dikira (dibayar kepada rider)"
});
Object.assign(I18N.en, {
  secFinance: "Finance",
  expenses: "Expenses",
  pnl: "Profit & Loss",
  expAdd: "Add expense",
  expAddPhoto: "Take receipt photo",
  expAddPhotoSub: "AI reads the date, shop and total. Owner checks before saving.",
  expAddGallery: "Choose from gallery",
  expAddGallerySub: "Use a receipt photo already on your phone.",
  expAddManual: "Enter manually",
  expAddManualSub: "For spending without a receipt, like the market.",
  expTitleReview: "Review receipt",
  expTitleManual: "Manual entry",
  expTitleEdit: "Edit expense",
  expTotalToday: "Total spent today",
  expTotalWeek: "Total spent this week",
  expTotalMonth: "Total spent this month",
  expTotalLastMonth: "Total spent last month",
  expTotalRange: "Total spent {from} – {to}",
  expRangeRequired: "Pick both From and To dates.",
  expRangeOrder: "From must be on or before To.",
  expRecords: "{n} records",
  expEmpty: "No expenses in this period yet. Tap Add expense to start.",
  expLoading: "Loading…",
  expRecurringBadge: "Recurring",
  expAiBanner: "Read by AI — please check",
  expAiReading: "AI is reading the receipt…",
  expAiFail: "AI could not read this receipt. Please fill it in.",
  expAiNeedLogin: "AI receipt reading needs the owner sign-in. Please fill it in.",
  expDate: "Date",
  expAmount: "Total (RM)",
  expVendor: "Shop / Supplier",
  expCategory: "Category",
  expAiSuggest: "AI suggests: {c}",
  expSplit: "Split by item",
  expSplitSub: "Use when one receipt has mixed items",
  expItemsDetected: "Items found",
  expItemsSplit: "Items (split categories)",
  expItemsTotal: "Total",
  expSplitMismatch: "Items add up to {a}, receipt total is {b}. The difference goes to the main category.",
  expNote: "Note",
  expAttach: "Attach photo (optional)",
  expAttachChange: "Change photo",
  expRecurring: "Repeat every month",
  expRecurringSub: "Added automatically on the same day",
  expRecurringDay: "Day of month",
  expDup: "Similar receipt already saved: {list}",
  expDupConfirmTitle: "Similar receipt already saved",
  expDupConfirm: "Save anyway?",
  expSave: "Save",
  expSaved: "Expense saved",
  expDeleted: "Expense deleted",
  expDelete: "Delete expense",
  expDeleteConfirm: "Delete this expense?",
  expDeleteRecurring: "Delete this record and stop the monthly repeat?",
  expNeedAmount: "Please enter the total.",
  expAmountInvalid: "Invalid amount. Use numbers only, e.g. 1,250.50 or 12.50.",
  expAmountZero: "The amount must be more than RM 0.",
  expAmountMax: "The maximum amount is RM 999,999.99.",
  expReplace: "Replace receipt photo",
  expNeedDate: "Please enter the date.",
  expSaveFail: "Could not save: {e}",
  catBahan: "Ingredients",
  catPack: "Packaging",
  catGas: "Gas & utilities",
  catGaji: "Wages",
  catSewa: "Rent",
  catLain: "Other",
  pnlProfitToday: "Profit today",
  pnlProfitWeek: "Profit this week",
  pnlProfitMonth: "Profit this month",
  pnlProfitLastMonth: "Profit last month",
  pnlProfitRange: "Profit {from}–{to}",
  pnlLossToday: "Loss today",
  pnlLossWeek: "Loss this week",
  pnlLossMonth: "Loss this month",
  pnlLossLastMonth: "Loss last month",
  pnlLossRange: "Loss {from}–{to}",
  pnlFormula: "Sales {a} − Expenses {b}",
  pnlMargin: "Margin {p}",
  dashSalesExp: "Sales {a} · Expenses {b}",
  dashNoExp: "No expenses recorded yet",
  pnlVsToday: "vs yesterday",
  pnlVsWeek: "vs last week",
  pnlVsMonth: "vs last month",
  pnlVsLastMonth: "vs the month before",
  pnlVsRange: "vs the previous period",
  pnlBreakdown: "Breakdown",
  pnlSales: "Sales",
  pnlSalesNote: "Excludes rider fee",
  pnlExpenses: "Expenses",
  pnlNoExp: "No expenses in this period.",
  pnlRiderNote: "Rider fee not counted (paid to the rider)"
});

const EXP_CATS = [
  { key: "bahan_mentah", label: "catBahan", pill: "ok", bar: "bahan", icon: "receipt" },
  { key: "pembungkusan", label: "catPack", pill: "hantar", bar: "pack", icon: "bag" },
  { key: "gas_utiliti", label: "catGas", pill: "amber", bar: "gas", icon: "receipt" },
  { key: "gaji", label: "catGaji", pill: "info", bar: "gaji", icon: "users" },
  { key: "sewa", label: "catSewa", pill: "ambil", bar: "sewa", icon: "home" },
  { key: "lain_lain", label: "catLain", pill: "", bar: "lain", icon: "receipt" }
];
function expCat(key) { return EXP_CATS.find((c) => c.key === key) || EXP_CATS[5]; }
function expCatLabel(key) { return t(expCat(key).label); }
function expMoney(n) {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  const s = Math.abs(v).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (v < 0 ? "-" : "") + "RM " + s;
}
function expDdMm(iso) { return String(iso || "").slice(8, 10) + "/" + String(iso || "").slice(5, 7); }
function expDdMmYyyy(iso) { return expDdMm(iso) + "/" + String(iso || "").slice(0, 4); }
function expUuid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}
function expVendorKey(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
function expVendorSimilar(a, b) {
  const x = expVendorKey(a), y = expVendorKey(b);
  if (!x || !y) return !x && !y;
  if (x === y || x.indexOf(y) >= 0 || y.indexOf(x) >= 0) return true;
  const wa = String(a).toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  const wb = String(b).toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  return wa.some((w) => wb.indexOf(w) >= 0);
}

function expToast(msg) {
  let el = document.getElementById("expToast");
  if (!el) { el = document.createElement("div"); el.id = "expToast"; el.className = "exp-toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(expToast._t);
  expToast._t = setTimeout(() => el.classList.remove("show"), 2200);
}

/* ---------- data ---------- */
const EXP_LOCAL_KEY = "slc-expenses";
const EXP_LOCAL_REC_KEY = "slc-expense-recurring";
const EXP_PERIOD_KEY = "slc-exp-period";
const EXP_PERIOD_FROM_KEY = "slc-exp-period-from";
const EXP_PERIOD_TO_KEY = "slc-exp-period-to";

const ExpenseAPI = {
  _genDone: false,
  _rows: [],
  _urlCache: {},
  live: function () { return !!(DataAPI.live() && DataAPI.getSession()); },
  _readLocal: function (k) { try { const a = JSON.parse(localStorage.getItem(k) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } },
  _writeLocal: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v || [])); } catch (e) {} },
  _genLocal: function () {
    const today = todayISO();
    const rows = ExpenseAPI._readLocal(EXP_LOCAL_KEY);
    const recs = ExpenseAPI._readLocal(EXP_LOCAL_REC_KEY);
    let changed = false;
    recs.filter((r) => r.active).forEach((r) => {
      let m = r.start_month;
      while (m <= startOfMonthISO(today)) {
        const d = m.slice(0, 8) + String(r.day_of_month).padStart(2, "0");
        if (d <= today && !rows.some((x) => x.recurring_id === r.id && x.recurring_month === m)) {
          rows.push({ id: expUuid(), expense_date: d, vendor: r.vendor, total: r.amount, category: r.category,
            note: r.note || "", source: "recurring", recurring_id: r.id, recurring_month: m, lines: [], created_at: new Date().toISOString() });
          changed = true;
        }
        m = startOfMonthISO(addDaysISO(m, 32));
      }
    });
    if (changed) ExpenseAPI._writeLocal(EXP_LOCAL_KEY, rows);
  },
  generate: async function () {
    if (ExpenseAPI._genDone) return;
    ExpenseAPI._genDone = true;
    if (ExpenseAPI.live()) {
      try { await DataAPI.client().rpc("slc_owner_generate_recurring"); } catch (e) { ExpenseAPI._genDone = false; }
    } else {
      ExpenseAPI._genLocal();
    }
  },
  _mapLive: function (r) {
    return {
      id: r.id, expense_date: r.expense_date, vendor: r.vendor || "", total: Number(r.total) || 0,
      category: r.category, is_split: !!r.is_split, note: r.note || "", source: r.source,
      receipt_path: r.receipt_path || "", recurring_id: r.recurring_id || null, recurring_month: r.recurring_month || null,
      recurring_active: r.slc_expense_recurring ? !!r.slc_expense_recurring.active : false,
      recurring_day: r.slc_expense_recurring ? r.slc_expense_recurring.day_of_month : null,
      lines: (r.slc_expense_lines || []).slice().sort((a, b) => a.sort - b.sort).map((l) => ({
        name: l.name, qty: l.qty != null ? Number(l.qty) : null, amount: Number(l.amount) || 0, category: l.category })),
      created_at: r.created_at
    };
  },
  list: async function (range) {
    await ExpenseAPI.generate();
    let rows;
    if (ExpenseAPI.live()) {
      const { data, error } = await DataAPI.client().from("slc_expenses")
        .select("*, slc_expense_lines(*), slc_expense_recurring(active, day_of_month)")
        .gte("expense_date", range.from).lte("expense_date", range.to)
        .order("expense_date", { ascending: false }).order("created_at", { ascending: false });
      if (error) throw error;
      rows = (data || []).map(ExpenseAPI._mapLive);
    } else {
      const recs = ExpenseAPI._readLocal(EXP_LOCAL_REC_KEY);
      rows = ExpenseAPI._readLocal(EXP_LOCAL_KEY)
        .filter((r) => dateInRange(r.expense_date, range.from, range.to))
        .map((r) => {
          const rec = recs.find((x) => x.id === r.recurring_id);
          return Object.assign({}, r, { recurring_active: !!(rec && rec.active), recurring_day: rec ? rec.day_of_month : null });
        })
        .sort((a, b) => String(b.expense_date + b.created_at).localeCompare(String(a.expense_date + a.created_at)));
    }
    ExpenseAPI._rows = rows;
    return rows;
  },
  findDuplicates: async function (date, total, vendor, excludeId) {
    if (!date || !(Number(total) > 0)) return [];
    let rows;
    const amt = Math.round(Number(total) * 100) / 100;
    if (ExpenseAPI.live()) {
      const { data } = await DataAPI.client().from("slc_expenses").select("id, expense_date, vendor, total")
        .eq("expense_date", date).eq("total", amt);
      rows = data || [];
    } else {
      rows = ExpenseAPI._readLocal(EXP_LOCAL_KEY).filter((r) => r.expense_date === date && Math.round(Number(r.total) * 100) / 100 === amt);
    }
    return rows.filter((r) => r.id !== excludeId && expVendorSimilar(r.vendor, vendor));
  },
  signedUrl: async function (path) {
    if (!path) return "";
    if (/^data:/.test(path)) return path;
    if (ExpenseAPI._urlCache[path]) return ExpenseAPI._urlCache[path];
    if (!ExpenseAPI.live()) return "";
    const { data, error } = await DataAPI.client().storage.from("slc-expense-receipts").createSignedUrl(path, 3600);
    if (error || !data) return "";
    ExpenseAPI._urlCache[path] = data.signedUrl;
    return data.signedUrl;
  },
  readReceipt: async function (blob) {
    if (!ExpenseAPI.live()) throw new Error("need-login");
    const b64 = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result).replace(/^data:[^,]+,/, ""));
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(blob);
    });
    const { data, error } = await DataAPI.client().functions.invoke("slc-receipt-ocr", {
      body: { image_base64: b64, mime_type: blob.type || "image/jpeg" }
    });
    const status = (error && (error.status || (error.context && error.context.status))) || (data && data.code === "owner_only" ? 403 : 0);
    if (status === 401 || status === 403 || (data && data.code === "owner_only") || (data && /unauthorized|owner only/i.test(String(data.error || "")))) {
      throw new Error("need-login");
    }
    if (error) throw error;
    if (!data || !data.success) throw new Error((data && data.error) || "ocr-failed");
    return data.data;
  },
  save: async function (rec, image, oldReceiptPath) {
    if (ExpenseAPI.live()) {
      const sb = DataAPI.client();
      let uploaded = "";
      const p = Object.assign({}, rec);
      if (image && image.blob) {
        const path = CONFIG.mcoreTenantId + "/" + String(rec.expense_date).slice(0, 7) + "/" + expUuid() + ".jpg";
        const up = await sb.storage.from("slc-expense-receipts").upload(path, image.blob, { contentType: "image/jpeg", upsert: false });
        if (up.error) throw up.error;
        uploaded = path;
        p.receipt_path = path;
      }
      const { data, error } = await sb.rpc("slc_owner_save_expense", { p: p });
      if (error) {
        if (uploaded) { try { await sb.storage.from("slc-expense-receipts").remove([uploaded]); } catch (e) {} }
        throw error;
      }
      /* receipt replaced: drop the old file so it is not left orphaned in storage */
      if (uploaded && oldReceiptPath && oldReceiptPath !== uploaded) {
        try { await sb.storage.from("slc-expense-receipts").remove([oldReceiptPath]); } catch (e) {}
        delete ExpenseAPI._urlCache[oldReceiptPath];
      }
      return data;
    }
    const rows = ExpenseAPI._readLocal(EXP_LOCAL_KEY);
    const recs = ExpenseAPI._readLocal(EXP_LOCAL_REC_KEY);
    let thumb = "";
    if (image && image.thumb) {
      thumb = await new Promise((resolve) => { const fr = new FileReader(); fr.onload = () => resolve(String(fr.result)); fr.onerror = () => resolve(""); fr.readAsDataURL(image.thumb); });
    }
    const month = startOfMonthISO(rec.expense_date);
    let row = rec.id ? rows.find((r) => r.id === rec.id) : null;
    if (!row) { row = { id: expUuid(), created_at: new Date().toISOString(), source: rec.source || "manual" }; rows.push(row); }
    Object.assign(row, {
      expense_date: rec.expense_date, vendor: rec.vendor || "", total: Number(rec.total) || 0, category: rec.category,
      is_split: !!rec.is_split, note: rec.note || "", lines: rec.lines || [], ai_raw: rec.ai_raw || null
    });
    if (thumb) row.receipt_path = thumb;
    const day = Math.max(1, Math.min(28, Number(rec.recurring_day) || Number(String(rec.expense_date).slice(8, 10)) || 1));
    if (rec.recurring) {
      let tpl = row.recurring_id ? recs.find((r) => r.id === row.recurring_id) : null;
      if (!tpl) { tpl = { id: expUuid(), start_month: month }; recs.push(tpl); row.recurring_id = tpl.id; row.recurring_month = month; }
      Object.assign(tpl, { vendor: row.vendor, amount: row.total, category: row.category, note: row.note, day_of_month: day, active: true });
    } else if (row.recurring_id) {
      const tpl = recs.find((r) => r.id === row.recurring_id);
      if (tpl) tpl.active = false;
    }
    ExpenseAPI._writeLocal(EXP_LOCAL_KEY, rows);
    ExpenseAPI._writeLocal(EXP_LOCAL_REC_KEY, recs);
    return row.id;
  },
  remove: async function (id, stopRecurring) {
    if (ExpenseAPI.live()) {
      const sb = DataAPI.client();
      const { data, error } = await sb.rpc("slc_owner_delete_expense", { p_id: id, p_stop_recurring: !!stopRecurring });
      if (error) throw error;
      const path = data && data.receipt_path;
      if (path) { try { await sb.storage.from("slc-expense-receipts").remove([path]); } catch (e) {} delete ExpenseAPI._urlCache[path]; }
      return true;
    }
    const rows = ExpenseAPI._readLocal(EXP_LOCAL_KEY);
    const row = rows.find((r) => r.id === id);
    if (row && stopRecurring && row.recurring_id) {
      const recs = ExpenseAPI._readLocal(EXP_LOCAL_REC_KEY);
      const tpl = recs.find((r) => r.id === row.recurring_id);
      if (tpl) tpl.active = false;
      ExpenseAPI._writeLocal(EXP_LOCAL_REC_KEY, recs);
    }
    ExpenseAPI._writeLocal(EXP_LOCAL_KEY, rows.filter((r) => r.id !== id));
    return true;
  }
};

/* Amount per category, split lines honoured; remainder goes to the main category. */
function expByCategory(rows) {
  const sums = {};
  (rows || []).forEach((r) => {
    let rest = Number(r.total) || 0;
    if (r.is_split && r.lines && r.lines.length) {
      r.lines.forEach((l) => {
        const a = Number(l.amount) || 0;
        sums[l.category] = (sums[l.category] || 0) + a;
        rest -= a;
      });
      rest = Math.round(rest * 100) / 100;
    }
    if (rest) sums[r.category] = (sums[r.category] || 0) + rest;
  });
  return sums;
}

/* ---------- period chips ---------- */
function expLoadPeriod() {
  let k = "month";
  try { k = localStorage.getItem(EXP_PERIOD_KEY) || "month"; } catch (e) {}
  return ["today", "week", "month", "last_month", "custom"].indexOf(k) >= 0 ? k : "month";
}
function expRange() {
  const k = expLoadPeriod();
  if (k === "custom") {
    let from = "", to = "";
    try { from = localStorage.getItem(EXP_PERIOD_FROM_KEY) || ""; to = localStorage.getItem(EXP_PERIOD_TO_KEY) || ""; } catch (e) {}
    return dashPeriodRange("custom", from, to);
  }
  return dashPeriodRange(k);
}
function expPeriodKeySuffix(kind) { return ({ today: "Today", week: "Week", month: "Month", last_month: "LastMonth", custom: "Range" })[kind] || "Month"; }
function expSyncPeriodFromDash(range) {
  if (!range) return;
  try {
    if (range.kind === "custom") {
      localStorage.setItem(EXP_PERIOD_KEY, "custom");
      localStorage.setItem(EXP_PERIOD_FROM_KEY, range.from || "");
      localStorage.setItem(EXP_PERIOD_TO_KEY, range.to || "");
    } else {
      localStorage.setItem(EXP_PERIOD_KEY, range.kind);
    }
  } catch (e) {}
}
function expRangeLabelParts(range) {
  const a = (range.from || "").slice(8, 10) + "/" + (range.from || "").slice(5, 7);
  const b = (range.to || "").slice(8, 10) + "/" + (range.to || "").slice(5, 7);
  return { from: a, to: b };
}
function expPeriodChips() {
  const cur = expLoadPeriod();
  const periods = [["today", t("periodToday")], ["week", t("periodWeek")], ["month", t("periodMonth")], ["last_month", t("periodLastMonth")], ["custom", t("periodCustom")]];
  let box = "";
  if (cur === "custom") {
    const r = expRange();
    box = '<div class="dash-range">' +
      "<label>" + escapeHtml(t("periodFrom")) + '<input type="date" class="field" data-exp-from value="' + escapeHtml(r.from) + '" /></label>' +
      "<label>" + escapeHtml(t("periodTo")) + '<input type="date" class="field" data-exp-to value="' + escapeHtml(r.to) + '" /></label>' +
      '<button type="button" class="btn-primary" data-exp-apply-range>' + escapeHtml(t("payApplyRange")) + "</button>" +
      '<p class="err" data-exp-range-err role="alert"></p></div>';
  }
  return '<div class="dash-filters"><div class="chips" role="tablist">' +
    periods.map((p) => '<button type="button" class="chip' + (cur === p[0] ? " on" : "") + '" data-exp-period="' + p[0] + '">' + escapeHtml(p[1]) + "</button>").join("") +
    "</div>" + box + "</div>";
}
/* Shared by the Belanja / P&L and Dashboard date pickers: both dates required, From <= To. Returns an i18n key or "". */
function slcRangeError(from, to) {
  if (!from || !to) return "expRangeRequired";
  if (from > to) return "expRangeOrder";
  return "";
}
function slcShowRangeErr(el, key) {
  if (typeof el === "string") el = document.getElementById(el);
  if (!el) return;
  el.textContent = key ? t(key) : "";
  el.classList.toggle("show", !!key);
}
/* Bring the active period chip into view inside its swipeable row (scrollLeft only: the page itself never jumps). */
function slcScrollActiveChip(root) {
  const chip = root && root.querySelector(".dash-filters .chips .chip.on");
  if (!chip) return;
  const row = chip.parentElement;
  const cr = row.getBoundingClientRect(), r = chip.getBoundingClientRect();
  if (r.right > cr.right) row.scrollLeft += r.right - cr.right + 8;
  else if (r.left < cr.left) row.scrollLeft -= cr.left - r.left + 8;
}
function expRangeSub(range) {
  if (range.kind === "month" || range.kind === "last_month") {
    return monthNameFull(Number(range.from.slice(5, 7)) - 1) + " " + range.from.slice(0, 4);
  }
  if (range.from === range.to) return expDdMmYyyy(range.from);
  return expDdMm(range.from) + " – " + expDdMm(range.to);
}

/* ---------- list ---------- */
let expRenderSeq = 0;
async function renderBelanja() {
  const el = document.getElementById("view-belanja");
  if (!el) return;
  const seq = ++expRenderSeq;
  const range = expRange();
  if (!el.innerHTML) { el.innerHTML = expPeriodChips() + '<p class="hint" style="padding:0 16px">' + t("expLoading") + "</p>"; slcScrollActiveChip(el); }
  let rows = [];
  try { rows = await ExpenseAPI.list(range); } catch (e) {
    if (seq !== expRenderSeq) return;
    el.innerHTML = expPeriodChips() + '<p class="hint" style="padding:0 16px">' + escapeHtml((e && e.message) || "Error") + "</p>";
    slcScrollActiveChip(el);
    return;
  }
  if (seq !== expRenderSeq) return;
  const total = rows.reduce((n, r) => n + (Number(r.total) || 0), 0);
  const sums = expByCategory(rows);
  const chips = EXP_CATS.filter((c) => sums[c.key]).map((c) =>
    '<span class="cat-sum">' + escapeHtml(t(c.label)) + ' <span class="amt">' + expMoney(sums[c.key]) + "</span></span>").join("");
  const cards = rows.map((r) => {
    const c = expCat(r.category);
    const th = r.receipt_path
      ? '<img class="exp-thumb" data-exp-thumb="' + escapeHtml(r.receipt_path) + '" alt="" />'
      : '<span class="exp-thumb">' + icon(c.icon, 22) + "</span>";
    const badges = '<span class="spill ' + c.pill + '">' + escapeHtml(t(c.label)) + "</span>" +
      (r.is_split ? '<span class="spill">' + escapeHtml(t("expSplit")) + "</span>" : "") +
      (r.recurring_id && (r.recurring_active || r.source === "recurring") ? '<span class="spill info">' + escapeHtml(t("expRecurringBadge")) + "</span>" : "");
    return '<button type="button" class="exp-card" data-exp-open="' + escapeHtml(r.id) + '">' + th +
      '<div><div class="oname">' + escapeHtml(r.vendor || t(c.label)) + '</div><div class="ometa">' + expDdMmYyyy(r.expense_date) + "</div>" +
      '<div class="pills">' + badges + "</div></div>" +
      '<div class="oamt">' + expMoney(r.total) + "</div></button>";
  }).join("");
  el.innerHTML = expPeriodChips() +
    '<div class="exp-total"><div class="lbl">' + escapeHtml(t("expTotal" + expPeriodKeySuffix(range.kind), range.kind === "custom" ? expRangeLabelParts(range) : undefined)) + '</div>' +
    '<div class="num">' + expMoney(total) + '</div><div class="sub">' + escapeHtml(t("expRecords", { n: rows.length })) + " · " + escapeHtml(expRangeSub(range)) + "</div></div>" +
    (chips ? '<div class="cat-summary">' + chips + "</div>" : "") +
    '<div class="exp-list">' + (cards || '<p class="hint" style="padding:0 16px">' + escapeHtml(t("expEmpty")) + "</p>") + "</div>";
  slcScrollActiveChip(el);
  el.querySelectorAll("img[data-exp-thumb]").forEach(async (img) => {
    const u = await ExpenseAPI.signedUrl(img.getAttribute("data-exp-thumb"));
    if (u) img.src = u; else img.replaceWith(Object.assign(document.createElement("span"), { className: "exp-thumb", innerHTML: icon("receipt", 22) }));
  });
}

async function pnlFigures(range, method) {
  const rows = await ExpenseAPI.list(range);
  const payRows = (typeof paymentsInFilter === "function")
    ? paymentsInFilter(DataAPI.listOrders(), range, method || "all")
    : [];
  const sales = Math.round(((typeof moneyInParts === "function") ? moneyInParts(payRows).food : payRows.reduce((n, r) => n + (Number(r.amount) || 0), 0)) * 100) / 100;
  const spent = Math.round(rows.reduce((n, r) => n + (Number(r.total) || 0), 0) * 100) / 100;
  const profit = Math.round((sales - spent) * 100) / 100;
  const margin = sales > 0 ? (profit / sales * 100) : null;
  return { rows: rows, sales: sales, spent: spent, profit: profit, margin: margin, hasExpenses: rows.length > 0 };
}
function pnlMarginText(margin) {
  return margin == null ? "—" : (margin < 0 ? "−" : "") + Math.abs(margin).toFixed(1) + "%";
}
function pnlTitle(loss, range) {
  const suffix = expPeriodKeySuffix(range.kind);
  const key = (loss ? "pnlLoss" : "pnlProfit") + suffix;
  return suffix === "Range" ? t(key, expRangeLabelParts(range)) : t(key);
}
function dashProfitVsLabel(kind) {
  const map = { today: "pnlVsToday", week: "pnlVsWeek", month: "pnlVsMonth", last_month: "pnlVsLastMonth", custom: "pnlVsRange" };
  return t(map[kind] || "pnlVsMonth");
}
function dashProfitPlaceholder(range) {
  const lbl = pnlTitle(false, range || { kind: "month" });
  return '<button type="button" class="stat-card tone-profit" data-open-pnl="1" id="dashProfitCard" aria-label="' + escapeHtml(t("pnl")) + '">' +
    iconTile("trendup", "green") +
    '<div class="lbl">' + escapeHtml(lbl) + '</div><div class="num">…</div></button>';
}
function dashProfitCardHtml(fig, range, prev) {
  const empty = !fig.hasExpenses;
  const loss = !empty && fig.profit < 0;
  const tone = loss ? "tone-loss" : "tone-profit";
  const ic = loss ? "trenddown" : "trendup";
  const icTone = loss ? "pink" : "green";
  let body;
  if (empty) {
    body = '<div class="num">' + expMoney(fig.sales) + "</div>" +
      '<div class="sub">' + escapeHtml(t("pnlSales")) + " " + expMoney(fig.sales) + "</div>" +
      '<div class="empty-note">' + escapeHtml(t("dashNoExp")) + "</div>";
  } else {
    let delta = "";
    if (prev) {
      const d = Math.round((fig.profit - prev.profit) * 100) / 100;
      const cls = d > 0 ? "up" : (d < 0 ? "down" : "");
      const arrow = d > 0 ? "▲ " : (d < 0 ? "▼ " : "");
      delta = '<div class="delta ' + cls + '">' + arrow + expMoney(Math.abs(d)) + " " + escapeHtml(dashProfitVsLabel(range.kind)) + "</div>";
    }
    body = '<div class="num">' + expMoney(Math.abs(fig.profit)) + "</div>" +
      '<div class="sub">' + escapeHtml(t("dashSalesExp", { a: expMoney(fig.sales), b: expMoney(fig.spent) })) + "</div>" +
      '<div class="sub">' + escapeHtml(t("pnlMargin", { p: pnlMarginText(fig.margin) })) + "</div>" +
      delta;
  }
  return '<button type="button" class="stat-card ' + tone + '" data-open-pnl="1" id="dashProfitCard" aria-label="' + escapeHtml(t("pnl")) + '">' +
    iconTile(ic, icTone) +
    '<div class="lbl">' + escapeHtml(pnlTitle(loss, range)) + "</div>" + body + "</button>";
}
let dashProfitSeq = 0;
async function fillDashProfitCard(range, method) {
  const seq = ++dashProfitSeq;
  try {
    const fig = await pnlFigures(range, method);
    let prev = null;
    if (fig.hasExpenses && typeof previousEquivalentRange === "function") {
      const pr = previousEquivalentRange(range);
      if (pr) {
        try { prev = await pnlFigures(pr, method); } catch (e) { prev = null; }
      }
    }
    if (seq !== dashProfitSeq) return;
    const el = document.getElementById("dashProfitCard");
    if (el) el.outerHTML = dashProfitCardHtml(fig, range, prev);
  } catch (e) {
    if (seq !== dashProfitSeq) return;
    const el = document.getElementById("dashProfitCard");
    if (!el) return;
    el.outerHTML = '<button type="button" class="stat-card tone-profit" data-open-pnl="1" id="dashProfitCard" aria-label="' + escapeHtml(t("pnl")) + '">' +
      iconTile("trendup", "green") + '<div class="lbl">' + escapeHtml(t("pnl")) + "</div>" +
      '<div class="sub">' + escapeHtml((e && e.message) || "Error") + "</div></button>";
  }
}

/* ---------- P&L ---------- */
async function renderPnl() {
  const el = document.getElementById("view-pnl");
  if (!el) return;
  const seq = ++expRenderSeq;
  const range = expRange();
  if (!el.innerHTML) { el.innerHTML = expPeriodChips() + '<p class="hint" style="padding:0 16px">' + t("expLoading") + "</p>"; slcScrollActiveChip(el); }
  let fig;
  try { fig = await pnlFigures(range, "all"); } catch (e) {
    if (seq !== expRenderSeq) return;
    el.innerHTML = expPeriodChips() + '<p class="hint" style="padding:0 16px">' + escapeHtml((e && e.message) || "Error") + "</p>";
    slcScrollActiveChip(el);
    return;
  }
  if (seq !== expRenderSeq) return;
  const rows = fig.rows;
  const sales = fig.sales;
  const spent = fig.spent;
  const profit = fig.profit;
  const loss = profit < 0;
  const marginTxt = pnlMarginText(fig.margin);
  const sums = expByCategory(rows);
  const cats = EXP_CATS.filter((c) => sums[c.key]).sort((a, b) => sums[b.key] - sums[a.key]);
  const bars = cats.map((c) => {
    const pct = spent > 0 ? Math.max(1.5, Math.min(100, sums[c.key] / spent * 100)) : 0;
    return '<div class="bar-row"><div class="bar-top"><span>' + escapeHtml(t(c.label)) + '</span><span class="amt">' + expMoney(sums[c.key]) + "</span></div>" +
      '<div class="bar-track"><div class="bar-fill ' + c.bar + '" style="width:' + pct.toFixed(1) + '%"></div></div></div>';
  }).join("");
  el.innerHTML = expPeriodChips() +
    '<div class="pnl-card ' + (loss ? "bad" : "ok") + '">' +
    '<div class="lbl">' + escapeHtml(pnlTitle(loss, range)) + "</div>" +
    '<div class="num">' + expMoney(Math.abs(profit)) + "</div>" +
    '<div class="formula">' + escapeHtml(t("pnlFormula", { a: expMoney(sales), b: expMoney(spent) })) + "</div>" +
    '<div class="margin">' + escapeHtml(t("pnlMargin", { p: marginTxt })) + "</div></div>" +
    '<div class="break-card"><h3>' + escapeHtml(t("pnlBreakdown")) + "</h3>" +
    '<div class="jualan-block"><div class="jualan-row"><span>' + escapeHtml(t("pnlSales")) + "</span><span>" + expMoney(sales) + "</span></div>" +
    '<div class="jualan-note">' + escapeHtml(t("pnlSalesNote")) + "</div></div>" +
    '<div class="belanja-head"><span>' + escapeHtml(t("pnlExpenses")) + "</span><span>" + expMoney(spent) + "</span></div>" +
    (bars || '<p class="hint">' + escapeHtml(t("pnlNoExp")) + "</p>") + "</div>" +
    '<p class="rider-note">' + escapeHtml(t("pnlRiderNote")) + "</p>";
  slcScrollActiveChip(el);
}

/* ---------- form ---------- */
let expForm = null;

function expCatOptions(sel) {
  return EXP_CATS.map((c) => '<option value="' + c.key + '"' + (c.key === sel ? " selected" : "") + ">" + escapeHtml(t(c.label)) + "</option>").join("");
}
function expStartForm(mode, opts) {
  opts = opts || {};
  const today = todayISO();
  expForm = {
    mode: mode,
    id: opts.id || null,
    expense_date: opts.expense_date || today,
    vendor: opts.vendor || "",
    total: opts.total != null ? String(opts.total) : "",
    category: opts.category || "bahan_mentah",
    ai_category: opts.ai_category || "",
    items: opts.items || [],
    is_split: !!opts.is_split,
    note: opts.note || "",
    recurring: !!opts.recurring,
    recurring_day: opts.recurring_day || Number(today.slice(8, 10)),
    image: opts.image || null,
    imageUrl: opts.imageUrl || "",
    receipt_path: opts.receipt_path || "",
    ai_raw: opts.ai_raw || null,
    aiState: opts.aiState || "",
    dups: [],
    saving: false
  };
  const host = document.getElementById("view-expform");
  if (host) host.innerHTML = "";
  showView("expform");
  window.scrollTo(0, 0);
}
function expFormTitle() {
  if (!expForm) return t("expTitleManual");
  if (expForm.mode === "edit") return t("expTitleEdit");
  return expForm.mode === "ai" ? t("expTitleReview") : t("expTitleManual");
}
function expReadFormInputs() {
  if (!expForm) return;
  const g = (id) => document.getElementById(id);
  if (g("expDate")) {
    if (g("expDate").value !== expForm.expense_date) expForm.ai_date_check = false;
    expForm.expense_date = g("expDate").value;
  }
  if (g("expAmt")) expForm.total = g("expAmt").value;
  if (g("expVendor")) expForm.vendor = g("expVendor").value;
  if (g("expCat")) expForm.category = g("expCat").value;
  if (g("expNote")) expForm.note = g("expNote").value;
  if (g("expDay")) expForm.recurring_day = Number(g("expDay").value) || 1;
  document.querySelectorAll("[data-exp-line-cat]").forEach((s) => {
    const i = Number(s.getAttribute("data-exp-line-cat"));
    if (expForm.items[i]) expForm.items[i].category = s.value;
  });
}
function renderExpForm() {
  const el = document.getElementById("view-expform");
  if (!el || !expForm) return;
  const f = expForm;
  const hasItems = f.items && f.items.length > 0;
  const showAiBits = f.mode === "ai";
  let html = '<div class="form-pad">';
  if (f.imageUrl) html += '<div class="receipt-hero"><img src="' + escapeHtml(f.imageUrl) + '" alt="" /></div>';
  if (showAiBits) {
    if (f.aiState === "reading") html += '<div class="ai-banner">' + escapeHtml(t("expAiReading")) + "</div>";
    else if (f.aiState === "ok") html += '<div class="ai-banner">' + escapeHtml(t("expAiBanner")) + "</div>";
    else if (f.aiState === "login") html += '<div class="dup-warn" style="margin-top:0">' + escapeHtml(t("expAiNeedLogin")) + "</div>";
    else if (f.aiState === "fail") html += '<div class="dup-warn" style="margin-top:0">' + escapeHtml(t("expAiFail")) + "</div>";
  }
  html += '<div class="form-card-box">' +
    '<div class="field-row"><div><label for="expDate">' + t("expDate") + '</label><input class="field" id="expDate" type="date" value="' + escapeHtml(f.expense_date) + '" />' + (f.ai_date_check ? '<p class="hint" id="expDateCheck" style="color:var(--danger);margin:4px 0 0">' + escapeHtml(t("expCheckAiDate")) + "</p>" : "") + "</div>" +
    '<div><label for="expAmt">' + t("expAmount") + '</label><input class="field" id="expAmt" type="text" inputmode="decimal" value="' + escapeHtml(f.total) + '" /></div></div>' +
    '<label for="expVendor">' + t("expVendor") + '</label><input class="field" id="expVendor" type="text" maxlength="120" value="' + escapeHtml(f.vendor) + '" />';
  if (!f.is_split) {
    html += '<label for="expCat">' + t("expCategory") + '</label><select class="field" id="expCat">' + expCatOptions(f.category) + "</select>";
    if (f.ai_category) html += '<div class="suggest-row"><span class="suggest-chip">' + escapeHtml(t("expAiSuggest", { c: expCatLabel(f.ai_category) })) + "</span></div>";
  }
  if (hasItems) {
    html += '<button type="button" class="toggle-row" data-exp-toggle="split" style="width:100%;text-align:left"><div><div class="tl">' + t("expSplit") + '</div><div class="ts">' + t("expSplitSub") + '</div></div>' +
      '<span class="switch' + (f.is_split ? " on" : "") + '" aria-hidden="true"><i></i></span></button>';
    if (f.is_split) {
      html += '<div class="item-block"><h3>' + t("expItemsSplit") + "</h3>";
      f.items.forEach((it, i) => {
        html += '<div class="split-item"><div class="top"><span class="nm">' + escapeHtml(it.name) + '</span><span class="amt">' + expMoney(it.amount) + "</span></div>" +
          '<select class="field" data-exp-line-cat="' + i + '">' + expCatOptions(it.category) + "</select>" +
          (it.ai_category && it.ai_category !== f.ai_category ? '<div class="suggest-row"><span class="suggest-chip">' + escapeHtml(t("expAiSuggest", { c: expCatLabel(it.ai_category) })) + "</span></div>" : "") +
          "</div>";
      });
      const sum = f.items.reduce((n, it) => n + (Number(it.amount) || 0), 0);
      const tot = Number(String(f.total).replace(",", ".")) || 0;
      if (Math.abs(sum - tot) > 0.009) html += '<p class="hint">' + escapeHtml(t("expSplitMismatch", { a: expMoney(sum), b: expMoney(tot) })) + "</p>";
      html += "</div>";
    } else {
      html += '<div class="item-block"><h3>' + t("expItemsDetected") + "</h3>" +
        f.items.map((it) => '<div class="item-row"><div class="left">' + escapeHtml(it.name) + (it.qty && it.qty !== 1 ? ' <span class="sub">x' + escapeHtml(String(it.qty)) + "</span>" : "") + '</div><div class="amt">' + expMoney(it.amount) + "</div></div>").join("") +
        '<div class="total-row"><span>' + t("expItemsTotal") + "</span><span>" + expMoney(Number(String(f.total).replace(",", ".")) || 0) + "</span></div></div>";
    }
  }
  html += '<label for="expNote">' + t("expNote") + '</label><textarea class="field" id="expNote" rows="2" maxlength="500">' + escapeHtml(f.note) + "</textarea>";
  if (f.mode !== "ai") {
    if (!f.imageUrl) html += '<button type="button" class="attach-btn" data-exp-attach="1">' + icon("camera", 18) + " " + t("expAttach") + "</button>";
    else if (f.receipt_path && !f.image) html += '<button type="button" class="attach-btn" data-exp-attach="1">' + icon("camera", 18) + " " + t("expReplace") + "</button>";
    html += '<button type="button" class="toggle-row" data-exp-toggle="recurring" style="width:100%;text-align:left"><div><div class="tl">' + t("expRecurring") + '</div><div class="ts">' + t("expRecurringSub") + "</div></div>" +
      '<span class="switch' + (f.recurring ? " on" : "") + '" aria-hidden="true"><i></i></span></button>';
    if (f.recurring) html += '<label for="expDay">' + t("expRecurringDay") + '</label><input class="field" id="expDay" type="number" min="1" max="28" inputmode="numeric" value="' + escapeHtml(String(f.recurring_day)) + '" />';
  }
  html += '<div id="expDupBox">' + expDupHtml() + "</div>" +
    '<p class="err" id="expErr"></p>' +
    '<div class="form-actions"><button type="button" class="btn-primary" data-exp-save="1"' + (f.saving || f.aiState === "reading" ? " disabled" : "") + ">" + t("expSave") + "</button>" +
    '<button type="button" class="btn-ghost" data-exp-cancel="1">' + t("cancel") + "</button></div>";
  if (f.mode === "edit") html += '<button type="button" class="btn-danger" data-exp-delete="1" style="width:100%;margin-top:10px;min-height:46px;border-radius:14px;font-weight:700">' + t("expDelete") + "</button>";
  html += "</div></div>";
  el.innerHTML = html;
}
function expDupHtml() {
  if (!expForm || !expForm.dups.length) return "";
  const list = expForm.dups.slice(0, 2).map((d) => expDdMm(d.expense_date) + " " + (d.vendor || "") + " " + expMoney(d.total).replace(" ", "")).join(", ");
  return '<div class="dup-warn">' + escapeHtml(t("expDup", { list: list })) + "</div>";
}
let expDupTimer = null;
function expCheckDup() {
  if (!expForm) return;
  clearTimeout(expDupTimer);
  expDupTimer = setTimeout(async () => {
    if (!expForm) return;
    const amt = Number(String(expForm.total).replace(",", "."));
    try { expForm.dups = await ExpenseAPI.findDuplicates(expForm.expense_date, amt, expForm.vendor, expForm.id); } catch (e) { expForm.dups = []; }
    const box = document.getElementById("expDupBox");
    if (box) box.innerHTML = expDupHtml();
  }, 250);
}

async function expPickImage(forAi, fromGallery) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  if (forAi && !fromGallery) input.setAttribute("capture", "environment");
  input.style.display = "none";
  document.body.appendChild(input);
  input.addEventListener("change", async () => {
    const file = input.files && input.files[0];
    input.remove();
    if (!file) return;
    let prepared;
    try { prepared = await compressProofFile(file); } catch (e) { expToast((e && e.message) || "Error"); return; }
    if (prepared.unreadable) { expToast(t("proofHeicFail")); return; }
    const url = URL.createObjectURL(prepared.blob);
    if (!forAi && expForm) {
      expReadFormInputs();
      expForm.image = prepared; expForm.imageUrl = url;
      if (expForm.receipt_path) expForm.replaceReceipt = true;
      renderExpForm();
      return;
    }
    await expRunAi(prepared, url);
  });
  input.click();
}
/* AI receipt date sanity: accept within [today-120, today]; else try day/month swap;
   else the same day/month this year (last year if that is in the future); else today + "check the date" hint. */
function expSaneAiDate(raw, today) {
  today = today || todayISO();
  const min = addDaysISO(today, -120);
  const ok = (iso) => !!iso && iso >= min && iso <= today;
  const valid = (y, m, d) => {
    if (!(y > 0 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return "";
    const iso = y + "-" + String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? iso : "";
  };
  const mt = String(raw || "").trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!mt) return { date: today, check: true };
  const y = Number(mt[1]), m = Number(mt[2]), d = Number(mt[3]);
  const cands = [valid(y, m, d), valid(y, d, m)];
  for (let i = 0; i < cands.length; i++) if (ok(cands[i])) return { date: cands[i], check: false };
  const ty = Number(today.slice(0, 4));
  const pairs = [[m, d], [d, m]];
  for (let i = 0; i < pairs.length; i++) {
    let c = valid(ty, pairs[i][0], pairs[i][1]);
    if (c && c > today) c = valid(ty - 1, pairs[i][0], pairs[i][1]);
    if (ok(c)) return { date: c, check: false };
  }
  return { date: today, check: true };
}
async function expRunAi(prepared, url) {
  closeUiSheets();
  expStartForm("ai", { image: prepared, imageUrl: url, aiState: ExpenseAPI.live() ? "reading" : "login" });
  if (!ExpenseAPI.live()) return;
  let r;
  try { r = await ExpenseAPI.readReceipt(prepared.blob); } catch (e) {
    if (!expForm || expForm.image !== prepared) return;
    expReadFormInputs();
    const msg = String((e && e.message) || "");
    expForm.aiState = (msg === "need-login" || /unauthorized|owner only/i.test(msg)) ? "login" : "fail";
    renderExpForm();
    return;
  }
  if (!expForm || expForm.image !== prepared) return;
  expReadFormInputs();
  expForm.aiState = "ok";
  expForm.ai_raw = r;
  const sane = expSaneAiDate(r.date);
  expForm.expense_date = sane.date;
  expForm.ai_date_check = sane.check;
  if (r.vendor) expForm.vendor = r.vendor;
  if (r.total != null) expForm.total = Number(r.total).toFixed(2);
  if (r.category_suggestion) { expForm.category = r.category_suggestion; expForm.ai_category = r.category_suggestion; }
  expForm.items = (r.items || []).map((it) => ({ name: it.name, qty: it.qty, amount: Number(it.amount) || 0, category: it.category_suggestion || expForm.category, ai_category: it.category_suggestion || "" }));
  renderExpForm();
  expCheckDup();
}
async function expOpenEdit(id) {
  const r = (ExpenseAPI._rows || []).find((x) => x.id === id);
  if (!r) return;
  const url = r.receipt_path ? await ExpenseAPI.signedUrl(r.receipt_path) : "";
  expStartForm("edit", {
    id: r.id, expense_date: r.expense_date, vendor: r.vendor, total: Number(r.total).toFixed(2), category: r.category,
    items: (r.lines || []).map((l) => ({ name: l.name, qty: l.qty, amount: l.amount, category: l.category })),
    is_split: r.is_split, note: r.note, recurring: !!(r.recurring_id && r.recurring_active),
    recurring_day: r.recurring_day || Number(String(r.expense_date).slice(8, 10)), imageUrl: url, receipt_path: r.receipt_path
  });
}
/* Parse a typed amount. Accepts 12.50, 12,50, 1,250, 1,250.50, 1.250,50, optional "RM". Returns NaN if unclear. */
const EXP_MAX_AMOUNT = 999999.99;
function expParseAmount(raw) {
  if (typeof raw === "number") return isFinite(raw) ? Math.round(raw * 100) / 100 : NaN;
  let v = String(raw == null ? "" : raw).trim().replace(/^rm\s*/i, "").replace(/\s+/g, "");
  if (!v) return NaN;
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(v)) v = v.replace(/,/g, "");          /* 1,250 / 1,250.50 */
  else if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(v)) v = v.replace(/\./g, "").replace(",", "."); /* 1.250,50 */
  else if (/^\d+,\d{1,2}$/.test(v)) v = v.replace(",", ".");                           /* 12,50 */
  if (!/^\d+(\.\d{1,2})?$/.test(v)) return NaN;
  return Number(v);
}
async function expSave(force) {
  if (!expForm || expForm.saving) return;
  expReadFormInputs();
  const f = expForm;
  const err = document.getElementById("expErr");
  const showErr = (m) => { if (err) { err.textContent = m; err.classList.add("show"); } };
  const amt = expParseAmount(f.total);
  if (!f.expense_date) return showErr(t("expNeedDate"));
  if (String(f.total).trim() === "") return showErr(t("expNeedAmount"));
  if (!isFinite(amt)) return showErr(t("expAmountInvalid"));
  if (!(amt > 0)) return showErr(t("expAmountZero"));
  if (amt > EXP_MAX_AMOUNT) return showErr(t("expAmountMax"));
  if (!force) {
    try { f.dups = await ExpenseAPI.findDuplicates(f.expense_date, amt, f.vendor, f.id); } catch (e) { f.dups = []; }
    if (f.dups.length) {
      const box = document.getElementById("expDupBox");
      if (box) box.innerHTML = expDupHtml();
      askConfirm(t("expDupConfirmTitle"), t("expDupConfirm"), t("expSave"), () => expSave(true));
      return;
    }
  }
  const lines = f.items.map((it) => ({ name: it.name, qty: it.qty, amount: Number(it.amount) || 0, category: f.is_split ? it.category : f.category }));
  let mainCat = f.category;
  if (f.is_split && lines.length) {
    const s = {};
    lines.forEach((l) => { s[l.category] = (s[l.category] || 0) + l.amount; });
    mainCat = Object.keys(s).sort((a, b) => s[b] - s[a])[0] || f.category;
  }
  const rec = {
    id: f.id || undefined, expense_date: f.expense_date, vendor: (f.vendor || "").trim(), total: Math.round(amt * 100) / 100,
    category: mainCat, is_split: !!(f.is_split && lines.length), note: (f.note || "").trim(),
    source: f.mode === "ai" ? "ai" : "manual", lines: lines, ai_raw: f.ai_raw || undefined,
    recurring: f.mode !== "ai" && !!f.recurring, recurring_day: f.recurring_day
  };
  f.saving = true;
  renderExpForm();
  try {
    await ExpenseAPI.save(rec, f.image && (!f.receipt_path || f.replaceReceipt) ? f.image : null, f.replaceReceipt ? f.receipt_path : "");
  } catch (e) {
    f.saving = false;
    renderExpForm();
    const er = document.getElementById("expErr");
    if (er) { er.textContent = t("expSaveFail", { e: (typeof slcErrText === "function") ? slcErrText(e) : ((e && e.message) || "") }); er.classList.add("show"); }
    if (typeof slcIsAuthError === "function" && slcIsAuthError(e) && typeof ownerActionError === "function") ownerActionError(e);
    return;
  }
  if (f.imageUrl && /^blob:/.test(f.imageUrl)) { try { URL.revokeObjectURL(f.imageUrl); } catch (e) {} }
  expForm = null;
  expToast(t("expSaved"));
  showView("belanja");
}
function expDelete() {
  if (!expForm || !expForm.id) return;
  const id = expForm.id;
  const r = (ExpenseAPI._rows || []).find((x) => x.id === id);
  const rec = !!(r && r.recurring_id && r.recurring_active);
  askConfirm(t("expDelete"), rec ? t("expDeleteRecurring") : t("expDeleteConfirm"), t("delete"), async () => {
    try { await ExpenseAPI.remove(id, rec); } catch (e) {
      expToast((typeof slcErrText === "function") ? slcErrText(e) : ((e && e.message) || "Error"));
      if (typeof slcIsAuthError === "function" && slcIsAuthError(e) && typeof ownerActionError === "function") ownerActionError(e);
      return;
    }
    expForm = null;
    expToast(t("expDeleted"));
    showView("belanja");
  });
}

function expAddSheetHtml() {
  return '<button type="button" class="choice-card" data-exp-choice="ai">' + iconTile("camera", "pink", 26) +
    "<span><h3>" + escapeHtml(t("expAddPhoto")) + "</h3><p>" + escapeHtml(t("expAddPhotoSub")) + "</p></span></button>" +
    '<button type="button" class="choice-card" data-exp-choice="gallery">' + iconTile("image", "blue", 26) +
    "<span><h3>" + escapeHtml(t("expAddGallery")) + "</h3><p>" + escapeHtml(t("expAddGallerySub")) + "</p></span></button>" +
    '<button type="button" class="choice-card" data-exp-choice="manual">' + iconTile("pen", "peach", 26) +
    "<span><h3>" + escapeHtml(t("expAddManual")) + "</h3><p>" + escapeHtml(t("expAddManualSub")) + "</p></span></button>";
}
function openExpAddSheet() {
  const body = document.getElementById("expAddBody");
  const title = document.getElementById("expAddTitle");
  if (title) title.textContent = t("expAdd");
  if (body) body.innerHTML = expAddSheetHtml();
  openUiSheet("expAddSheet");
}

function bindExpenseUi() {
  document.addEventListener("click", (e) => {
    const per = e.target.closest("[data-exp-period]");
    if (per) {
      const kind = per.getAttribute("data-exp-period");
      try {
        /* First "Pick dates" with no saved range: start from this month. */
        if (kind === "custom" && !localStorage.getItem(EXP_PERIOD_FROM_KEY)) {
          const r = dashPeriodRange("month");
          localStorage.setItem(EXP_PERIOD_FROM_KEY, r.from);
          localStorage.setItem(EXP_PERIOD_TO_KEY, r.to);
        }
        localStorage.setItem(EXP_PERIOD_KEY, kind);
      } catch (x) {}
      if (view === "pnl") renderPnl(); else renderBelanja();
      return;
    }
    const apply = e.target.closest("[data-exp-apply-range]");
    if (apply) {
      /* Belanja and P&L both keep their rendered chips: read the inputs of the box that was tapped. */
      const box = apply.closest(".dash-range");
      const from = (box.querySelector("[data-exp-from]") || {}).value || "";
      const to = (box.querySelector("[data-exp-to]") || {}).value || "";
      const bad = slcRangeError(from, to);
      if (bad) { slcShowRangeErr(box.querySelector("[data-exp-range-err]"), bad); return; }
      try {
        localStorage.setItem(EXP_PERIOD_KEY, "custom");
        localStorage.setItem(EXP_PERIOD_FROM_KEY, from);
        localStorage.setItem(EXP_PERIOD_TO_KEY, to);
      } catch (x) {}
      if (view === "pnl") renderPnl(); else renderBelanja();
      return;
    }
    const open = e.target.closest("[data-exp-open]");
    if (open) { expOpenEdit(open.getAttribute("data-exp-open")); return; }
    const ch = e.target.closest("[data-exp-choice]");
    if (ch) {
      const kind = ch.getAttribute("data-exp-choice");
      if (kind === "ai") { expPickImage(true, false); }
      else if (kind === "gallery") { expPickImage(true, true); }
      else { closeUiSheets(); expStartForm("manual", {}); }
      return;
    }
    if (!expForm) return;
    const tog = e.target.closest("[data-exp-toggle]");
    if (tog) {
      expReadFormInputs();
      const k = tog.getAttribute("data-exp-toggle");
      if (k === "split") expForm.is_split = !expForm.is_split;
      if (k === "recurring") expForm.recurring = !expForm.recurring;
      renderExpForm();
      return;
    }
    if (e.target.closest("[data-exp-attach]")) { expPickImage(false); return; }
    if (e.target.closest("[data-exp-save]")) { expSave(false); return; }
    if (e.target.closest("[data-exp-cancel]")) { expForm = null; showView("belanja"); return; }
    if (e.target.closest("[data-exp-delete]")) { expDelete(); return; }
  });
  document.addEventListener("input", (e) => {
    if (!expForm) return;
    if (e.target && ["expDate", "expAmt", "expVendor"].indexOf(e.target.id) >= 0) {
      expReadFormInputs();
      expCheckDup();
    }
  });
  document.addEventListener("change", (e) => {
    if (!expForm) return;
    if (e.target && e.target.id === "expDate") { expReadFormInputs(); expCheckDup(); }
  });
}
