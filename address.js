/* Structured delivery address (customer checkout + owner manual form share it).
   Fields: No. Rumah/Unit, Jalan/Lorong, Taman/Kampung, Poskod (5 digits), Bandar,
   Negeri (16 states), Nota Lokasi (optional). Stored as payload.address_parts plus the
   address string "No, Jalan, Taman, Poskod Bandar, Negeri" (", Bilik: X" when a room is set). */
(function () {
  if (window.AddrForm) return;

  const STATES = [
    "Johor", "Kedah", "Kelantan", "Melaka", "Negeri Sembilan", "Pahang", "Perak", "Perlis",
    "Pulau Pinang", "Sabah", "Sarawak", "Selangor", "Terengganu",
    "W.P. Kuala Lumpur", "W.P. Labuan", "W.P. Putrajaya"
  ];
  const DEFAULT_BANDAR = "Sungai Petani";
  const DEFAULT_NEGERI = "Kedah";
  const FIELDS = [
    { k: "no", id: "No", label: "addrNo", req: true, ac: "address-line1" },
    { k: "jalan", id: "Jalan", label: "addrJalan", req: true, ac: "address-line2" },
    { k: "taman", id: "Taman", label: "addrTaman", req: true, ac: "address-level3" },
    { k: "poskod", id: "Poskod", label: "addrPoskod", req: true, ac: "postal-code" },
    { k: "bandar", id: "Bandar", label: "addrBandar", req: true, ac: "address-level2" },
    { k: "negeri", id: "Negeri", label: "addrNegeri", req: true, ac: "address-level1" }
  ];
  const esc = (v) => escapeHtml(v == null ? "" : String(v));
  const $ = (id) => document.getElementById(id);
  const clean = (v) => String(v == null ? "" : v).trim();

  /* Quick locations with address_parts. Settings saved in slc_settings may predate
     address_parts, so fill them in from config.js by id. */
  function quickLocations() {
    const cfg = (typeof CONFIG !== "undefined" && CONFIG.quickLocations) || [];
    let raw = cfg;
    try {
      const s = S();
      if (s && Array.isArray(s.quickLocations) && s.quickLocations.length) raw = s.quickLocations;
    } catch (e) {}
    return (raw || []).map((loc) => {
      if (!loc) return null;
      const id = clean(loc.id || loc.name);
      const base = cfg.find((c) => clean(c.id || c.name) === id) || {};
      const parts = (loc.address_parts && typeof loc.address_parts === "object") ? loc.address_parts : base.address_parts;
      if (!parts) return null;
      return {
        id: id,
        name: loc.name || base.name || "",
        nameEn: loc.nameEn || base.nameEn || loc.name || "",
        parts: parts,
        askRoom: loc.askRoom != null ? !!loc.askRoom : !!base.askRoom
      };
    }).filter(Boolean);
  }
  function locName(loc) {
    return (typeof getLang === "function" && getLang() === "en") ? (loc.nameEn || loc.name) : (loc.name || loc.nameEn);
  }

  function html(px, opts) {
    opts = opts || {};
    const v = opts.parts || {};
    const quick = opts.quick === false ? [] : quickLocations();
    let h = '<div class="addr-form" id="' + px + 'AddrForm">';
    if (quick.length) {
      h += '<div class="addr-quick"><span class="addr-quick-lbl">' + esc(t("quickLocLabel")) + "</span>" +
        '<div class="chips">' + quick.map((loc) =>
          '<button type="button" class="chip" data-addr-quick="' + esc(loc.id) + '">' + icon("pin", 14) + " " + esc(locName(loc)) + "</button>"
        ).join("") + "</div></div>";
    }
    FIELDS.forEach((f) => {
      const fid = px + "Addr" + f.id;
      const label = '<label for="' + fid + '">' + esc(t(f.label)) + (f.req ? ' <span class="req" aria-hidden="true">*</span>' : "") + "</label>";
      if (f.k === "negeri") {
        const cur = clean(v.negeri) || DEFAULT_NEGERI;
        const list = STATES.indexOf(cur) >= 0 ? STATES : STATES.concat([cur]);
        h += label + '<select class="field" id="' + fid + '" data-addr-k="negeri" autocomplete="' + f.ac + '">' +
          list.map((st) => '<option value="' + esc(st) + '"' + (st === cur ? " selected" : "") + ">" + esc(st) + "</option>").join("") + "</select>";
      } else if (f.k === "poskod") {
        h += label + '<input class="field" id="' + fid + '" data-addr-k="poskod" type="text" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" autocomplete="' + f.ac + '" placeholder="08000" value="' + esc(v.poskod) + '" />';
      } else {
        const val = f.k === "bandar" ? (clean(v.bandar) || DEFAULT_BANDAR) : v[f.k];
        h += label + '<input class="field" id="' + fid + '" data-addr-k="' + f.k + '" type="text" autocomplete="' + f.ac + '" maxlength="120" value="' + esc(val) + '" />';
      }
    });
    h += '<div class="addr-room" id="' + px + 'AddrRoomWrap"' + (opts.room ? "" : " hidden") + ">" +
      '<label for="' + px + 'AddrRoom">' + esc(t("roomLabel")) + "</label>" +
      '<input class="field" id="' + px + 'AddrRoom" type="text" autocomplete="off" maxlength="40" placeholder="' + esc(t("roomPlaceholder")) + '" value="' + esc(opts.room || "") + '" /></div>';
    h += '<label for="' + px + 'AddrNota">' + esc(t("addrNota")) + ' <span class="hint-inline">' + esc(t("optionalShort")) + "</span></label>" +
      '<textarea class="field" id="' + px + 'AddrNota" data-addr-k="nota" rows="2" maxlength="200" placeholder="' + esc(t("addrNotaPh")) + '">' + esc(v.nota) + "</textarea>";
    h += "</div>";
    return h;
  }

  function read(px) {
    const parts = {};
    FIELDS.concat([{ k: "nota", id: "Nota" }]).forEach((f) => {
      const el = $(px + "Addr" + f.id);
      parts[f.k] = el ? clean(el.value) : "";
    });
    parts.poskod = parts.poskod.replace(/\D/g, "");
    const roomWrap = $(px + "AddrRoomWrap");
    const roomEl = $(px + "AddrRoom");
    const roomRaw = (roomWrap && !roomWrap.hidden && roomEl) ? roomEl.value : "";
    const room = (typeof normalizeRoomValue === "function") ? normalizeRoomValue(roomRaw) : clean(roomRaw);
    let error = "";
    for (let i = 0; i < FIELDS.length; i++) {
      if (FIELDS[i].req && !parts[FIELDS[i].k]) { error = t("errAddrMissing", { field: t(FIELDS[i].label) }); break; }
    }
    if (!error && !/^\d{5}$/.test(parts.poskod)) error = t("errPoskod");
    const line = formatAddressParts(Object.assign({}, parts, { nota: "" }));
    const address = (typeof addressWithRoom === "function") ? addressWithRoom(line, room) : line;
    const form = $(px + "AddrForm");
    return { parts: parts, room: room, address: address, error: error, loc: (form && form.dataset.loc) || "" };
  }

  function fill(px, parts, room) {
    parts = parts || {};
    FIELDS.concat([{ k: "nota", id: "Nota" }]).forEach((f) => {
      const el = $(px + "Addr" + f.id);
      if (!el || parts[f.k] == null) return;
      el.value = String(parts[f.k]);
    });
    if (room != null) {
      const roomEl = $(px + "AddrRoom");
      if (roomEl) roomEl.value = room;
    }
  }

  function setRoomVisible(px, on, focus) {
    const wrap = $(px + "AddrRoomWrap");
    if (!wrap) return;
    wrap.hidden = !on;
    if (!on) { const r = $(px + "AddrRoom"); if (r) r.value = ""; }
    else if (focus) { const r = $(px + "AddrRoom"); if (r) try { r.focus(); } catch (e) {} }
  }
  function markQuick(px, id) {
    const form = $(px + "AddrForm");
    if (!form) return;
    form.dataset.loc = id || "";
    form.querySelectorAll("[data-addr-quick]").forEach((b) => b.classList.toggle("on", !!id && b.getAttribute("data-addr-quick") === id));
  }
  function partsMatch(a, b) {
    return ["no", "jalan", "taman", "poskod"].every((k) => clean(a[k]).toLowerCase() === clean(b[k]).toLowerCase());
  }

  /* Re-select a quick location when the saved/typed parts are the same place. */
  function syncQuick(px) {
    const cur = read(px).parts;
    const loc = quickLocations().find((l) => partsMatch(cur, l.parts));
    markQuick(px, loc ? loc.id : "");
    setRoomVisible(px, !!(loc && loc.askRoom), false);
  }

  function bind(px, onChange) {
    const form = $(px + "AddrForm");
    if (!form || form.dataset.bound === "1") return;
    form.dataset.bound = "1";
    const changed = () => { if (typeof onChange === "function") onChange(); };
    form.addEventListener("click", (e) => {
      const b = e.target.closest("[data-addr-quick]");
      if (!b) return;
      const loc = quickLocations().find((l) => l.id === b.getAttribute("data-addr-quick"));
      if (!loc) return;
      fill(px, Object.assign({ nota: read(px).parts.nota }, loc.parts));
      markQuick(px, loc.id);
      setRoomVisible(px, loc.askRoom, true);
      changed();
    });
    form.addEventListener("input", (e) => {
      const k = e.target.getAttribute("data-addr-k");
      if (k === "poskod") {
        const d = e.target.value.replace(/\D/g, "").slice(0, 5);
        if (d !== e.target.value) e.target.value = d;
      }
      if (k && k !== "nota" && form.dataset.loc) {
        const loc = quickLocations().find((l) => l.id === form.dataset.loc);
        if (!loc || !partsMatch(read(px).parts, loc.parts)) { markQuick(px, ""); setRoomVisible(px, false); }
      }
      changed();
    });
    form.addEventListener("change", changed);
    syncQuick(px);
  }

  window.AddrForm = { html: html, read: read, fill: fill, bind: bind, syncQuick: syncQuick, states: STATES, quickLocations: quickLocations };
})();
