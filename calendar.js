/* Phone-friendly month-grid date picker. Uses isDateOrderable() for closed days. */
(function (global) {
  const MONTHS_BM = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];
  const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const DOW_BM = ["Isn", "Sel", "Rab", "Kha", "Jum", "Sab", "Ahd"];
  const DOW_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  function lang() {
    return (typeof getLang === "function" && getLang() === "en") ? "en" : "bm";
  }
  function monthTitle(y, m) {
    const names = lang() === "en" ? MONTHS_EN : MONTHS_BM;
    return names[m] + " " + y;
  }

  const state = {
    open: false,
    mode: "single",
    selected: [],
    viewY: 0,
    viewM: 0,
    onChange: null
  };

  function ensureDom() {
    let el = document.getElementById("dateCal");
    if (el) return el;
    el = document.createElement("div");
    el.id = "dateCal";
    el.className = "date-cal";
    el.hidden = true;
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-labelledby", "dateCalMonth");
    el.innerHTML =
      '<div class="date-cal-head">' +
        '<button type="button" class="date-cal-nav" data-cal-prev aria-label="' + (typeof t === 'function' ? t('calPrev') : 'Previous') + '">‹</button>' +
        '<div class="date-cal-month" id="dateCalMonth"></div>' +
        '<button type="button" class="date-cal-nav" data-cal-next aria-label="' + (typeof t === 'function' ? t('calNext') : 'Next') + '">›</button>' +
      "</div>" +
      '<div class="date-cal-dow" id="dateCalDow"></div>' +
      '<div class="date-cal-grid" id="dateCalGrid"></div>' +
      '<p class="date-cal-foot" id="dateCalFoot" hidden></p>' +
      '<button type="button" class="btn-primary date-cal-done" id="dateCalDone">OK</button>';
    document.body.appendChild(el);
    el.addEventListener("click", onCalClick);
    return el;
  }

  function firstOfMonth(y, m) { return new Date(y, m, 1); }

  /* "today" in Asia/Kuala_Lumpur, independent of the phone's own timezone/clock zone. */
  function klToday() {
    return (typeof klTodayDate === "function") ? klTodayDate() : new Date();
  }
  function canPrev() {
    const now = klToday();
    return state.viewY > now.getFullYear() || (state.viewY === now.getFullYear() && state.viewM > now.getMonth());
  }
  function canNext() {
    const now = klToday();
    const max = typeof maxAdvanceDays === "function" ? maxAdvanceDays() : 28;
    const last = new Date(now.getFullYear(), now.getMonth(), now.getDate() + max);
    const viewLast = new Date(state.viewY, state.viewM + 1, 0);
    return viewLast < last || (state.viewY < last.getFullYear() || (state.viewY === last.getFullYear() && state.viewM < last.getMonth()));
  }

  function render() {
    const el = ensureDom();
    const en = lang() === "en";
    document.getElementById("dateCalMonth").textContent = monthTitle(state.viewY, state.viewM);
    document.getElementById("dateCalDow").innerHTML = (en ? DOW_EN : DOW_BM).map((d) => "<span>" + d + "</span>").join("");
    const prev = el.querySelector("[data-cal-prev]");
    const next = el.querySelector("[data-cal-next]");
    prev.disabled = !canPrev();
    next.disabled = !canNext();
    if (typeof t === "function") {
      prev.setAttribute("aria-label", t("calPrev"));
      next.setAttribute("aria-label", t("calNext"));
    }

    const first = firstOfMonth(state.viewY, state.viewM);
    const startDow = (first.getDay() + 6) % 7; /* Mon=0 */
    const daysInMonth = new Date(state.viewY, state.viewM + 1, 0).getDate();
    const today = typeof todayISO === "function" ? todayISO() : "";
    let html = "";
    for (let i = 0; i < startDow; i++) html += '<span class="date-cal-cell is-empty"></span>';
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = (typeof toISODate === "function")
        ? toISODate(new Date(state.viewY, state.viewM, d))
        : (state.viewY + "-" + String(state.viewM + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0"));
      const ok = typeof isDateOrderable === "function" ? isDateOrderable(iso) : true;
      const on = state.selected.indexOf(iso) >= 0;
      const isToday = iso === today;
      const cls = ["date-cal-cell"];
      if (on) cls.push("on");
      if (isToday) cls.push("is-today");
      if (!ok) cls.push("is-disabled");
      const weekend = typeof isClosedDay === "function" && isClosedDay(iso);
      if (weekend) cls.push("is-weekend");
      html += '<button type="button" class="' + cls.join(" ") + '" data-iso="' + iso + '"' +
        (ok ? "" : " disabled") + ' aria-pressed="' + (on ? "true" : "false") + '"' +
        (isToday ? ' aria-current="date"' : "") + ">" + d + "</button>";
    }
    document.getElementById("dateCalGrid").innerHTML = html;

    const foot = document.getElementById("dateCalFoot");
    const done = document.getElementById("dateCalDone");
    if (state.mode === "multi") {
      const n = state.selected.length;
      foot.hidden = false;
      foot.textContent = n ? t("calDaysSelected", { n: n }) : t("calTapDates");
      done.hidden = false;
      done.textContent = t("done");
    } else {
      /* B8: tell the customer why tomorrow is greyed out after the cut-off. */
      const cutClosed = typeof tomorrowClosedByCutoff === "function" && tomorrowClosedByCutoff();
      foot.hidden = !cutClosed;
      foot.textContent = cutClosed ? t("cutoffClosedHint", { time: cutoffTimeLabel() }) : "";
      done.hidden = false;
      done.textContent = t("close");
    }
  }

  function showOverlay() {
    const ov = document.getElementById("overlay");
    if (!ov) return;
    ov.hidden = false;
    window.requestAnimationFrame(() => ov.classList.add("open"));
  }

  function onCalClick(e) {
    const prev = e.target.closest("[data-cal-prev]");
    if (prev) {
      if (!canPrev()) return;
      if (state.viewM === 0) { state.viewY--; state.viewM = 11; } else state.viewM--;
      render();
      return;
    }
    const next = e.target.closest("[data-cal-next]");
    if (next) {
      if (!canNext()) return;
      if (state.viewM === 11) { state.viewY++; state.viewM = 0; } else state.viewM++;
      render();
      return;
    }
    if (e.target.id === "dateCalDone" || e.target.closest("#dateCalDone")) {
      DateCal.close();
      return;
    }
    const cell = e.target.closest("[data-iso]");
    if (!cell || cell.disabled || cell.classList.contains("is-disabled")) return;
    const iso = cell.getAttribute("data-iso");
    if (state.mode === "multi") {
      const i = state.selected.indexOf(iso);
      if (i >= 0) state.selected.splice(i, 1);
      else state.selected.push(iso);
      state.selected.sort();
      render();
      if (typeof state.onChange === "function") state.onChange(state.selected.slice());
    } else {
      state.selected = [iso];
      render();
      if (typeof state.onChange === "function") state.onChange(iso);
      DateCal.close();
    }
  }

  const DateCal = {
    render: render,
    isOpen: function () { return state.open; },
    selected: function () { return state.selected.slice(); },
    open: function (opts) {
      opts = opts || {};
      ensureDom();
      state.mode = opts.mode === "multi" ? "multi" : "single";
      const sel = opts.selected;
      state.selected = Array.isArray(sel) ? sel.filter(Boolean).slice() : (sel ? [sel] : []);
      state.onChange = opts.onChange || null;
      const focus = state.selected[0] || (typeof firstOrderableDate === "function" ? firstOrderableDate() : "") || (typeof todayISO === "function" ? todayISO() : "");
      if (focus && typeof parseISODate === "function") {
        const d = parseISODate(focus);
        state.viewY = d.getFullYear();
        state.viewM = d.getMonth();
      } else {
        const n = klToday();
        state.viewY = n.getFullYear();
        state.viewM = n.getMonth();
      }
      const el = document.getElementById("dateCal");
      el.hidden = false;
      el.classList.add("open");
      state.open = true;
      const btn = document.getElementById("orderDateBtn");
      if (btn) btn.setAttribute("aria-expanded", "true");
      showOverlay();
      render();
    },
    close: function () {
      const el = document.getElementById("dateCal");
      if (el) {
        el.classList.remove("open");
        el.hidden = true;
      }
      state.open = false;
      const btn = document.getElementById("orderDateBtn");
      if (btn) btn.setAttribute("aria-expanded", "false");
      const ov = document.getElementById("overlay");
      if (ov && !document.querySelector(".sheet.open") && !document.querySelector(".drawer.open")) {
        ov.classList.remove("open");
        setTimeout(() => { if (!DateCal.isOpen() && !document.querySelector(".sheet.open")) ov.hidden = true; }, 200);
      }
    },
    refresh: function () { if (state.open) render(); }
  };

  global.DateCal = DateCal;
})(typeof window !== "undefined" ? window : this);
