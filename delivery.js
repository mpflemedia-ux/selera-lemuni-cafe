/* Distance-based delivery pin: Nominatim + Leaflet OSM + OSRM, with haversine×1.3 fallback. */
(function (global) {
  const NOMINATIM = "https://nominatim.openstreetmap.org";
  const OSRM = "https://router.project-osrm.org/route/v1/driving/";
  const TILES = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
  const ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
  const VIEWBOX = "100.35,5.75,100.62,5.52"; /* Kedah / Sungai Petani bias: west,north,east,south */
  const NOM_GAP_MS = 1100;

  let map = null;
  let marker = null;
  let cafeMarker = null;
  let onChange = null;
  let suggestTimer = null;
  let lastNomAt = 0;
  let nomQueue = Promise.resolve();
  let suggestOpen = false;
  let quote = null;
  let fillingAddress = false;
  let seq = 0;

  function $(id) { return document.getElementById(id); }

  function cafe() {
    const st = deliveryFeeSettings();
    return { lat: st.cafeLat, lng: st.cafeLng, address: st.cafeAddress };
  }

  function throttleNominatim(fn) {
    nomQueue = nomQueue.then(async () => {
      const wait = lastNomAt + NOM_GAP_MS - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      lastNomAt = Date.now();
      return fn();
    }).catch((err) => { lastNomAt = Date.now(); throw err; });
    return nomQueue;
  }

  function nomHeaders() {
    return {
      Accept: "application/json",
      "Accept-Language": (typeof getLang === "function" && getLang() === "en") ? "en,ms" : "ms,en"
    };
  }

  async function searchAddress(q) {
    const query = String(q || "").trim();
    if (query.length < 3) return [];
    return throttleNominatim(async () => {
      const url = new URL(NOMINATIM + "/search");
      url.searchParams.set("format", "jsonv2");
      url.searchParams.set("limit", "5");
      url.searchParams.set("countrycodes", "my");
      url.searchParams.set("addressdetails", "1");
      url.searchParams.set("viewbox", VIEWBOX);
      url.searchParams.set("bounded", "0");
      url.searchParams.set("q", query);
      const res = await fetch(url.toString(), { headers: nomHeaders(), referrerPolicy: "origin" });
      if (!res.ok) throw new Error("Geocode failed");
      const data = await res.json();
      return (data || []).map((r) => ({
        lat: Number(r.lat),
        lng: Number(r.lon),
        label: r.display_name
      })).filter((r) => isFinite(r.lat) && isFinite(r.lng));
    });
  }

  async function reverseAddress(lat, lng) {
    return throttleNominatim(async () => {
      const url = new URL(NOMINATIM + "/reverse");
      url.searchParams.set("format", "jsonv2");
      url.searchParams.set("lat", String(lat));
      url.searchParams.set("lon", String(lng));
      url.searchParams.set("zoom", "18");
      url.searchParams.set("addressdetails", "1");
      const res = await fetch(url.toString(), { headers: nomHeaders(), referrerPolicy: "origin" });
      if (!res.ok) return "";
      const data = await res.json();
      return (data && data.display_name) || "";
    });
  }

  async function osrmKm(from, to) {
    const url = OSRM + from.lng + "," + from.lat + ";" + to.lng + "," + to.lat + "?overview=false&alternatives=true";
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(url, { signal: ctrl.signal, referrerPolicy: "origin" });
      if (!res.ok) throw new Error("OSRM " + res.status);
      const data = await res.json();
      const routes = (data && data.routes) || [];
      let best = null;
      routes.forEach((r) => {
        const meters = r && r.distance;
        if (meters == null || !isFinite(Number(meters))) return;
        const km = Number(meters) / 1000;
        if (best == null || km < best) best = km;
      });
      if (best == null) throw new Error("OSRM empty");
      return best;
    } finally {
      clearTimeout(t);
    }
  }

  async function quoteFor(lat, lng) {
    const origin = cafe();
    let osrm = null;
    try {
      osrm = await osrmKm(origin, { lat: lat, lng: lng });
    } catch (e) {
      osrm = null;
    }
    const routed = (typeof routeDistanceKm === "function")
      ? routeDistanceKm(origin, { lat: lat, lng: lng }, osrm)
      : (function () {
          const cap = haversineKm(origin.lat, origin.lng, lat, lng) * 1.3;
          if (osrm != null && osrm <= cap + 0.0005) return { distanceKm: Math.round(osrm * 1000) / 1000, source: "osrm" };
          return { distanceKm: Math.round(cap * 1000) / 1000, source: "haversine" };
        })();
    const km = routed.distanceKm;
    const source = routed.source;
    const fee = feeFromDistanceKm(km);
    const st = deliveryFeeSettings();
    const warn = st.maxKm > 0 && km > st.maxKm;
    return { lat: lat, lng: lng, distanceKm: km, source: source, fee: fee, overMax: warn, maxKm: st.maxKm };
  }

  function setStatus(text, isErr) {
    const el = $("mapStatus");
    if (!el) return;
    el.textContent = text || "";
    el.classList.toggle("is-err", !!isErr);
  }

  function closeSuggest() {
    const box = $("addrSuggest");
    if (box) {
      box.innerHTML = "";
      box.classList.add("hidden");
    }
    suggestOpen = false;
  }

  function showSuggest(rows) {
    const box = $("addrSuggest");
    if (!box) return;
    if (!rows || !rows.length) { closeSuggest(); return; }
    box.innerHTML = rows.map((r, i) =>
      '<button type="button" class="addr-suggest-item" data-i="' + i + '">' + escapeHtml(r.label) + "</button>"
    ).join("");
    box.classList.remove("hidden");
    suggestOpen = true;
    box.querySelectorAll("[data-i]").forEach((b) => {
      b.addEventListener("click", () => {
        const row = rows[+b.getAttribute("data-i")];
        if (!row) return;
        fillingAddress = true;
        const ta = $("address");
        if (ta) ta.value = row.label;
        fillingAddress = false;
        closeSuggest();
        setPin(row.lat, row.lng, { address: row.label, skipReverse: true });
      });
    });
  }

  function ensureMap() {
    if (map || typeof L === "undefined") return map;
    const el = $("deliveryMap");
    if (!el) return null;
    const origin = cafe();
    map = L.map(el, { zoomControl: true, attributionControl: true });
    L.tileLayer(TILES, { maxZoom: 19, attribution: ATTR }).addTo(map);
    map.setView([origin.lat, origin.lng], 14);
    cafeMarker = L.circleMarker([origin.lat, origin.lng], {
      radius: 7, color: "#442930", weight: 2, fillColor: "#F8DEE7", fillOpacity: 1
    }).addTo(map).bindTooltip((typeof t === "function" ? t("cafeShort") : "Kafe"), { permanent: false });
    map.on("click", (e) => {
      setPin(e.latlng.lat, e.latlng.lng, { reverse: true });
    });
    return map;
  }

  function placeMarker(lat, lng, zoom) {
    if (!map) return;
    if (!marker) {
      marker = L.marker([lat, lng], { draggable: true }).addTo(map);
      marker.on("dragend", () => {
        const p = marker.getLatLng();
        setPin(p.lat, p.lng, { reverse: true });
      });
    } else {
      marker.setLatLng([lat, lng]);
    }
    if (zoom) map.setView([lat, lng], zoom);
    else map.panTo([lat, lng]);
  }

  async function setPin(lat, lng, opts) {
    opts = opts || {};
    if (!isFinite(lat) || !isFinite(lng)) return;
    const my = ++seq;
    ensureMap();
    placeMarker(lat, lng, opts.zoom);
    setStatus(t("calcFee"));
    let q;
    try {
      q = await quoteFor(lat, lng);
    } catch (e) {
      setStatus(t("calcFail"), true);
      return;
    }
    if (my !== seq) return;
    if (opts.address) q.address = opts.address;
    if (opts.reverse && !opts.skipReverse) {
      try {
        const label = await reverseAddress(lat, lng);
        if (my !== seq) return;
        if (label) {
          q.address = label;
          const ta = $("address");
          if (ta && (!ta.value.trim() || opts.forceAddress !== false)) {
            fillingAddress = true;
            ta.value = label;
            fillingAddress = false;
          }
        }
      } catch (e) { /* keep pin even if reverse fails */ }
    }
    quote = q;
    const kmTxt = formatDistanceKm(q.distanceKm);
    const src = deliveryDistanceSourceLabel(q.source);
    let msg = t("feeQuote", { km: kmTxt, fee: money(q.fee) });
    if (src) msg += " · " + src;
    if (q.overMax) {
      msg += " — " + t("farWarn", { max: q.maxKm });
    }
    setStatus(msg, !!q.overMax);
    renderQuickLocs();
    if (typeof onChange === "function") onChange();
  }

  function scheduleGeocode() {
    clearTimeout(suggestTimer);
    suggestTimer = setTimeout(async () => {
      const ta = $("address");
      const q = ta ? ta.value.trim() : "";
      if (q.length < 5) { closeSuggest(); return; }
      try {
        const rows = await searchAddress(q);
        showSuggest(rows);
      } catch (e) {
        closeSuggest();
      }
    }, 700);
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setStatus(t("locUnavailable"), true);
      return;
    }
    setStatus(t("gettingLoc"));
    navigator.geolocation.getCurrentPosition(
      (pos) => setPin(pos.coords.latitude, pos.coords.longitude, { reverse: true }),
      () => setStatus(t("locFail"), true),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }


  function locDisplayName(loc) {
    const en = typeof getLang === "function" && getLang() === "en";
    return (en && loc.nameEn) ? loc.nameEn : (loc.name || "");
  }

  function compactForMatch(s) {
    return (typeof compactAddr === "function")
      ? compactAddr(s)
      : String(s || "").toLowerCase().replace(/[\s,.;:]+/g, " ").trim();
  }

  function addressMatchesQuickLoc(addr, loc) {
    if (!loc) return false;
    const base = (typeof parseRoomFromAddress === "function")
      ? parseRoomFromAddress(addr).address
      : String(addr || "").trim();
    const a = compactForMatch(base);
    const b = compactForMatch(loc.address);
    if (!a || !b) return false;
    if (a === b) return true;
    if (a.indexOf(b) === 0 || b.indexOf(a) === 0) return true;
    return a.indexOf(b) !== -1;
  }

  function pinMatchesLoc(loc) {
    return !!(loc && quote && Math.abs(quote.lat - loc.lat) < 1e-5 && Math.abs(quote.lng - loc.lng) < 1e-5);
  }

  function activeRoomLocation() {
    const list = (typeof quickLocations === "function") ? quickLocations() : [];
    const ta = $("address");
    const addr = ta ? ta.value : "";
    return list.find((loc) => loc.askRoom && pinMatchesLoc(loc) && addressMatchesQuickLoc(addr, loc)) || null;
  }

  function roomStorageKey(id) {
    return "slc-quick-room:" + String(id || "");
  }

  function readSavedRoom(id) {
    if (!id) return "";
    try { return String(sessionStorage.getItem(roomStorageKey(id)) || ""); } catch (e) { return ""; }
  }

  function writeSavedRoom(id, value) {
    if (!id) return;
    try {
      const v = String(value || "").trim();
      if (v) sessionStorage.setItem(roomStorageKey(id), v);
      else sessionStorage.removeItem(roomStorageKey(id));
    } catch (e) {}
  }

  function clearSavedRooms() {
    try {
      const drop = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i);
        if (k && k.indexOf("slc-quick-room:") === 0) drop.push(k);
      }
      drop.forEach((k) => sessionStorage.removeItem(k));
    } catch (e) {}
    const inp = $("addrRoom");
    if (inp) inp.value = "";
    syncRoomUi({ keepValue: false, skipRestore: true });
  }

  function syncRoomUi(opts) {
    opts = opts || {};
    const wrap = $("addrRoomWrap");
    const inp = $("addrRoom");
    const lab = $("lblAddrRoom");
    const loc = activeRoomLocation();
    if (lab) lab.textContent = (loc && loc.roomLabel) ? loc.roomLabel : ((typeof t === "function") ? t("roomLabel") : "No. bilik");
    if (inp) inp.placeholder = (typeof t === "function") ? t("roomPlaceholder") : "cth: 12";
    if (!wrap) return loc;
    if (!loc) {
      if (inp && inp.value && !opts.keepValue) {
        /* leaving a room-asking location: clear the field */
        inp.value = "";
      }
      wrap.hidden = true;
      return null;
    }
    if (inp && !inp.value && !opts.skipRestore) {
      const saved = readSavedRoom(loc.id);
      if (saved) inp.value = saved;
    }
    wrap.hidden = false;
    if (opts.focus && inp) {
      setTimeout(() => { try { inp.focus(); inp.select && inp.select(); } catch (e) {} }, 60);
    }
    return loc;
  }

  function renderQuickLocs() {
    const wrap = $("quickLocWrap");
    const row = $("quickLocRow");
    const lab = $("quickLocLabel");
    const hint = $("addrWardHint");
    const list = (typeof quickLocations === "function") ? quickLocations() : [];
    if (lab) lab.textContent = (typeof t === "function") ? t("quickLocLabel") : "Lokasi pantas";
    if (hint) { hint.textContent = ""; hint.hidden = true; }
    if (!wrap || !row) { syncRoomUi(); return; }
    if (!list.length) { wrap.hidden = true; row.innerHTML = ""; syncRoomUi(); return; }
    wrap.hidden = false;
    row.innerHTML = list.map((loc) => {
      const on = pinMatchesLoc(loc);
      const name = locDisplayName(loc);
      const aria = (typeof t === "function") ? t("quickLocDeliverTo", { name: name }) : name;
      const ico = (typeof icon === "function") ? icon("hospital", 18) : "";
      return '<button type="button" class="quick-loc' + (on ? " on" : "") + '" data-quick-loc="' + escapeHtml(loc.id) +
        '" aria-pressed="' + (on ? "true" : "false") + '" aria-label="' + escapeHtml(aria) + '">' +
        ico + "<span>" + escapeHtml(name) + "</span></button>";
    }).join("");
    syncRoomUi();
  }

  async function applyQuickLocation(id) {
    const list = (typeof quickLocations === "function") ? quickLocations() : [];
    const loc = list.find((x) => x.id === id);
    if (!loc) return;
    const ta = $("address");
    fillingAddress = true;
    if (ta) ta.value = loc.address;
    fillingAddress = false;
    closeSuggest();
    await setPin(loc.lat, loc.lng, { address: loc.address, skipReverse: true, zoom: 17 });
    syncRoomUi({ focus: !!loc.askRoom, skipRestore: false });
  }

  function bind() {
    const ta = $("address");
    if (ta && !ta.dataset.pinBound) {
      ta.dataset.pinBound = "1";
      ta.addEventListener("input", () => {
        if (fillingAddress) return;
        scheduleGeocode();
        syncRoomUi();
        if (typeof onChange === "function") onChange();
      });
      ta.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeSuggest();
      });
    }
    const btn = $("useMyLoc");
    if (btn && !btn.dataset.pinBound) {
      btn.dataset.pinBound = "1";
      btn.addEventListener("click", (e) => { e.preventDefault(); useMyLocation(); });
    }
    document.addEventListener("click", (e) => {
      if (!suggestOpen) return;
      if (e.target.closest("#addrSuggest") || e.target.closest("#address")) return;
      closeSuggest();
    });
    const qrow = $("quickLocRow");
    if (qrow && !qrow.dataset.pinBound) {
      qrow.dataset.pinBound = "1";
      qrow.addEventListener("click", (e) => {
        const b = e.target.closest("[data-quick-loc]");
        if (!b) return;
        applyQuickLocation(b.getAttribute("data-quick-loc"));
      });
    }
    const roomInp = $("addrRoom");
    if (roomInp && !roomInp.dataset.pinBound) {
      roomInp.dataset.pinBound = "1";
      roomInp.addEventListener("input", () => {
        const loc = activeRoomLocation();
        if (loc) writeSavedRoom(loc.id, roomInp.value);
        if (typeof onChange === "function") onChange();
      });
    }
    renderQuickLocs();
  }

  function init(cb) {
    onChange = cb || onChange;
    bind();
    const origin = cafe();
    if (typeof L === "undefined") {
      setStatus(t("mapLoadFail"), true);
      return;
    }
    ensureMap();
    setTimeout(() => { if (map) map.invalidateSize(); }, 80);
    setTimeout(() => { if (map) map.invalidateSize(); }, 320);
    if (quote && quote.lat != null) {
      placeMarker(quote.lat, quote.lng);
      map.setView([quote.lat, quote.lng], 16);
    } else if (map) {
      map.setView([origin.lat, origin.lng], 14);
    }
  }

  function resetQuote() {
    quote = null;
    if (marker && map) {
      map.removeLayer(marker);
      marker = null;
    }
    setStatus("");
    closeSuggest();
    renderQuickLocs();
  }

  global.DeliveryPin = {
    init: init,
    setOnChange: function (fn) { onChange = fn; },
    get: function () { return quote ? Object.assign({}, quote) : null; },
    hasPin: function () { return !!(quote && quote.lat != null && quote.lng != null && quote.distanceKm != null); },
    isSuggestOpen: function () { return suggestOpen; },
    closeSuggest: closeSuggest,
    setPin: setPin,
    searchAddress: searchAddress,
    quoteFor: quoteFor,
    useMyLocation: useMyLocation,
    applyQuickLocation: applyQuickLocation,
    renderQuickLocs: renderQuickLocs,
    syncRoomUi: syncRoomUi,
    clearSavedRooms: clearSavedRooms,
    activeRoomLocation: activeRoomLocation,
    reset: resetQuote,
    invalidate: function () { if (map) setTimeout(() => map.invalidateSize(), 50); }
  };
})(typeof window !== "undefined" ? window : globalThis);
