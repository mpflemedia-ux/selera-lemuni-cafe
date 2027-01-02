/* ============================================================
   TETAPAN KAFE — edit di fail ini sahaja
   Digunakan oleh menu pelanggan (index.html) dan app pemilik (owner.html)

   Sumber data:
   - Menu, waktu, lokasi, TikTok, WhatsApp: poster menu Mike
   - Bayaran / QR: poster bayaran Mike
   - No. akaun disahkan: 5521 8962 9198 (Maybank Bhd, dari resit)
   ============================================================ */
const CONFIG = {
  cafeName: "Selera Lemuni Cafe",
  title: "Makanan Berpantang by Selera Lemuni Cafe",
  tagline: "Makanan Berpantang",
  currency: "RM",
  location: "Sungai Petani, Kedah",
  deliveryBy: "Lalamove",
  contactName: "Kak Nur",
  tiktok: "@seleralemunicafe",
  hoursNote: "BUKA Isnin–Jumaat, 9.00 pagi–1.00 petang. TUTUP Sabtu & Ahad.",
  lastOrderNote: "NOTA: order sehari awal untuk mengelakkan sebarang kesulitan.",
  deliveryNote: "Caj hantar mengikut jarak: bawah 5 km RM7, +RM0.50 setiap km seterusnya.",

  // REAL — WhatsApp Kak Nur, 013-2030 683
  whatsappNumber: "60132030683",
  whatsappIsPlaceholder: false,
  whatsappDisplay: "013-2030683",


  /* Harga pakej — hanya digunakan jika packageEnabled = true. Caj hantar Lalamove mengikut kawasan:
     pemilik isi jumlah sebenar pada setiap pesanan. defaultDeliveryFee = cadangan awal (bukan caj tetap). */
  packagePrice: 18,
  /* Set true to bring back the Pakej tab and multi-day builder. */
  packageEnabled: false,
  defaultDeliveryFee: 0,
  lalamoveRate: 0,
  /* Origin: 289 Jalan Seri Gedung 10, Taman Seri Gedung, 08000 Sungai Petani, Kedah.
     OSM spells the estate Taman Sri Gedung / street "Jalan Seri Gedung 10" (way 682283467).
     House 289 is not individually mapped; coords are the mid-point of that 207 m street
     (was previously on Jalan Sri Gedung 6, ~70 m west). Editable in owner Tetapan. */
  cafeAddress: "289 Jalan Seri Gedung 10, Taman Seri Gedung, 08000 Sungai Petani, Kedah",
  cafeLat: 5.603254,
  cafeLng: 100.484691,
  /* Quick-delivery pins shown above the checkout address field. Owner settings may override. */
  quickLocations: [
    {
      id: "puteri-ayu",
      name: "Puteri Ayu Maternity Centre",
      nameEn: "Puteri Ayu Maternity Centre",
      address: "Puteri Ayu Maternity Centre, 10, Lorong 17, Taman Patani Jaya, 08000 Sungai Petani, Kedah",
      lat: 5.631892,
      lng: 100.488667,
      address_parts: { no: "10", jalan: "Lorong 17", taman: "Taman Patani Jaya", poskod: "08000", bandar: "Sungai Petani", negeri: "Kedah" },
      askRoom: true
    },
    {
      id: "hsah",
      name: "Hospital Sultan Abdul Halim",
      nameEn: "Hospital Sultan Abdul Halim",
      address: "Hospital Sultan Abdul Halim, Jalan Lencongan Timur, Bandar Amanjaya, 08000 Sungai Petani, Kedah",
      lat: 5.6685793,
      lng: 100.516395,
      address_parts: { no: "Hospital Sultan Abdul Halim", jalan: "Jalan Lencongan Timur", taman: "Bandar Amanjaya", poskod: "08000", bandar: "Sungai Petani", negeri: "Kedah" },
      askRoom: true,
      roomLabel: "No. wad / katil",
      roomLabelEn: "Ward / bed no.",
      /* Fixed delivery fee (RM) shown to the customer; owner still confirms it via Sebut Harga. */
      fixedFee: 11
    }
  ],
  /* Quick delivery-fee buttons in the owner "Hantar Sebut Harga" box (RM). Editable in Tetapan. */
  quickFees: [5, 7, 9, 11],
  /* Bawah baseKm km = base RM; then + perKm for each extra km (ceiled). maxKm 0 = no block. */
  deliveryFee: { base: 7, baseKm: 5, perKm: 0.5, maxKm: 0 },
  /* Extra closed dates (YYYY-MM-DD). Owner can edit in Tetapan. Weekends are always closed. */
  blockedDates: [],
  /* How far ahead a customer may book, in days from today. */
  maxAdvanceDays: 28,
  /* Order cutoff (Asia/Kuala_Lumpur) on the day before delivery. Overridable in Tetapan:
     cutoffTime "HH:MM"; cutoffHour is kept as the whole hour for older readers. */
  cutoffTime: "18:00",
  cutoffHour: 18,
  /* 'delivery' = Lalamove only. Set to 'pickup_and_delivery' to show Ambil again. */
  fulfilment: "delivery",
  logo: "logo.png",
  qrCard: "duitnow-card.png",
  bankCard: "bank-card.png",
  publicBaseUrl: "https://mpflemedia-ux.github.io/selera-lemuni-cafe",
  mcoreTenantId: "299d7a89-abe9-45bf-9368-b0a91d96b8cc",
  ownerEmail: "seleralemunicafe@gmail.com",
  /* Anon key is public by design. Never put the service role key in this app. */
  supabase: {
    url: "https://wjqhhnjlgoigoagsnsen.supabase.co",
    anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndqcWhobmpsZ29pZ29hZ3Nuc2VuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk3OTU1NTMsImV4cCI6MjA5NTM3MTU1M30.FWLOZEV47hg5H5b4XKU1Wbiutv8Z3GbagS-aLbHmhaw",
    publicToken: "f64a25a2c0f998b22c9e973e9d22d06c51bc5ccfeed1800e"
  },

  /* Bayaran disahkan dari resit Mike: Maybank Bhd 5521 8962 9198. */
  payment: {
    isPlaceholder: false,
    bank: "Maybank Bhd",
    accountNo: "5521 8962 9198",
    accountName: "Selera Lemuni Cafe",
    regNo: "PG0578768-X",
    qrImage: "duitnow-qr.png",
    qrCard: "duitnow-card.png",
    bankCard: "bank-card.png",
    hasDuitNowQr: true
  },

  storage: {
    cart: "selera-lemuni-cart",
    orders: "selera-lemuni-orders",
    settings: "selera-lemuni-settings",
    customers: "selera-lemuni-customers"
  },

  /* One lunch window (10:00 am – 1:00 pm). Customers see a note, not a picker. */
  slots: [
    { id: "1013", label: "10.00 pagi – 1.00 petang" }
  ],
  /* Retired bookable slots kept so existing orders still render a label. */
  retiredSlots: [
    { id: "0910", label: "9:00 – 10:00 pagi" },
    { id: "1011", label: "10:00 – 11:00 pagi" },
    { id: "1112", label: "11:00 pagi – 12:00 tengahari" },
    { id: "1213", label: "12:00 – 1:00 petang" }
  ],

  orderTypes: [
    { id: "pickup", label: "Ambil sendiri" },
    { id: "delivery", label: "Delivery (Lalamove)" }
  ],

  options: {
    nb: { label: "Nasi / Bubur", keys: ["Nasi Putih", "Bubur"], defaults: "Nasi Putih" },
    sayur: { label: "Sayur", keys: ["Sayur Sawi", "Sayur Campur"], defaults: "Sayur Sawi" },
    cookAyam: { label: "Cara masak", keys: ["Bakar", "Sup Ayam", "Stim Halia", "Masak Halia", "Masak Lada Hitam"], defaults: "Bakar" },
    cookIkan: { label: "Cara masak", keys: ["Bakar", "Stim Halia", "Stim Limau", "Stim Lemon", "Masak Asam", "Masak Lada Hitam", "Singgang (Putih)", "Pindang (Kuning)"], defaults: "Bakar" },
    cookSalmon: { label: "Cara masak", keys: ["Bakar"], defaults: "Bakar" },
    cookBawal: { label: "Cara masak", keys: ["Bakar", "Stim Halia", "Stim Limau", "Masak Halia", "Masak Lada Hitam"], defaults: "Bakar" }
  },

  packageProteins: [
    { id: "ayam", name: "Ayam", cookGroup: "cookAyam" },
    { id: "siakap", name: "Ikan Siakap", cookGroup: "cookIkan" },
    { id: "tenggiri", name: "Ikan Tenggiri", cookGroup: "cookIkan" },
    { id: "merah", name: "Ikan Merah", cookGroup: "cookIkan" },
    { id: "salmon", name: "Ikan Salmon", cookGroup: "cookIkan" }
  ],

  categories: [
    { id: "semua", name: "Semua", emoji: "✨" },
    { id: "set", name: "Nasi & Bubur", emoji: "🍚" },
    { id: "grill", name: "Grill", emoji: "🥗" },
    { id: "lauk", name: "Lauk Sahaja", emoji: "🥘" },
    { id: "tambahan", name: "Tambahan", emoji: "➕" }
  ],

  /* Menu sebenar dari poster / papan Mike. Buah oren termasuk dalam setiap set. Lauk sahaja = protein sahaja, tanpa nasi. */
  menu: [
    { id: 1, code: "SLC-SET-01", name: "Set Ayam", nameEn: "Chicken Set", price: 12, emoji: "🍗", category: "set", protein: "ayam", desc: "Nasi putih/bubur + ayam + sayur & buah oren", descEn: "White rice/porridge + chicken + vegetables & orange", hasNB: true, hasCook: true, hasSayur: true },
    { id: 2, code: "SLC-SET-02", name: "Set Ikan Siakap", nameEn: "Siakap Fish Set", price: 15, emoji: "🐟", category: "set", protein: "ikan", desc: "Nasi putih/bubur + ikan siakap + sayur & buah oren", descEn: "White rice/porridge + siakap fish + vegetables & orange", hasNB: true, hasCook: true, hasSayur: true },
    { id: 3, code: "SLC-SET-03", name: "Set Ikan Tenggiri", nameEn: "Tenggiri Fish Set", price: 20, emoji: "🐠", category: "set", protein: "ikan", desc: "Nasi putih/bubur + ikan tenggiri + sayur & buah oren", descEn: "White rice/porridge + tenggiri fish + vegetables & orange", hasNB: true, hasCook: true, hasSayur: true },
    { id: 4, code: "SLC-SET-04", name: "Set Ikan Merah", nameEn: "Merah Fish Set", price: 25, emoji: "🐡", category: "set", protein: "ikan", desc: "Nasi putih/bubur + ikan merah + sayur & buah oren", descEn: "White rice/porridge + merah fish + vegetables & orange", hasNB: true, hasCook: true, hasSayur: true },
    { id: 5, code: "SLC-SET-05", name: "Set Ikan Salmon", nameEn: "Salmon Set", price: 28, emoji: "🍣", category: "set", protein: "ikan", desc: "Nasi putih/bubur + ikan salmon + sayur & buah oren", descEn: "White rice/porridge + salmon + vegetables & orange", hasNB: true, hasCook: true, hasSayur: true },
    { id: 6, code: "SLC-GRILL-01", name: "Butter Rice + Chicken Grilled & Buah Oren", price: 15, emoji: "🥗", category: "grill", protein: "grill", desc: "", hasNB: false, hasCook: false, hasSayur: false },
    { id: 7, code: "SLC-GRILL-02", name: "Butter Rice + Salmon Grilled & Buah Oren", price: 28, emoji: "🍣", category: "grill", protein: "grill", desc: "", hasNB: false, hasCook: false, hasSayur: false },
    { id: 8, code: "SLC-LAUK-01", name: "Ayam", price: 8, emoji: "🍗", category: "lauk", protein: "ayam", desc: "Lauk sahaja. Pilih cara masak.", hasNB: false, hasCook: true, hasSayur: false },
    { id: 9, code: "SLC-LAUK-02", name: "Siakap", price: 10, emoji: "🐟", category: "lauk", protein: "ikan", desc: "Lauk sahaja. Pilih cara masak.", hasNB: false, hasCook: true, hasSayur: false },
    { id: 10, code: "SLC-LAUK-03", name: "Tenggiri", price: 12, emoji: "🐠", category: "lauk", protein: "ikan", desc: "Lauk sahaja. Pilih cara masak.", hasNB: false, hasCook: true, hasSayur: false },
    { id: 11, code: "SLC-LAUK-04", name: "Salmon", price: 20, emoji: "🍣", category: "lauk", protein: "ikan", desc: "Lauk sahaja. Pilih cara masak.", hasNB: false, hasCook: true, hasSayur: false },
    { id: 12, code: "SLC-LAUK-05", name: "Ikan Merah", price: 16, emoji: "🐡", category: "lauk", protein: "ikan", desc: "Lauk sahaja. Pilih cara masak.", hasNB: false, hasCook: true, hasSayur: false },
    { id: 13, code: "SLC-ADD-01", name: "Nasi Putih", nameEn: "White Rice", price: 2, emoji: "🍚", category: "tambahan", protein: "", desc: "", descEn: "", hasNB: false, hasCook: false, hasSayur: false },
    { id: 14, code: "SLC-ADD-02", name: "Bubur Nasi", nameEn: "Rice Porridge", price: 2, emoji: "🥣", category: "tambahan", protein: "", desc: "", descEn: "", hasNB: false, hasCook: false, hasSayur: false },
    { id: 15, code: "SLC-ADD-03", name: "Sayur Sawi", nameEn: "Mustard Greens", price: 2, emoji: "🥬", category: "tambahan", protein: "", desc: "", descEn: "", hasNB: false, hasCook: false, hasSayur: false },
    { id: 16, code: "SLC-ADD-04", name: "Sayur Campur", nameEn: "Mixed Vegetables", price: 2, emoji: "🥗", category: "tambahan", protein: "", desc: "", descEn: "", hasNB: false, hasCook: false, hasSayur: false },
    { id: 17, code: "SLC-ADD-05", name: "Buah Oren", nameEn: "Orange", price: 3, emoji: "🍊", category: "tambahan", protein: "", desc: "", descEn: "", hasNB: false, hasCook: false, hasSayur: false }
  ]
};

const STATUSES = [
  { id: "awaiting_quote", label: "Menunggu Sebut Harga", emoji: "🧾" },
  { id: "awaiting_payment", label: "Menunggu Bayaran", emoji: "💳" },
  { id: "proof_submitted", label: "Menunggu Pengesahan", emoji: "📄" },
  { id: "payment_confirmed", label: "Bayaran Disahkan", emoji: "✅" },
  { id: "in_calendar", label: "Dalam Kalendar", emoji: "📅" },
  { id: "cooking", label: "Sedang Dimasak", emoji: "👩‍🍳" },
  { id: "ready", label: "Siap", emoji: "🍱" },
  { id: "rider_booked", label: "Rider Ditempah", emoji: "📲" },
  { id: "rider_collect", label: "Rider Ambil", emoji: "🛵" },
  { id: "on_the_way", label: "Dalam Perjalanan", emoji: "🛣️" },
  { id: "done", label: "Selesai", emoji: "🏡" },
  { id: "cancelled", label: "Dibatalkan", emoji: "✖️" }
];

const STATUS_FLOW = {
  delivery: ["awaiting_quote", "awaiting_payment", "payment_confirmed", "on_the_way", "done"],
  pickup: ["awaiting_quote", "awaiting_payment", "payment_confirmed", "done"]
};

/* awaiting_quote (start: delivery fee not quoted yet) and cancelled (terminal)
   are real statuses and are never aliased. Quote state is decided by status only,
   never by delivery_fee (0 after a quote = free delivery). */
function isQuotePending(order) {
  return canonicalStatus(order && order.status) === "awaiting_quote";
}
function isCancelled(order) {
  return canonicalStatus(order && order.status) === "cancelled";
}

/* Retired stages are no longer offered in the UI. Existing rows keep their
   stored value; display and flow position use the nearest kept status. */
const STATUS_ALIAS = {
  proof_submitted: "awaiting_payment",
  in_calendar: "payment_confirmed",
  cooking: "payment_confirmed",
  /* v96: Siap / Rider Ambil retired (KN: one "on the way" update is enough). */
  ready: "payment_confirmed",
  rider_booked: "payment_confirmed",
  rider_collect: "on_the_way"
};

function canonicalStatus(id) {
  if (!id) return id;
  return STATUS_ALIAS[id] || id;
}

function orderDisplayStatus(order) {
  return canonicalStatus(order && order.status);
}

function fulfilmentMode() {
  try {
    if (typeof S === "function") return S().fulfilment || CONFIG.fulfilment || "delivery";
  } catch (e) { /* ignore */ }
  return (CONFIG && CONFIG.fulfilment) || "delivery";
}
function isDeliveryOnly() {
  return fulfilmentMode() === "delivery";
}
function isPackageEnabled() {
  try {
    if (typeof S === "function") return S().packageEnabled === true;
  } catch (e) { /* ignore */ }
  return !!(CONFIG && CONFIG.packageEnabled);
}
function defaultOrderType() {
  return isDeliveryOnly() ? "delivery" : "pickup";
}
function statusFlowFor(order) {
  if (isDeliveryOnly() || !order || order.type === "delivery") return STATUS_FLOW.delivery;
  return STATUS_FLOW.pickup;
}

function money(n) {
  return "RM " + Number(n).toFixed(2);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function menuById(id) {
  return CONFIG.menu.find((m) => String(m.id) === String(id));
}


function retiredSlotIds() {
  const ids = {};
  if (typeof CONFIG !== "undefined" && Array.isArray(CONFIG.retiredSlots)) {
    CONFIG.retiredSlots.forEach((s) => { if (s && s.id) ids[s.id] = true; });
  }
  return ids;
}

function defaultOrderSlotId() {
  const slots = (typeof bookableSlots === "function") ? bookableSlots() : [];
  if (slots.length && slots[0].id) return slots[0].id;
  return "1013";
}

function canonicalOrderSlot(id) {
  const sid = String(id || "").trim();
  const fallback = (typeof defaultOrderSlotId === "function") ? defaultOrderSlotId() : "1013";
  const retired = (typeof retiredSlotIds === "function") ? retiredSlotIds() : {};
  if (!sid || retired[sid]) return fallback;
  const allowed = (typeof bookableSlots === "function") ? bookableSlots() : [];
  if (allowed.some((s) => s.id === sid)) return sid;
  return fallback;
}

function bookableSlots() {
  const retired = retiredSlotIds();
  const seen = {};
  const out = [];
  const push = (arr) => {
    (arr || []).forEach((s) => {
      if (!s || !s.id || retired[s.id] || seen[s.id]) return;
      seen[s.id] = true;
      out.push(s);
    });
  };
  /* Prefer the current CONFIG window so stale slc_settings.slots (old hourly
     picks) cannot hide the fixed 10:00 am – 1:00 pm slot. */
  if (typeof CONFIG !== "undefined") push(CONFIG.slots);
  try { if (typeof S === "function") push(S().slots); } catch (e) {}
  return out;
}

function allKnownSlots() {
  const seen = {};
  const out = [];
  const push = (arr) => {
    (arr || []).forEach((s) => {
      if (!s || !s.id || seen[s.id]) return;
      seen[s.id] = true;
      out.push(s);
    });
  };
  try { if (typeof S === "function") push(S().slots); } catch (e) {}
  if (typeof CONFIG !== "undefined") {
    push(CONFIG.slots);
    push(CONFIG.retiredSlots);
  }
  return out;
}

function slotById(id) {
  if (!id) return null;
  return allKnownSlots().find((s) => s.id === id) || null;
}

function orderTypeLabel(id) {
  if (id === "delivery") return (typeof t === "function") ? t("deliveryFull") : "Delivery (Lalamove)";
  if (id === "pickup") return (typeof t === "function") ? t("pickupFull") : "Ambil sendiri";
  const row = CONFIG.orderTypes.find((x) => x.id === id);
  return row ? row.label : id;
}

function statusMeta(id) {
  const canon = (typeof canonicalStatus === "function") ? canonicalStatus(id) : id;
  const row = STATUSES.find((s) => s.id === canon) || STATUSES.find((s) => s.id === id) || { id: id, label: id, emoji: "" };
  const label = (typeof t === "function") ? t("st_" + canon) : row.label;
  return { id: row.id, emoji: row.emoji, label: (label && label !== ("st_" + canon)) ? label : row.label };
}

/* The item name already promises the fruit ("… & Buah Oren" / "… Orange"): do not repeat it as an included side.
   Full phrase only, so e.g. "Air Oren" still gets the "Buah Oren" line KN needs for packing. */
function slcNameHasFruit(item) {
  if (!item) return false;
  const bm = [item.name, item.nameBm].filter(Boolean).join(" ");
  const en = String(item.nameEn || "");
  return /\bbuah\s+oren\b/i.test(bm) || /\borange\b/i.test(en);
}

function includedSides(item, lang) {
  if (!item) return "";
  if (item.category === "lauk") return "";
  if (slcNameHasFruit(item)) return "";
  /* Menu flag noFruit:true = never show the included fruit (e.g. Spaghetti, stored as category "set"). */
  if (item.noFruit === true) return "";
  /* Sets already list the chosen vegetable in opts.sayur, so only append the fruit. */
  if (item.hasSayur || item.category === "set") {
    if (lang === "en" || lang === "ms") {
      const dict = (typeof I18N !== "undefined" && I18N[lang]) ? I18N[lang] : null;
      if (dict && dict.includedFruit) return dict.includedFruit;
      return lang === "en" ? "Orange" : "Buah Oren";
    }
    if (typeof t === "function") return t("includedFruit");
    const useEn = typeof getLang === "function" && getLang() === "en";
    return useEn ? "Orange" : "Buah Oren";
  }
  return "";
}

/* Paid add-ons per menu item (e.g. Ketupat "Siap kukus" +RM 5). The server re-prices from its own menu. */
function itemAddons(item) {
  const a = item && Array.isArray(item.addons) ? item.addons : [];
  return a.filter((x) => x && typeof x === "object" && String(x.key || "").trim() && isFinite(Number(x.price)) && Number(x.price) >= 0);
}
function hasAddons(item) { return itemAddons(item).length > 0; }
/* Generic multi-pick option groups per menu item (e.g. Baby Food: pick exactly 3 vegetables).
   Each group: { key, label, labelEn?, min, max, options: [{ key, name, nameEn? }] }. */
function itemOptionGroups(item) {
  const gs = item && Array.isArray(item.optionGroups) ? item.optionGroups : [];
  return gs.map((g) => {
    if (!g || typeof g !== "object") return null;
    const key = String(g.key || "").trim();
    const rawOpts = Array.isArray(g.options) ? g.options : [];
    const options = rawOpts.map((o) => {
      if (typeof o === "string") {
        const s = o.trim();
        return s ? { key: s, name: s } : null;
      }
      if (!o || typeof o !== "object") return null;
      const ok = String(o.key || o.name || "").trim();
      if (!ok) return null;
      return { key: ok, name: String(o.name || ok).trim(), nameEn: o.nameEn ? String(o.nameEn).trim() : "" };
    }).filter(Boolean);
    if (!key || !options.length) return null;
    const min = Math.max(0, Math.floor(Number(g.min) || 0));
    const maxRaw = g.max != null && g.max !== "" ? Math.floor(Number(g.max)) : options.length;
    const max = Math.max(min, Math.min(options.length, isFinite(maxRaw) ? maxRaw : options.length));
    return {
      key: key,
      label: String(g.label || key),
      labelEn: g.labelEn ? String(g.labelEn) : "",
      min: min,
      max: max,
      options: options
    };
  }).filter(Boolean);
}
function hasOptionGroups(item) { return itemOptionGroups(item).length > 0; }
function optionGroupTitle(g, lang) {
  const L = lang || (typeof getLang === "function" ? getLang() : "ms");
  return (L === "en" && g.labelEn) ? g.labelEn : (g.label || g.key);
}
function optionChoiceLabel(o, lang) {
  const L = lang || (typeof getLang === "function" ? getLang() : "ms");
  return (L === "en" && o.nameEn) ? o.nameEn : (o.name || o.key);
}
function optionGroupsText(opts, item, lang) {
  const picks = opts && typeof opts === "object" && opts.picks && typeof opts.picks === "object" ? opts.picks : null;
  if (!picks) return "";
  const groups = item ? itemOptionGroups(item) : [];
  if (groups.length) {
    const out = [];
    groups.forEach((g) => {
      const arr = Array.isArray(picks[g.key]) ? picks[g.key] : [];
      arr.forEach((k) => {
        const found = g.options.find((o) => String(o.key) === String(k));
        out.push(found ? optionChoiceLabel(found, lang) : String(k));
      });
    });
    return out.filter(Boolean).join(", ");
  }
  const fallback = [];
  Object.keys(picks).forEach((gk) => {
    const arr = Array.isArray(picks[gk]) ? picks[gk] : [];
    arr.forEach((k) => { if (k != null && String(k).trim()) fallback.push(String(k).trim()); });
  });
  return fallback.join(", ");
}
/* noNote: true on a category (e.g. Makanan Bayi) or on an item hides the optional item note and discards its value. */
function itemNoNote(item) {
  if (!item) return false;
  if (item.noNote === true) return true;
  const cats = (typeof S === "function" && S() && Array.isArray(S().categories)) ? S().categories : [];
  const cat = cats.find((c) => c && String(c.id) === String(item.category == null ? "" : item.category));
  return !!(cat && cat.noNote === true);
}
function lineHasNoNote(line) {
  if (!line || typeof line !== "object") return false;
  const s = (typeof S === "function") ? S() : null;
  const menu = (s && Array.isArray(s.menu)) ? s.menu : [];
  let item = line.code ? menu.find((m) => m && m.code === line.code) : null;
  if (!item && line.id != null) item = menu.find((m) => m && String(m.id) === String(line.id));
  return itemNoNote(item || null);
}
function newOrderLineNote(line) {
  if (!line) return "";
  return lineHasNoNote(line) ? "" : (line.note || "");
}
function cleanNewOrderNotes(order) {
  if (order && Array.isArray(order.items)) {
    order.items = order.items.map((l) => (l && l.note && lineHasNoNote(l)) ? Object.assign({}, l, { note: "" }) : l);
  }
  return order;
}
/* Menu card [+] opens the options sheet when the item has a choice, a paid add-on, an option group, or the owner's "customer note field" (hasNote). */
function itemHasSheet(item) {
  return !!(item && (item.hasNB || item.hasCook || item.hasSayur || hasAddons(item) || hasOptionGroups(item) || (item.hasNote === true && !itemNoNote(item))));
}
function selectedAddons(opts, item) {
  const keys = opts && typeof opts === "object" && Array.isArray(opts.addons) ? opts.addons : [];
  const list = itemAddons(item);
  return keys.map((k) => list.find((x) => String(x.key) === String(k))).filter(Boolean);
}
function addonLabel(a, lang) {
  const L = lang || (typeof getLang === "function" ? getLang() : "ms");
  return (L === "en" && a.nameEn) ? a.nameEn : (a.name || a.key);
}
/* Unit price = item price + selected add-ons, rounded to sen. */
function lineUnitPrice(item, opts) {
  const base = Number(item && item.price) || 0;
  const add = selectedAddons(opts, item).reduce((s, a) => s + Number(a.price), 0);
  return Math.round((base + add) * 100) / 100;
}
function addonText(opts, item, lang) {
  if (!hasAddons(item)) return "";
  const sel = selectedAddons(opts, item);
  if (sel.length) return sel.map((a) => addonLabel(a, lang)).join(", ");
  if (item.category !== "frozen") return "";
  const L = lang || (typeof getLang === "function" ? getLang() : "ms");
  const dict = (typeof I18N !== "undefined" && I18N[L]) ? I18N[L] : null;
  return (dict && dict.addonBaseFrozen) || "Frozen";
}

function optsText(opts, item, lang) {
  if (!opts) return item ? [addonText(null, item, lang), includedSides(item, lang)].filter(Boolean).join(", ") : "";
  if (typeof opts === "string") {
    const base = opts.trim();
    const extra = item ? includedSides(item, lang) : "";
    if (!base) return extra;
    if (extra && base.toLowerCase().indexOf("buah") === -1 && base.toLowerCase().indexOf("orange") === -1) return base + ", " + extra;
    return base;
  }
  const parts = [opts.nb, opts.cook, opts.sayur].filter(Boolean);
  const pg = optionGroupsText(opts, item, lang);
  if (pg) parts.push(pg);
  const ad = item ? addonText(opts, item, lang) : "";
  if (ad) parts.push(ad);
  const extra = item ? includedSides(item, lang) : "";
  if (extra) parts.push(extra);
  return parts.join(", ");
}

function catalogItemForLine(line) {
  if (!line) return null;
  if (line.category && (line.nameEn != null || line.hasNB != null || line.hasSayur != null) && !line.qty) return line;
  let item = null;
  if (typeof menuById === "function" && line.id != null) item = menuById(line.id);
  if (!item && line.code && typeof slcMenuIdFromCode === "function" && typeof menuById === "function") {
    item = menuById(slcMenuIdFromCode(line.code));
  }
  if (!item && line.code) {
    const menu = (typeof S === "function" ? S().menu : null) || (typeof CONFIG !== "undefined" ? CONFIG.menu : []) || [];
    item = menu.find((m) => m.code === line.code) || null;
  }
  return item || null;
}

function itemNameBm(line) {
  const item = catalogItemForLine(line);
  if (item && item.name) return item.name;
  if (line && line.nameBm) return line.nameBm;
  if (line && line.name) return line.name;
  return "Menu";
}

function itemNoteText(line) {
  return String((line && line.note) || "").trim();
}

function itemOptsAndNoteText(line) {
  const item = (typeof catalogItemForLine === "function") ? catalogItemForLine(line) : ((typeof menuById === "function") ? menuById(line && line.id) : null);
  const opts = (typeof optsText === "function") ? optsText(line && line.opts, item) : "";
  const note = itemNoteText(line);
  const bits = [];
  if (opts) bits.push(opts);
  if (note) bits.push((typeof t === "function" ? t("noteShort") : "Nota") + ": " + note);
  return bits.join(" · ");
}

function itemSubHtml(line) {
  const item = (typeof catalogItemForLine === "function") ? catalogItemForLine(line) : ((typeof menuById === "function") ? menuById(line && line.id) : null);
  const opts = (typeof optsText === "function") ? optsText(line && line.opts, item) : "";
  const note = itemNoteText(line);
  let html = "";
  if (opts) html += '<div class="sub">' + escapeHtml(opts) + "</div>";
  if (note) html += '<div class="sub item-note">' + escapeHtml((typeof t === "function" ? t("noteShort") : "Nota") + ": " + note) + "</div>";
  return html;
}

function lineTotal(line) {
  const item = menuById(line.id);
  const price = line.price != null ? line.price : (item ? lineUnitPrice(item, line.opts) : 0);
  return price * (line.qty || 0);
}

function cartTotal(lines) {
  return (lines || []).reduce((s, l) => s + lineTotal(l), 0);
}

function pad2(n) { return String(n).padStart(2, "0"); }

function toISODate(d) {
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}

const KL_TZ = "Asia/Kuala_Lumpur";

function klParts(date) {
  const d = (date instanceof Date) ? date : new Date(date || Date.now());
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: KL_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  });
  const out = {};
  fmt.formatToParts(d).forEach((x) => { if (x.type !== "literal") out[x.type] = x.value; });
  return {
    year: Number(out.year),
    month: Number(out.month),
    day: Number(out.day),
    hour: Number(out.hour),
    minute: Number(out.minute),
    second: Number(out.second)
  };
}

function klTodayDate(now) {
  const p = klParts(now || new Date());
  return new Date(p.year, p.month - 1, p.day);
}

function parseISODate(iso) {
  const [y, m, d] = (iso || "").split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatDateMy(iso) {
  if (!iso) return "";
  const dt = parseISODate(iso);
  const en = typeof getLang === "function" && getLang() === "en";
  const days = en
    ? ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    : ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
  return days[dt.getDay()] + ", " + pad2(dt.getDate()) + "/" + pad2(dt.getMonth() + 1) + "/" + dt.getFullYear();
}

function todayISO(now) {
  const p = klParts(now || new Date());
  return p.year + "-" + pad2(p.month) + "-" + pad2(p.day);
}
function isoFromYmd(y, m, d) {
  return y + "-" + pad2(m) + "-" + pad2(d);
}
function addDaysISO(iso, n) {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + Number(n) || 0);
  return isoFromYmd(d.getFullYear(), d.getMonth() + 1, d.getDate());
}
function startOfWeekISO(iso) {
  const d = parseISODate(iso || todayISO());
  const dow = d.getDay();
  d.setDate(d.getDate() - (dow === 0 ? 6 : dow - 1));
  return isoFromYmd(d.getFullYear(), d.getMonth() + 1, d.getDate());
}
function endOfWeekISO(iso) {
  return addDaysISO(startOfWeekISO(iso), 6);
}
function startOfMonthISO(iso) {
  const p = String(iso || todayISO()).slice(0, 7);
  return p + "-01";
}
function endOfMonthISO(iso) {
  return addDaysISO(startOfMonthISO(addDaysISO(startOfMonthISO(iso), 32)), -1);
}
function dashPeriodRange(kind, from, to, now) {
  const today = todayISO(now);
  kind = kind || "month";
  if (kind === "today") return { kind: kind, from: today, to: today };
  if (kind === "week") {
    const start = startOfWeekISO(today);
    return { kind: kind, from: start, to: endOfWeekISO(today) };
  }
  if (kind === "last_month") {
    const last = addDaysISO(startOfMonthISO(today), -1);
    return { kind: kind, from: startOfMonthISO(last), to: last };
  }
  if (kind === "custom") {
    let a = from || today;
    let b = to || today;
    if (a > b) { const x = a; a = b; b = x; }
    return { kind: kind, from: a, to: b };
  }
  return { kind: "month", from: startOfMonthISO(today), to: endOfMonthISO(today) };
}
function previousEquivalentRange(range) {
  if (!range || !range.from || !range.to) return null;
  if (range.kind === "today") {
    const y = addDaysISO(range.from, -1);
    return { kind: "today", from: y, to: y };
  }
  if (range.kind === "week") {
    return { kind: "week", from: addDaysISO(range.from, -7), to: addDaysISO(range.to, -7) };
  }
  if (range.kind === "month" || range.kind === "last_month") {
    const last = addDaysISO(range.from, -1);
    return { kind: "last_month", from: startOfMonthISO(last), to: last };
  }
  const days = Math.round((parseISODate(range.to) - parseISODate(range.from)) / 86400000) + 1;
  const to = addDaysISO(range.from, -1);
  return { kind: "custom", from: addDaysISO(to, 1 - days), to: to };
}
function dateInRange(iso, from, to) {
  const d = String(iso || "").slice(0, 10);
  return !!d && d >= from && d <= to;
}
function paymentKlDate(p) {
  if (!p) return "";
  if (p.payment_date) return String(p.payment_date).slice(0, 10);
  const raw = p.at || p.created_at || p.createdAt || "";
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(raw))) return String(raw);
  try {
    const parts = klParts(raw);
    return isoFromYmd(parts.year, parts.month, parts.day);
  } catch (e) {
    return String(raw).slice(0, 10);
  }
}
function normalizePayMethod(p) {
  const m = String((p && (p.method || p.payment_method || p.pay_channel)) || "").toLowerCase();
  if (m === "cash" || m === "tunai") return "cash";
  return "duitnow";
}
function payMethodLabel(p) {
  return normalizePayMethod(p) === "cash" ? t("payCash") : t("payDuitNowTransfer");
}
function collectOrderPayments(order) {
  const rows = (order && order.payments) ? order.payments.slice() : [];
  if (rows.length) return rows;
  if (order && order.paid) {
    return [{
      method: "duitnow",
      amount: (typeof orderTotal === "function") ? orderTotal(order) : 0,
      at: order.createdAt || order.created_at || "",
      payment_date: String(order.createdAt || order.created_at || order.date || "").slice(0, 10)
    }];
  }
  return [];
}

/* Split dashboard "Duit masuk" into food sales vs delivery fee (the fee is paid
   onward to the Lalamove rider, not cafe revenue).

   Approach:
   - received = sum of payments in the current period + payment-method filter.
   - On each order, every payment (any date or method) is applied in time order,
     food first, then the delivery fee, capped at that order's fee. So a later
     cash payment is not treated as food if DuitNow already covered the food,
     and a December rider-fee payment is not treated as food if November already
     paid the food.
   - The delivery-fee portion is how much of the *filtered* payments was applied
     to the rider fee.
   - Food sales portion = max(0, received - delivery-fee portion). Never negative.
     When a rider fee was collected in the filter, Jualan + Caj rider = Diterima. */
function moneyInParts(payRows) {
  function round2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function allocKey(p, amount) {
    const raw = (p && (p.at || p.created_at || p.createdAt || p.payment_date)) || "";
    const amt = amount != null ? amount : (p && p.amount);
    const method = (typeof normalizePayMethod === "function") ? normalizePayMethod(p) : "";
    return String(raw) + "|" + String(round2(amt)) + "|" + method;
  }
  function sameOrder(x, o) {
    return x.order === o || (x.order && o && (x.order.id === o.id || (o.mcoreOrderId && x.order.mcoreOrderId === o.mcoreOrderId)));
  }
  const rows = payRows || [];
  const received = round2(rows.reduce(function (n, r) { return n + (Number(r.amount) || 0); }, 0));
  let fee = 0;
  const seen = {};
  rows.forEach(function (r) {
    const o = r.order;
    if (!o) return;
    const id = String(o.id || o.mcoreOrderId || "");
    if (!id || seen[id]) return;
    seen[id] = 1;
    const filterCounts = {};
    rows.forEach(function (x) {
      if (!sameOrder(x, o)) return;
      const k = allocKey(x.payment || x, x.amount);
      filterCounts[k] = (filterCounts[k] || 0) + 1;
    });
    const foodCap = round2((typeof foodTotal === "function") ? foodTotal(o) : 0);
    const feeCap = round2((typeof lalamoveTotal === "function") ? lalamoveTotal(o) : 0);
    let foodLeft = foodCap, feeLeft = feeCap;
    const all = ((typeof collectOrderPayments === "function") ? collectOrderPayments(o) : (o.payments || [])).slice();
    all.sort(function (a, b) {
      return String(a.at || a.created_at || a.payment_date || "").localeCompare(String(b.at || b.created_at || b.payment_date || ""));
    });
    all.forEach(function (p) {
      const amt = round2(p.amount);
      const foodTake = Math.min(foodLeft, amt);
      const feeTake = Math.min(feeLeft, Math.max(0, round2(amt - foodTake)));
      foodLeft = round2(foodLeft - foodTake);
      feeLeft = round2(feeLeft - feeTake);
      const k = allocKey(p, p.amount);
      if (filterCounts[k]) {
        filterCounts[k] -= 1;
        fee = round2(fee + feeTake);
      }
    });
  });
  const food = Math.max(0, round2(received - fee));
  return { food: food, fee: fee, received: received };
}

/* Tutup Sabtu & Ahad. Order sehari awal. Selepas waktu tutup (default 6.00 petang), esok juga ditutup. */
function parseCutoffTime(v) {
  const m = /^(\d{1,2})[:.](\d{2})$/.exec(String(v == null ? "" : v).trim());
  if (!m) return null;
  const h = Number(m[1]), mi = Number(m[2]);
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}
/* Minutes after midnight. Saved cutoffTime wins, then a saved cutoffHour, then CONFIG (18:00). */
function cutoffMinutes() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(CONFIG.storage.settings) || "{}") || {}; } catch (e) { saved = {}; }
  const t1 = parseCutoffTime(saved.cutoffTime);
  if (t1 != null) return t1;
  if (saved.cutoffHour != null && saved.cutoffHour !== "" && isFinite(Number(saved.cutoffHour))) {
    return Math.min(23, Math.max(0, Math.floor(Number(saved.cutoffHour)))) * 60;
  }
  const t2 = parseCutoffTime(CONFIG.cutoffTime);
  return t2 != null ? t2 : 18 * 60;
}
function cutoffTimeValue() {
  const m = cutoffMinutes();
  return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
}
/* "6.00 petang" / "6.00 pm" */
function cutoffTimeLabel(lang) {
  const m = cutoffMinutes(), h = Math.floor(m / 60), mm = String(m % 60).padStart(2, "0");
  const h12 = (h % 12) || 12;
  if ((lang || ((typeof getLang === "function") ? getLang() : "ms")) === "en") return h12 + "." + mm + " " + (h < 12 ? "am" : "pm");
  const part = h < 12 ? "pagi" : (h < 14 ? "tengah hari" : (h < 19 ? "petang" : "malam"));
  return h12 + "." + mm + " " + part;
}
/* True when tomorrow would be orderable except that today's cut-off has passed. */
function tomorrowClosedByCutoff(now) {
  now = now || new Date();
  const tom = addDaysISO(todayISO(now), 1);
  if (isClosedDay(tom) || isBlockedDate(tom)) return false;
  return now >= lunchCutoff(tom);
}
/* Whole hour for readers that only know cutoffHour (rounded up, so they are never stricter). */
function cutoffHour() {
  return Math.min(23, Math.ceil(cutoffMinutes() / 60));
}

function lunchCutoff(iso) {
  const [y, m, d] = (iso || "").split("-").map(Number);
  if (!y || !m || !d) return new Date(NaN);
  /* cutoffHour (default 18) Asia/Kuala_Lumpur on the calendar day before the order date (KL is UTC+8, no DST). */
  const prev = new Date(Date.UTC(y, m - 1, d));
  prev.setUTCDate(prev.getUTCDate() - 1);
  const mins = cutoffMinutes();
  return new Date(Date.UTC(prev.getUTCFullYear(), prev.getUTCMonth(), prev.getUTCDate(), Math.floor(mins / 60), mins % 60, 0, 0) - 8 * 3600 * 1000);
}

function isSunday(iso) {
  return parseISODate(iso).getDay() === 0;
}

function isClosedDay(iso) {
  const day = parseISODate(iso).getDay();
  return day === 0 || day === 6;
}

function parseBlockedDates(raw) {
  if (Array.isArray(raw)) return raw.map(String).map((s) => s.trim()).filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));
  return String(raw || "").split(/[,\s]+/).map((s) => s.trim()).filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));
}

function blockedDatesList() {
  const s = typeof S === "function" ? S() : CONFIG;
  return parseBlockedDates(s.blockedDates || CONFIG.blockedDates || []);
}

function maxAdvanceDays() {
  const s = typeof S === "function" ? S() : CONFIG;
  const n = Number(s.maxAdvanceDays != null ? s.maxAdvanceDays : CONFIG.maxAdvanceDays);
  return n > 0 ? n : 28;
}

function isBlockedDate(iso) {
  return blockedDatesList().indexOf(iso) >= 0;
}

function isDateOrderable(iso, now) {
  now = now || new Date();
  if (!iso) return false;
  if (isClosedDay(iso)) return false;
  if (isBlockedDate(iso)) return false;
  if (iso <= todayISO(now)) return false;
  if (now >= lunchCutoff(iso)) return false;
  const today = klTodayDate(now);
  const last = toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + maxAdvanceDays()));
  if (iso > last) return false;
  return true;
}

function firstOrderableDate(now) {
  now = now || new Date();
  const d = klTodayDate(now);
  for (let i = 0; i < 21; i++) {
    const iso = toISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i));
    if (isDateOrderable(iso, now)) return iso;
  }
  return "";
}

function upcomingOrderableDates(count, now) {
  now = now || new Date();
  const out = [];
  const d = klTodayDate(now);
  for (let i = 0; i < 42 && out.length < (count || 14); i++) {
    const iso = toISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i));
    if (isDateOrderable(iso, now)) out.push(iso);
  }
  return out;
}


function compactAddr(s) {
  return String(s || "").toLowerCase().replace(/[\s,.;:]+/g, " ").trim();
}

function normalizeRoomValue(raw) {
  let s = String(raw || "").trim();
  s = s.replace(/^(no\.?\s*)?(bilik|room)\s*[:.\-–]?\s*/i, "").trim();
  return s.replace(/\s+/g, " ").slice(0, 40);
}

function parseRoomFromAddress(addr) {
  const raw = String(addr || "").trim();
  const m = raw.match(/,?\s*(Bilik|Room)\s*:\s*(.+)\s*$/i);
  if (!m) return { address: raw, room: "" };
  const room = normalizeRoomValue(m[2]);
  const base = raw.slice(0, m.index).trim().replace(/[\s,]+$/, "");
  return { address: base, room: room };
}

function addressWithRoom(addr, room) {
  const base = parseRoomFromAddress(addr).address;
  const r = normalizeRoomValue(room);
  return r ? (base + ", Bilik: " + r) : base;
}

function formatRoomLabel(room) {
  const r = normalizeRoomValue(room);
  if (!r) return "";
  const prefix = (typeof t === "function") ? t("roomShort") : "Bilik";
  return prefix + ": " + r;
}

function orderRoomValue(order) {
  if (!order) return "";
  const fromField = normalizeRoomValue(order.room || order.roomNo || "");
  if (fromField) return fromField;
  return parseRoomFromAddress(order.address || "").room;
}


function buildWhatsAppUrl(phoneOrText, textMaybe) {
  let number, text;
  if (textMaybe === undefined) {
    number = CONFIG.whatsappNumber;
    text = phoneOrText;
  } else {
    number = String(phoneOrText).replace(/\D/g, "");
    if (number.startsWith("0")) number = "6" + number;
    if (!number.startsWith("60") && number.length >= 8) number = "60" + number;
    text = textMaybe;
  }
  return "https://wa.me/" + number + "?text=" + encodeURIComponent(text);
}



function loadOrders() {
  try {
    const raw = localStorage.getItem(CONFIG.storage.orders);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function saveOrders(orders) {
  localStorage.setItem(CONFIG.storage.orders, JSON.stringify(orders));
}

function customerWaTemplates(order, kind, extra) {
  extra = extra || {};
  const name = order.name || "pelanggan";
  const slot = slotById(order.slot);
  const when = [order.date ? formatDateMy(order.date) : "", slot ? slot.label : ""].filter(Boolean).join(", ");
  if (kind === "payment") {
    return "Salam, " + name + ".\n\nBayaran untuk pesanan di " + CONFIG.cafeName + " telah diterima. Pesanan dimasukkan ke kalendar" + (when ? " (" + when + ")" : "") + ".\n\nTerima kasih.\nKak Nur";
  }
  if (kind === "proof_rejected") {
    const reason = extra.reason || order.proofRejectReason || "—";
    return "Salam, " + name + ".\n\nBukti bayaran" + (order.receiptNo ? " (" + order.receiptNo + ")" : "") + " tidak dapat disahkan.\nSebab: " + reason + ".\n\nSila muat naik semula bukti yang jelas melalui link ini:\n" + trackUrl(order) + "\n\nAtau hantar slip dalam WhatsApp ini.\n\nTerima kasih.\nKak Nur";
  }
  if (kind === "rider") {
    return "Salam, " + name + ".\n\nRider Lalamove sudah dalam perjalanan menghantar pesanan.\n\nTerima kasih.\nKak Nur";
  }
  return "";
}


/* ---------- Structured address + quote-workflow WhatsApp texts ----------
   WhatsApp text is always BM, whatever the UI language. */
function formatAddressParts(p) {
  if (!p || typeof p !== "object") return "";
  const c = (v) => String(v == null ? "" : v).trim();
  const out = [c(p.no), c(p.jalan), c(p.taman)].filter(Boolean);
  const city = [c(p.poskod), c(p.bandar)].filter(Boolean).join(" ");
  if (city) out.push(city);
  if (c(p.negeri)) out.push(c(p.negeri));
  return out.join(", ");
}
/* Address shown to people: structured parts when the order has them, else the stored string. */
function orderAddressText(order) {
  if (!order) return "";
  const fromParts = formatAddressParts(order.addressParts);
  if (fromParts) return fromParts;
  return parseRoomFromAddress(order.address || "").address || "";
}
function orderLocationNote(order) {
  const p = order && order.addressParts;
  return p && typeof p === "object" ? String(p.nota || "").trim() : "";
}
const WA_SLOT_TEXT = "10.00 pagi – 1.00 petang";
function waDayDateMs(iso) {
  if (!iso) return "";
  const dt = parseISODate(iso);
  const days = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
  return days[dt.getDay()] + ", " + pad2(dt.getDate()) + "/" + pad2(dt.getMonth() + 1) + "/" + dt.getFullYear();
}
function waOrderDates(order) {
  if (order && order.mode === "package") return (order.days || []).map((d) => d.date).filter(Boolean).sort();
  return order && order.date ? [order.date] : [];
}
function waOrderDayText(order) {
  return waOrderDates(order).map(waDayDateMs).join(" / ");
}
function waOrderNo(order) {
  return String((order && (order.receiptNo || order.id)) || "").trim();
}
function waOrderToCafe(order, link) {
  const s = S();
  const isDel = isDeliveryOnly() || order.type === "delivery";
  const L = [];
  L.push("Salam Kak Nur, saya nak buat pesanan.");
  L.push("");
  L.push("*Pesanan " + waOrderNo(order) + "*");
  L.push("Nama: " + (order.name || ""));
  L.push("Telefon: " + (order.phone || ""));
  if (isDel) {
    L.push("Alamat: " + orderAddressText(order));
    const room = orderRoomValue(order);
    const qLoc = (order.quickLocId && typeof quickLocById === "function") ? quickLocById(order.quickLocId) : null;
    if (room) L.push(((qLoc && qLoc.roomLabelBm) || "No. bilik") + ": " + room);
    const nota = orderLocationNote(order);
    if (nota) L.push("Nota lokasi: " + nota);
  }
  L.push("Tarikh hantar: " + waOrderDayText(order));
  L.push("Waktu: " + WA_SLOT_TEXT);
  L.push("");
  L.push("----------------");
  if (order.mode === "package") {
    (order.days || []).forEach((d) => L.push("• " + packageDayLabel(d) + " × 1 — " + money(s.packagePrice)));
  } else {
    sortedOrderLines(order.items).forEach((l) => {
      const item = (typeof catalogItemForLine === "function") ? catalogItemForLine(l) : menuById(l.id);
      const name = (typeof itemNameBm === "function") ? itemNameBm(l) : ((item && item.name) || l.name || "Menu");
      L.push("• " + name + " × " + l.qty + " — " + money(lineTotal(l)));
      const ot = optsText(l.opts, item || { hasSayur: false }, "ms");
      if (ot) L.push("  " + ot);
      const note = (typeof lineHasNoNote === "function" && l.note && lineHasNoNote(l)) ? "" : String(l.note || "").trim();
      if (note) L.push("  Nota: " + note);
    });
  }
  L.push("----------------");
  L.push("*Jumlah makanan: " + money(foodTotal(order)) + "*");
  const fixedFee = isDel ? quickLocFixedFeeValue(order.quotedFeeHint) : null;
  if (fixedFee != null) {
    L.push("Caj penghantaran (kadar tetap): " + money(fixedFee));
    L.push("*Jumlah: " + money(foodTotal(order) + fixedFee) + "*");
  } else if (isDel) L.push("(Caj penghantaran akan dimaklumkan oleh Kak Nur)");
  L.push("");
  L.push("Link pesanan: " + (link || trackUrl(order)));
  return L.join("\n");
}
function waQuoteText(order) {
  const food = foodTotal(order), fee = lalamoveTotal(order);
  return "Salam " + (order.name || "") + ",\n\n" +
    "Terima kasih atas pesanan anda. Berikut sebut harga untuk pesanan " + waOrderNo(order) + ":\n\n" +
    "Jumlah makanan: " + money(food) + "\n" +
    "Caj penghantaran: " + money(fee) + "\n" +
    "*Jumlah perlu dibayar: " + money(food + fee) + "*\n\n" +
    "Tarikh hantar: " + waOrderDayText(order) + " (" + WA_SLOT_TEXT + ")\n\n" +
    "Sila buat pembayaran dan muat naik bukti bayaran melalui link ini:\n" + trackUrl(order) + "\n\n" +
    "Terima kasih.\nKak Nur";
}
/* Cancel reasons (B1). The stored/WhatsApp reason is always BM; labels use i18n keys. */
const CANCEL_REASONS = [
  { id: "unpaid", key: "cancelReasonUnpaid", bm: "Tidak dibayar" },
  { id: "customer", key: "cancelReasonCustomer", bm: "Pelanggan batal" },
  { id: "stock", key: "cancelReasonStock", bm: "Stok habis" },
  { id: "other", key: "cancelReasonOther", bm: "" }
];
function waCancelText(order, reason) {
  return "Salam " + ((order && order.name) || "") + ",\n\n" +
    "Mohon maaf, pesanan " + waOrderNo(order) + " telah dibatalkan.\n" +
    "Sebab: " + String(reason || "").trim() + "\n\n" +
    "Jika ada sebarang pertanyaan, boleh balas mesej ini.\n" +
    "Terima kasih.\nKak Nur";
}
function waPayReminderText(order) {
  const due = (typeof orderBalance === "function") ? orderBalance(order) : orderTotal(order);
  return "Salam " + ((order && order.name) || "") + ",\n\n" +
    "Sekadar peringatan, pesanan " + waOrderNo(order) + " masih menunggu bayaran.\n" +
    "*Jumlah: " + money(due) + "*\n\n" +
    "Sila buat pembayaran melalui link ini:\n" + trackUrl(order) + "\n\n" +
    "Terima kasih.\nKak Nur";
}
/* When the quote was sent: latest awaiting_payment event that follows an awaiting_quote one. */
function quoteSentAt(order) {
  const h = ((order && order.statusHistory) || []).filter((e) => e && e.at);
  let seenQuote = false, at = "";
  h.slice().sort((a, b) => String(a.at).localeCompare(String(b.at))).forEach((e) => {
    const st = (typeof canonicalStatus === "function") ? canonicalStatus(e.status) : e.status;
    if (st === "awaiting_quote") seenQuote = true;
    else if (st === "awaiting_payment" && seenQuote) at = e.at;
  });
  return at;
}
function waProofNotifyText(order) {
  return "Salam Kak Nur, saya dah buat pembayaran untuk pesanan " + waOrderNo(order) + " dan muat naik bukti bayaran.\n" + trackUrl(order);
}
function waReceiptText(order) {
  return "Salam " + (order.name || "") + ",\n\n" +
    "Bayaran untuk pesanan " + waOrderNo(order) + " telah disahkan. Terima kasih!\n" +
    "Resit boleh dilihat dan dimuat turun di sini:\n" + trackUrl(order) + "\n\n" +
    "Pesanan anda akan dihantar pada " + waOrderDayText(order) + " (" + WA_SLOT_TEXT + ").\n\n" +
    "Kak Nur";
}

/* ---------- Tetapan tersimpan (owner) menggantikan nilai lalai ---------- */
function deepMerge(base, over) {
  if (!over || typeof over !== "object" || Array.isArray(over)) return over != null ? over : base;
  const out = Array.isArray(base) ? base.slice() : Object.assign({}, base || {});
  Object.keys(over).forEach((k) => {
    if (over[k] && typeof over[k] === "object" && !Array.isArray(over[k]) && typeof out[k] === "object" && !Array.isArray(out[k])) {
      out[k] = deepMerge(out[k], over[k]);
    } else {
      out[k] = over[k];
    }
  });
  return out;
}

function getSettings() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(CONFIG.storage.settings) || "{}") || {};
  } catch (e) { saved = {}; }
  const s = deepMerge(CONFIG, saved);
  if (saved.menu) s.menu = saved.menu;
  if (saved.categories) s.categories = saved.categories;
  /* Fixed 10:00 am – 1:00 pm window. Ignore stale cached/remote hourly slots. */
  if (CONFIG.slots && CONFIG.slots.length) s.slots = CONFIG.slots;
  else if (saved.slots) s.slots = saved.slots;
  if (saved.options) s.options = deepMerge(CONFIG.options, saved.options);
  if (saved.packageProteins) s.packageProteins = saved.packageProteins;
  return s;
}

function saveSettings(partial) {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(CONFIG.storage.settings) || "{}") || {}; } catch (e) { saved = {}; }
  const next = deepMerge(saved, partial || {});
  localStorage.setItem(CONFIG.storage.settings, JSON.stringify(next));
  return getSettings();
}

function S() { return getSettings(); }

function menuById(id) {
  return S().menu.find((m) => String(m.id) === String(id));
}

function cookOptionsFor(item) {
  if (!item || !item.hasCook) return null;
  const opt = S().options;
  /* Per-item group (e.g. cookBawal) wins when that group exists; otherwise the protein/name rule below. */
  const g = item.cookGroup && opt[item.cookGroup];
  if (g && Array.isArray(g.keys) && g.keys.length) return g;
  const name = (item.name || "").toLowerCase();
  if (name.indexOf("salmon") >= 0) return opt.cookSalmon || opt.cookIkan;
  return item.protein === "ayam" ? opt.cookAyam : opt.cookIkan;
}

function slotById(id) {
  if (!id) return null;
  return allKnownSlots().find((s) => s.id === id) || null;
}

function orderTypeLabel(id) {
  if (id === "delivery") return (typeof t === "function") ? t("deliveryFull") : "Delivery (Lalamove)";
  if (id === "pickup") return (typeof t === "function") ? t("pickupFull") : "Ambil sendiri";
  const row = (S().orderTypes || CONFIG.orderTypes).find((x) => x.id === id);
  return row ? row.label : id;
}

/* A category with hidden:true is kept in payload.categories (owner still sees it) but not shown to customers. */
function categoryIsHidden(id) {
  const c = (S().categories || []).find((x) => x && x.id === id);
  return !!(c && c.hidden === true);
}
function activeMenu() {
  return (S().menu || []).filter((m) => m.active !== false && !categoryIsHidden(m.category));
}

/* Section order comes from payload.categories (one source for customer menu, chips, owner Menu & Harga
   and Tempahan Baru). Categories an item uses but the list lacks (old cache) are added at the end in menu order. */
const MAIN_SECTION_CATS = ["set", "grill"];
function isMainSectionCat(cat) {
  const c = String(cat || "");
  return !c || MAIN_SECTION_CATS.indexOf(c) >= 0;
}
function menuCategoryOrder(menu) {
  const out = [];
  const add = (id) => {
    const c = String(id == null ? "" : id);
    if (c === "semua" || c === "package" || out.indexOf(c) >= 0) return;
    out.push(c);
  };
  ((typeof S === "function" ? S().categories : null) || []).forEach((c) => { if (c && c.id) add(c.id); });
  (menu || (typeof S === "function" ? S().menu : []) || []).forEach((m) => { if (m) add(m.category); });
  return out;
}
/* Customer sections after the untitled main block (Set + Grill), e.g. lauk, tambahan, frozen. */
function menuSectionOrder(menu) {
  return menuCategoryOrder(menu).filter((c) => !isMainSectionCat(c));
}
/* Display order for an order's lines (v102): same section order as the customer menu (payload.categories),
   then position in payload.menu, then the stored order. Lines whose item is not in the menu go last, in stored order.
   Returns a NEW array; order.items is never changed (Edit Item / saves keep the stored order and indexes). */
function sortedOrderLines(items) {
  const list = Array.isArray(items) ? items : [];
  const menu = (typeof S === "function" ? S().menu : null) || [];
  const cats = menuCategoryOrder(menu);
  const big = 1e6;
  return list.map((l, i) => {
    const it = (typeof catalogItemForLine === "function") ? catalogItemForLine(l) : null;
    const pos = it ? menu.findIndex((m) => m && (String(m.id) === String(it.id) || (!!it.code && m.code === it.code))) : -1;
    const ci = it ? cats.indexOf(String(it.category == null ? "" : it.category)) : -1;
    return { l: l, i: i, c: it && ci >= 0 ? ci : big, p: pos >= 0 ? pos : big };
  }).sort((a, b) => a.c - b.c || a.p - b.p || a.i - b.i).map((x) => x.l);
}

function proteinById(id) {
  return (S().packageProteins || []).find((p) => p.id === id);
}

function shortProtein(idOrName) {
  const p = proteinById(idOrName);
  const n = (p ? p.name : String(idOrName || "")).toUpperCase();
  return n.replace(/^IKAN\s+/, "");
}

function shortCook(s) {
  s = String(s || "");
  if (/lada hitam/i.test(s)) return "LADA HITAM";
  return s.toUpperCase();
}

function packageDayLabel(day) {
  if (!day || !day.date) return "";
  const d = parseISODate(day.date);
  const days = ["AHAD", "ISNIN", "SELASA", "RABU", "KHAMIS", "JUMAAT", "SABTU"];
  const dishes = (day.dishes || []).map((x) => shortProtein(x.protein || x.id || x.name) + " " + shortCook(x.cook)).join(", ");
  return days[d.getDay()] + " (" + d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear() + ") - " + dishes;
}

function dayCount(order) {
  if (order.mode === "package") return (order.days || []).length;
  return order.date ? 1 : 0;
}

function foodTotal(order) {
  const s = S();
  if (order.mode === "package") return dayCount(order) * Number(s.packagePrice || 0);
  return cartTotal(order.items);
}

function lalamoveTotal(order) {
  if (!order || order.type !== "delivery") return 0;
  if (order.deliveryFee != null && order.deliveryFee !== "") return Number(order.deliveryFee) || 0;
  return 0;
}

function orderTotal(order) {
  return foodTotal(order) + lalamoveTotal(order);
}

function receiptNoFor(dateISO, existing) {
  const d = dateISO ? parseISODate(dateISO) : new Date();
  const base = String(d.getFullYear()).slice(-2) + pad2(d.getMonth() + 1) + pad2(d.getDate());
  const used = (existing || []).map((o) => o.receiptNo).filter(Boolean);
  if (!used.includes(base)) return base;
  let n = 2;
  while (used.includes(base + "-" + n)) n++;
  return base + "-" + n;
}

function shortDateMy(iso) {
  if (!iso) return "";
  const d = parseISODate(iso);
  const days = ["AHD", "ISN", "SEL", "RAB", "KHA", "JUM", "SAB"];
  return days[d.getDay()] + " - " + pad2(d.getDate()) + "/" + pad2(d.getMonth() + 1) + "/" + String(d.getFullYear()).slice(-2);
}

function formatDateTimeMy(iso) {
  if (!iso) return "";
  const p = klParts(new Date(iso));
  return pad2(p.day) + "/" + pad2(p.month) + "/" + p.year + ", " + pad2(p.hour) + ":" + pad2(p.minute);
}

function newOrderId() {
  const a = new Uint8Array(8);
  try {
    if (crypto && crypto.getRandomValues) crypto.getRandomValues(a);
    else for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
  } catch (e) {
    for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
  }
  return "sl_" + Array.from(a).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function trackUrl(orderOrId) {
  const s = S();
  let base = (s.publicBaseUrl || "").replace(/\/+$/, "");
  if (!base && typeof location !== "undefined") {
    base = location.origin + location.pathname.replace(/[^/]+$/, "");
    base = base.replace(/\/+$/, "");
  }
  const id = orderOrId && typeof orderOrId === "object"
    ? (orderOrId.trackingToken || orderOrId.id)
    : orderOrId;
  return base + "/track.html?id=" + encodeURIComponent(id || "");
}




/* Built-in CONFIG.quickLocations merged with slc_settings by id: settings only override the
   fields they actually hold, and built-in entries (e.g. HSAH) always stay in the list. */
function quickLocationsRaw() {
  const cfg = ((typeof CONFIG !== "undefined" && CONFIG.quickLocations) || []).filter(Boolean);
  let saved = [];
  try {
    const s = (typeof S === "function") ? S() : null;
    if (s && Array.isArray(s.quickLocations)) saved = s.quickLocations.filter(Boolean);
  } catch (e) { /* ignore */ }
  const keyOf = (loc) => String(loc.id || loc.name || "").trim();
  const out = cfg.map((loc) => Object.assign({}, loc));
  saved.forEach((loc) => {
    const id = keyOf(loc);
    if (!id) return;
    const own = {};
    Object.keys(loc).forEach((k) => { if (loc[k] != null && loc[k] !== "") own[k] = loc[k]; });
    const i = out.findIndex((c) => keyOf(c) === id);
    if (i >= 0) out[i] = Object.assign({}, out[i], own);
    else out.push(own);
  });
  return out;
}

/* Owner quick-fee list: numbers 0–999, unique, max 8; falls back to CONFIG.quickFees. */
function parseQuickFees(raw) {
  const arr = Array.isArray(raw) ? raw : String(raw == null ? "" : raw).split(/[,\s;]+/);
  const out = [];
  arr.forEach((v) => {
    const s = String(v == null ? "" : v).replace(/^rm/i, "").trim();
    if (s === "") return;
    const n = Math.round(Number(s) * 100) / 100;
    if (isFinite(n) && n >= 0 && n <= 999 && out.indexOf(n) < 0) out.push(n);
  });
  return out.slice(0, 8);
}
function quickFees() {
  let s = null;
  try { s = (typeof S === "function") ? S() : null; } catch (e) { s = null; }
  const own = (s && Array.isArray(s.quickFees)) ? parseQuickFees(s.quickFees) : [];
  return own.length ? own : parseQuickFees((typeof CONFIG !== "undefined" && CONFIG.quickFees) || []);
}
function feeNum(n) { return (Math.round(Number(n) * 100) / 100).toString(); }

/* Latest delivery fee (> 0) quoted for the same Taman + Poskod (trim, case-insensitive). */
function lastAreaFee(order, list) {
  const p = (order && order.addressParts) || null;
  const key = (x) => String(x == null ? "" : x).trim().toLowerCase();
  if (!p || !key(p.taman) || !key(p.poskod)) return null;
  const hit = (list || []).filter((o) => o && String(o.id) !== String(order.id) && o.addressParts &&
      key(o.addressParts.taman) === key(p.taman) && key(o.addressParts.poskod) === key(p.poskod) &&
      Number(o.deliveryFee) > 0)
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))[0];
  return hit ? Number(hit.deliveryFee) : null;
}

/* Senarai Masak: statuses from payment_confirmed onward (not awaiting_*, not cancelled). */
const COOK_STATUSES = ["payment_confirmed", "in_calendar", "cooking", "ready", "rider_booked", "rider_collect", "on_the_way", "done"];
function isCookable(order) {
  const st = (typeof canonicalStatus === "function") ? canonicalStatus(order && order.status) : (order && order.status);
  return COOK_STATUSES.indexOf(st) >= 0;
}
/* Orders to cook / print for one date (Senarai Masak, bulk DO and small receipts). */
function cookOrdersFor(iso, orders) {
  const datesOf = (o) => (typeof orderDates === "function") ? orderDates(o) : (o.mode === "package" ? (o.days || []).map((d) => d.date) : [o.date]);
  return (orders || []).filter((o) => o && isCookable(o) && datesOf(o).indexOf(iso) >= 0);
}
/* Totals per item for one date: qty, option breakdown and item notes. */
function cookListFor(iso, orders) {
  const rows = {};
  const add = (key, name, qty, opt, note, who) => {
    const r = rows[key] || (rows[key] = { key: key, name: name, qty: 0, opts: {}, notes: [] });
    r.qty += qty;
    const ok = opt || "";
    r.opts[ok] = (r.opts[ok] || 0) + qty;
    if (note) r.notes.push({ text: note, qty: qty, who: who });
  };
  const list = cookOrdersFor(iso, orders);
  list.forEach((o) => {
    if (o.mode === "package") {
      (o.days || []).filter((d) => d && d.date === iso).forEach((d) => add("pkg", (typeof t === "function" ? t("package") : "Pakej"), 1, packageDayLabel(d), "", o.name));
      return;
    }
    (o.items || []).forEach((l) => {
      const item = (typeof catalogItemForLine === "function") ? catalogItemForLine(l) : menuById(l.id);
      const name = (typeof itemDisplayName === "function") ? itemDisplayName(l) : ((item && item.name) || l.name || "");
      const opt = optsText(l.opts, item || { hasSayur: false });
      add(String((item && (item.code || item.id)) || l.code || l.id || name), name, Number(l.qty) || 0, opt, String(l.note || "").trim(), o.name);
    });
  });
  return {
    orders: list.length,
    items: Object.keys(rows).map((k) => rows[k]).sort((a, b) => b.qty - a.qty || String(a.name).localeCompare(String(b.name)))
  };
}

/* Malaysian mobile: 01X-XXXXXXX or 011-XXXXXXXX, with/without dash or space, or 60… / +60….
   Returns 60XXXXXXXXX, or "" when invalid. */
function normalizeMyPhone(raw) {
  let d = String(raw == null ? "" : raw).trim().replace(/[\s\-().]/g, "");
  if (d.charAt(0) === "+") d = d.slice(1);
  if (!/^\d+$/.test(d)) return "";
  if (d.indexOf("60") === 0) d = "0" + d.slice(2);
  if (/^011\d{8}$/.test(d) || /^01[02-9]\d{7}$/.test(d)) return "6" + d;
  return "";
}
/* 60123456789 -> 012-3456789 (for form refill); other input unchanged. */
function displayMyPhone(v) {
  const n = normalizeMyPhone(v);
  if (!n) return String(v == null ? "" : v);
  const d = "0" + n.slice(2);
  return d.slice(0, 3) + "-" + d.slice(3);
}

function quickLocFixedFeeValue(v) {
  if (v == null || v === "") return null;
  const n = Number(v);
  return (isFinite(n) && n >= 0) ? n : null;
}

function quickLocations() {
  const en = (typeof getLang === "function") && getLang() === "en";
  return quickLocationsRaw().filter((loc) => loc && loc.address && isFinite(Number(loc.lat)) && isFinite(Number(loc.lng))).map((loc) => {
    const roomBm = loc.roomLabel || loc.room_label || "";
    const roomEn = loc.roomLabelEn || loc.room_label_en || "";
    return {
      id: String(loc.id || loc.name || "").trim(),
      name: loc.name || loc.nameEn || "",
      nameEn: loc.nameEn || loc.name || "",
      address: String(loc.address || "").trim(),
      lat: Number(loc.lat),
      lng: Number(loc.lng),
      askRoom: loc.askRoom === true || loc.askRoom === "true" || loc.askRoom === 1,
      roomLabel: (en ? (roomEn || roomBm) : (roomBm || roomEn)),
      roomLabelBm: roomBm,
      roomLabelEn: roomEn,
      fixedFee: quickLocFixedFeeValue(loc.fixedFee != null ? loc.fixedFee : loc.fixed_fee)
    };
  }).filter((loc) => loc.id);
}

function quickLocById(id) {
  if (id == null || id === "") return null;
  return quickLocations().find((loc) => String(loc.id) === String(id)) || null;
}

/* Fixed delivery fee for an order placed with a fixed-fee quick location (owner prefill only). */
function orderQuickLocFixedFee(order) {
  if (!order || !order.quickLocId) return null;
  const loc = quickLocById(order.quickLocId);
  if (loc && loc.fixedFee != null) return loc.fixedFee;
  return quickLocFixedFeeValue(order.quotedFeeHint);
}

function deliveryFeeSettings() {
  let s = CONFIG;
  try { if (typeof S === "function") s = S() || CONFIG; } catch (e) { /* ignore */ }
  const d = (s && s.deliveryFee) || {};
  const num = (v, fallback) => {
    const n = Number(v);
    return (v == null || v === "" || !isFinite(n)) ? fallback : n;
  };
  let base = num(d.base != null ? d.base : s.deliveryFeeBase, 7);
  return {
    base: base,
    baseKm: num(d.baseKm != null ? d.baseKm : s.deliveryFeeBaseKm, 5),
    perKm: num(d.perKm != null ? d.perKm : s.deliveryFeePerKm, 0.5),
    maxKm: num(d.maxKm != null ? d.maxKm : s.deliveryMaxKm, 0),
    cafeLat: num(s.cafeLat, 5.603254),
    cafeLng: num(s.cafeLng, 100.484691),
    cafeAddress: (s && s.cafeAddress) || CONFIG.cafeAddress || ""
  };
}

function feeFromDistanceKm(km, settings) {
  const st = settings || deliveryFeeSettings();
  const d = Math.max(0, Number(km) || 0);
  if (d <= st.baseKm) return Math.round(st.base * 100) / 100;
  const extra = Math.ceil(d - st.baseKm);
  return Math.round((st.base + extra * st.perKm) * 100) / 100;
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (x) => Number(x) * Math.PI / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* Official fallback / detour cap: straight-line × 1.3. Trust OSRM only when it
   sits between 0.85× straight and this cap. Longer OSRM routes are treated as
   OSM detours (e.g. the old 6 km Bakar Arang loop to Puteri Ayu). */
const ROUTE_DETOUR_FACTOR = 1.3;
const ROUTE_MIN_FACTOR = 0.85;

function routeDistanceKm(origin, dest, osrmKm) {
  const straight = haversineKm(origin.lat, origin.lng, dest.lat, dest.lng);
  const cap = Math.max(0, straight * (typeof ROUTE_DETOUR_FACTOR === 'number' ? ROUTE_DETOUR_FACTOR : 1.3));
  const osrm = (osrmKm == null ? NaN : Number(osrmKm));
  if (isFinite(osrm) && osrm >= 0 && osrm <= cap + 0.0005 && osrm + 0.0005 >= straight * (typeof ROUTE_MIN_FACTOR === 'number' ? ROUTE_MIN_FACTOR : 0.85)) {
    return { distanceKm: Math.round(osrm * 1000) / 1000, source: "osrm", straightKm: straight, capKm: cap };
  }
  return { distanceKm: Math.round(cap * 1000) / 1000, source: "haversine", straightKm: straight, capKm: cap };
}

function formatDistanceKm(km) {
  if (km == null || !isFinite(Number(km))) return "";
  return Number(km).toFixed(1) + " km";
}

function deliveryChargeLabel(order) {
  const km = order && (order.distanceKm != null ? order.distanceKm : order.distance_km);
  const txt = Number(km) > 0 ? formatDistanceKm(km) : "";
  const base = (typeof t === "function") ? t("deliveryFee") : "Caj hantar";
  return txt ? (base + " (" + txt + ")") : base;
}

function deliveryDistanceSourceLabel(source) {
  if (source === "osrm") return (typeof t === "function") ? t("roadDistance") : "Jarak jalan";
  if (source === "haversine") return (typeof t === "function") ? t("estimateDistance") : "Anggaran (lurus × 1.3)";
  return "";
}

