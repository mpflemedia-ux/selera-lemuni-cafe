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

  // PLACEHOLDER — tukar PIN pemilik sebelum digunakan
  ownerPin: "1234",
  ownerPinIsPlaceholder: true,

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
      askRoom: true
    }
  ],
  /* Bawah baseKm km = base RM; then + perKm for each extra km (ceiled). maxKm 0 = no block. */
  deliveryFee: { base: 7, baseKm: 5, perKm: 0.5, maxKm: 0 },
  /* Extra closed dates (YYYY-MM-DD). Owner can edit in Tetapan. Weekends are always closed. */
  blockedDates: [],
  /* How far ahead a customer may book, in days from today. */
  maxAdvanceDays: 28,
  /* Order cutoff hour in Asia/Kuala_Lumpur on the day before delivery. Overridable via slc_settings. */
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
    { id: "1013", label: "10:00 am – 1:00 pm" }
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
    cookSalmon: { label: "Cara masak", keys: ["Bakar"], defaults: "Bakar" }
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
  { id: "awaiting_payment", label: "Menunggu Bayaran", emoji: "💳" },
  { id: "proof_submitted", label: "Menunggu Pengesahan", emoji: "📄" },
  { id: "payment_confirmed", label: "Bayaran Disahkan", emoji: "✅" },
  { id: "in_calendar", label: "Dalam Kalendar", emoji: "📅" },
  { id: "cooking", label: "Sedang Dimasak", emoji: "👩‍🍳" },
  { id: "ready", label: "Siap", emoji: "🍱" },
  { id: "rider_booked", label: "Rider Ditempah", emoji: "📲" },
  { id: "rider_collect", label: "Rider Ambil", emoji: "🛵" },
  { id: "on_the_way", label: "Dalam Perjalanan", emoji: "🛣️" },
  { id: "done", label: "Selesai", emoji: "🏡" }
];

const STATUS_FLOW = {
  delivery: ["awaiting_payment", "payment_confirmed", "ready", "rider_collect", "on_the_way", "done"],
  pickup: ["awaiting_payment", "payment_confirmed", "ready", "done"]
};

/* Retired stages are no longer offered in the UI. Existing rows keep their
   stored value; display and flow position use the nearest kept status. */
const STATUS_ALIAS = {
  proof_submitted: "awaiting_payment",
  in_calendar: "payment_confirmed",
  cooking: "payment_confirmed",
  rider_booked: "ready"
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
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, """);
}

function menuById(id) {
  return CONFIG.menu.find((m) => String(m.id) === String(id));
}

function cookOptionsFor(item) {
  if (!item || !item.hasCook) return null;
  const name = (item.name || "").toLowerCase();
  if (name.indexOf("salmon") >= 0) return CONFIG.options.cookSalmon;
  return item.protein === "ayam" ? CONFIG.options.cookAyam : CONFIG.options.cookIkan;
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

function includedSides(item, lang) {
  if (!item) return "";
  if (item.category === "lauk") return "";
  /* Sets already list the chosen vegetable in opts.sayur, so only append the fruit. */
  if (item.hasSayur || item.category === "set") {
    const useEn = lang === "en" || (lang == null && typeof getLang === "function" && getLang() === "en");
    if (useEn) return (typeof t === "function") ? t("includedFruit") : "Orange";
    return "Buah oren";
  }
  return "";
}

function optsText(opts, item, lang) {
  if (!opts) return item ? includedSides(item, lang) : "";
  if (typeof opts === "string") {
    const base = opts.trim();
    const extra = item ? includedSides(item, lang) : "";
    if (!base) return extra;
    if (extra && base.toLowerCase().indexOf("buah") === -1 && base.toLowerCase().indexOf("orange") === -1) return base + ", " + extra;
    return base;
  }
  const parts = [opts.nb, opts.cook, opts.sayur].filter(Boolean);
  const extra = item ? includedSides(item, lang) : "";
  if (extra) parts.push(extra);
  return parts.join(", ");
}
