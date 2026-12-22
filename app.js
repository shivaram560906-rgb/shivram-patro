(function(){
"use strict";
const P = window.Patro;
const FAM = window.PatroRelations;
const dig = s => String(s).replace(/\d/g, d => "०१२३४५६७८९"[d]);
const p2 = n => String(n).padStart(2, "0");
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const fmtGP = gp => gp.g === 60 && gp.p === 0 ? "६०।००" : dig(p2(gp.g) + "।" + p2(gp.p));
const hmDay = (j, y, m, d) => {
  const t = P.nptParts(j);
  let hh = t.hh;
  if (t.d !== d || t.m !== m) hh += 24;
  return dig(p2(hh) + "।" + p2(t.mm));
};
const hmDayColon = (j, y, m, d) => {
  const t = P.nptParts(j);
  let hh = t.hh;
  if (t.d !== d || t.m !== m) hh += 24;
  return dig(p2(hh) + ":" + p2(t.mm));
};
const fmtDMS = deg => {
  const f = P.fmtDMS(deg);
  return dig(`${f.s}।${p2(f.d)}।${p2(f.m)}।${p2(f.sec)}`);
};

// DOM References
const tabBtns = document.querySelectorAll(".tab-btn");
const tabPanels = {
  patro: document.getElementById("panel-patro"),
  yajman: document.getElementById("panel-yajman"),
  gotrawali: document.getElementById("panel-gotrawali"),
  karmakand: document.getElementById("panel-karmakand")
};
const todayPill = document.getElementById("todayPill");
const hubSubPatro = document.getElementById("hubSubPatro");
const hubSubYajman = document.getElementById("hubSubYajman");
const hubSubGotra = document.getElementById("hubSubGotra");
const yajmanAlertBadge = document.getElementById("yajmanAlertBadge");

const viewEl = document.getElementById("view");
const yEl = document.getElementById("year");
const mEl = document.getElementById("month");
const periodLabel = document.getElementById("periodLabel");
const out = document.getElementById("out");
const prevBtn = document.getElementById("prev");
const nextBtn = document.getElementById("next");
const todayBtn = document.getElementById("todayBtn");
const printBtn = document.getElementById("print");

const yajmanRoot = document.getElementById("yajmanRoot");
const gotrawaliRoot = document.getElementById("gotrawaliRoot");
const karmakandRoot = document.getElementById("karmakandRoot");

const modalEl = document.getElementById("yajmanModal");
const modalTitle = document.getElementById("modalTitle");
const yajmanForm = document.getElementById("yajmanForm");
const editIndexEl = document.getElementById("editIndex");
const fName = document.getElementById("fName");
const fGotra1 = document.getElementById("fGotra1");
const fMobile = document.getElementById("fMobile");
const fAddress = document.getElementById("fAddress");
const fAnya = document.getElementById("fAnya");
const fNotifEnabled = document.getElementById("fNotifEnabled");
const familyGroupsContainer = document.getElementById("familyGroupsContainer");
const gotraOptionsDatalist = document.getElementById("gotraOptions");
const tithiRowsContainer = document.getElementById("tithiRowsContainer");
const addTithiRowBtn = document.getElementById("addTithiRowBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelModalBtn = document.getElementById("cancelModalBtn");
const deleteModalBtn = document.getElementById("deleteModalBtn");
const detailModalEl = document.getElementById("yajmanDetailModal");
const detailModalTitle = document.getElementById("detailModalTitle");
const detailModalBody = document.getElementById("detailModalBody");
const closeDetailBtn = document.getElementById("closeDetailBtn");
const detailCloseBtn = document.getElementById("detailCloseBtn");
const detailEditBtn = document.getElementById("detailEditBtn");
const detailShareTithiBtn = document.getElementById("detailShareTithiBtn");
const detailShareFullBtn = document.getElementById("detailShareFullBtn");
const detailExportImgBtn = document.getElementById("detailExportImgBtn");
const detailExportPdfBtn = document.getElementById("detailExportPdfBtn");
const pinModalEl = document.getElementById("pinModal");
const pinFormEl = document.getElementById("pinForm");
const pinInputEl = document.getElementById("pinInput");
const pinErrorEl = document.getElementById("pinError");
const closePinBtn = document.getElementById("closePinBtn");
const cancelPinBtn = document.getElementById("cancelPinBtn");
const lockEditBtn = document.getElementById("lockEditBtn");

const EDIT_PIN_CODE = "560906";
let editPinUnlocked = false;
let pendingPinResolve = null;

function normalizePinDigits(raw) {
  const nep = "०१२३४५६७८९";
  return String(raw == null ? "" : raw)
    .replace(/[०-९]/g, ch => String(nep.indexOf(ch)))
    .trim();
}

function updatePinLockBadge() {
  if (lockEditBtn) lockEditBtn.hidden = !editPinUnlocked;
}

function closePinModal(ok) {
  if (pinModalEl) pinModalEl.hidden = true;
  if (pinInputEl) pinInputEl.value = "";
  if (pinErrorEl) pinErrorEl.hidden = true;
  const resolve = pendingPinResolve;
  pendingPinResolve = null;
  if (typeof resolve === "function") resolve(!!ok);
}

function requireEditPin(onAllowed, onDenied) {
  if (editPinUnlocked) {
    if (typeof onAllowed === "function") onAllowed();
    return Promise.resolve(true);
  }
  if (!pinModalEl || !pinFormEl || !pinInputEl) {
    const entered = normalizePinDigits(typeof prompt === "function" ? prompt("नयाँ इन्ट्रि वा सम्पादन गर्न पिन हाल्नुहोस्:") : "");
    if (entered === EDIT_PIN_CODE) {
      editPinUnlocked = true;
      updatePinLockBadge();
      if (typeof onAllowed === "function") onAllowed();
      return Promise.resolve(true);
    }
    if (typeof onDenied === "function") onDenied();
    return Promise.resolve(false);
  }
  if (pendingPinResolve) closePinModal(false);
  return new Promise(resolve => {
    pendingPinResolve = ok => {
      if (ok) {
        if (typeof onAllowed === "function") onAllowed();
      } else if (typeof onDenied === "function") {
        onDenied();
      }
      resolve(ok);
    };
    pinInputEl.value = "";
    if (pinErrorEl) pinErrorEl.hidden = true;
    pinModalEl.hidden = false;
    setTimeout(() => { try { pinInputEl.focus(); } catch (_) {} }, 30);
  });
}

if (pinFormEl) {
  pinFormEl.addEventListener("submit", e => {
    e.preventDefault();
    const entered = normalizePinDigits(pinInputEl ? pinInputEl.value : "");
    if (entered === EDIT_PIN_CODE) {
      editPinUnlocked = true;
      updatePinLockBadge();
      closePinModal(true);
      return;
    }
    if (pinErrorEl) pinErrorEl.hidden = false;
    if (pinInputEl) {
      pinInputEl.focus();
      pinInputEl.select();
    }
  });
}
if (closePinBtn) closePinBtn.addEventListener("click", () => closePinModal(false));
if (cancelPinBtn) cancelPinBtn.addEventListener("click", () => closePinModal(false));
if (pinModalEl) pinModalEl.addEventListener("click", e => { if (e.target === pinModalEl) closePinModal(false); });
if (lockEditBtn) {
  lockEditBtn.addEventListener("click", () => {
    editPinUnlocked = false;
    updatePinLockBadge();
  });
}
const jsonImportInput = document.getElementById("jsonImportInput");
const gotraImportInput = document.getElementById("gotraImportInput");
const notifBanner = document.getElementById("notifBanner");
const allowNotifBtn = document.getElementById("allowNotifBtn");
const dismissNotifBtn = document.getElementById("dismissNotifBtn");

// मोबाइलमा एड्रेसबार/किबोर्डले देखिने क्षेत्र साँघुरो हुँदा पनि मोडलको हेडर/फुटर नकटियोस्
function syncAppViewport() {
  const vv = window.visualViewport;
  const h = vv && vv.height ? vv.height : window.innerHeight;
  const top = vv && typeof vv.offsetTop === "number" ? vv.offsetTop : 0;
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty("--app-vvh", Math.round(h) + "px");
  rootStyle.setProperty("--app-vvtop", Math.round(top) + "px");
}
syncAppViewport();
window.addEventListener("resize", syncAppViewport);
window.addEventListener("orientationchange", () => setTimeout(syncAppViewport, 150));
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", syncAppViewport);
  window.visualViewport.addEventListener("scroll", syncAppViewport);
}

// ================== १. पात्रो खण्ड र वर्ष दायरा सेटिङ ==================
const SETTINGS_KEY = "patro_settings_v1";
let appSettings = (() => {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return {
            autoYearRange: parsed.autoYearRange !== false,
            startYear: Number(parsed.startYear) || 2000,
            endYear: Number(parsed.endYear) || 2100
          };
        }
      }
    }
  } catch (_) {}
  return { autoYearRange: true, startYear: 2000, endYear: 2100 };
})();

function saveAppSettings() {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(appSettings));
    }
  } catch (_) {}
}

function getEffectiveYearRange(curBS) {
  const ref = Number(curBS) || (new Date().getFullYear() + 57);
  if (appSettings.autoYearRange) {
    return { start: 2000, end: Math.max(2100, ref + 20) };
  }
  const s = Math.max(1900, Math.min(3000, Math.round(Number(appSettings.startYear) || 2000)));
  const e = Math.max(s, Math.min(3000, Math.round(Number(appSettings.endYear) || 2100)));
  return { start: s, end: e };
}

function populatePatroYearSelect(preferredYear) {
  const { start, end } = getEffectiveYearRange();
  const prev = Number(preferredYear || yEl.value) || (new Date().getFullYear() + 57);
  yEl.innerHTML = "";
  for (let y = start; y <= end; y++) {
    const o = document.createElement("option");
    o.value = y;
    o.textContent = dig(y);
    yEl.appendChild(o);
  }
  const clamped = Math.max(start, Math.min(end, prev));
  yEl.value = String(clamped);
}
populatePatroYearSelect();

const yearMonthsCache = new Map();
const yearPakshasCache = new Map();
function getYearMonths(Y) {
  if (!yearMonthsCache.has(Y)) yearMonthsCache.set(Y, P.bsYear(Y));
  return yearMonthsCache.get(Y);
}
function getYearPakshas(Y) {
  if (!yearPakshasCache.has(Y)) yearPakshasCache.set(Y, P.bsLunarPakshas(Y));
  return yearPakshasCache.get(Y);
}
function getYearData(Y) {
  return { months: getYearMonths(Y), pakshas: getYearPakshas(Y) };
}

let highlightJD = null;

function findTodayTarget() {
  const today = new Date();
  const todayJD = P.jd(today.getFullYear(), today.getMonth() + 1, today.getDate(), 0);
  for (let guessY = today.getFullYear() + 56; guessY <= today.getFullYear() + 58; guessY++) {
    if (guessY < 1900 || guessY > 3000) continue;
    const months = getYearMonths(guessY);
    for (let k = 0; k < 12; k++) {
      const start = months[k].start;
      const startJD = P.jd(start.y, start.m, start.d, 0);
      const ns = k < 11 ? months[k + 1].start : getYearMonths(guessY + 1)[0].start;
      const nextJD = P.jd(ns.y, ns.m, ns.d, 0);
      if (todayJD >= startJD && todayJD < nextJD) {
        const pakshas = getYearPakshas(guessY);
        let pIdx = 0;
        let todayRow = null;
        for (let i = 0; i < pakshas.length; i++) {
          const found = pakshas[i].rows.find(r => r.j === todayJD);
          if (found) { pIdx = i; todayRow = found; break; }
        }
        return { year: guessY, monthIdx: k, pakshaIdx: pIdx, todayRow };
      }
    }
  }
  return { year: 2083, monthIdx: 0, pakshaIdx: 1, todayRow: null };
}

function populatePeriodSelect(preferredIdx) {
  const Y = +yEl.value;
  const view = viewEl.value;
  const { months, pakshas } = getYearData(Y);
  mEl.innerHTML = "";

  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = view === "himal" ? "सबै पक्ष (पूर्ण वर्ष)" : "सबै महिना";
  mEl.appendChild(allOpt);

  if (view === "himal") {
    periodLabel.textContent = "पक्ष";
    pakshas.forEach((pk, i) => {
      const r0 = pk.rows[0], rN = pk.rows[pk.rows.length - 1];
      const gTxt = r0.bs && rN.bs ? ` (${r0.bs.monthName} ${dig(r0.bs.gate)}–${rN.bs.monthName !== r0.bs.monthName ? rN.bs.monthName + " " : ""}${dig(rN.bs.gate)})` : "";
      const o = document.createElement("option");
      o.value = i;
      o.textContent = pk.pakshaTitle + gTxt;
      mEl.appendChild(o);
    });
    if (preferredIdx !== undefined && preferredIdx !== "all" && +preferredIdx < pakshas.length) {
      mEl.value = String(preferredIdx);
    } else if (mEl.options.length > 1) {
      mEl.value = "0";
    }
  } else {
    periodLabel.textContent = "महिना";
    months.forEach((m, i) => {
      const o = document.createElement("option");
      o.value = i;
      o.textContent = m.name;
      mEl.appendChild(o);
    });
    if (preferredIdx !== undefined && preferredIdx !== "all" && +preferredIdx < 12) {
      mEl.value = String(preferredIdx);
    } else {
      mEl.value = "0";
    }
  }
}

function renderKundaliSVG(pos) {
  const lagnaSign = Math.floor(pos.sun / 30);
  const byHouse = Array.from({ length: 12 }, () => []);
  const GRAHA_LABELS = [
    ["sun", "सु."], ["moon", "चं."], ["mars", "मं."], ["mercury", "बु."],
    ["jupiter", "गु."], ["venus", "शु."], ["saturn", "श."], ["rahu", "रा."], ["ketu", "के."]
  ];
  for (const [key, lbl] of GRAHA_LABELS) {
    const sign = Math.floor(pos[key] / 30);
    const house = (sign - lagnaSign + 12) % 12;
    byHouse[house].push(lbl);
  }
  const houseCoords = [
    [100, 38], [52, 20], [22, 42], [52, 80], [22, 118], [52, 142],
    [100, 122], [148, 142], [178, 118], [148, 80], [178, 42], [148, 20]
  ];
  let texts = "";
  for (let h = 0; h < 12; h++) {
    const [x, y] = houseCoords[h];
    const rashiNum = dig(((lagnaSign + h) % 12) + 1);
    const gTxt = byHouse[h].join(" ");
    texts += `<text x="${x}" y="${y - (gTxt ? 4 : -3)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#7c1919">${rashiNum}</text>`;
    if (gTxt) texts += `<text x="${x}" y="${y + 8}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#000">${gTxt}</text>`;
  }
  return `<svg class="kundali-svg" viewBox="0 0 200 160" xmlns="http://www.w3.org/2000/svg" aria-label="लग्न चक्र">
    <rect x="2" y="2" width="196" height="156" fill="#fff" stroke="#000" stroke-width="1.5"/>
    <line x1="2" y1="2" x2="198" y2="158" stroke="#000" stroke-width="1"/>
    <line x1="198" y1="2" x2="2" y2="158" stroke="#000" stroke-width="1"/>
    <polygon points="100,2 198,80 100,158 2,80" fill="none" stroke="#000" stroke-width="1.2"/>
    ${texts}
  </svg>`;
}

function renderGrahaTable(title, pos) {
  const rows = [
    ["सू.", pos.sun], ["चं.", pos.moon], ["मं.", pos.mars], ["बु.", pos.mercury],
    ["गु.", pos.jupiter], ["शु.", pos.venus], ["श.", pos.saturn], ["रा.", pos.rahu]
  ];
  return `<table class="graha-tbl">
    <thead><tr><th colspan="2">${title}</th></tr></thead>
    <tbody>${rows.map(([n, v]) => `<tr><td>${n}</td><td>${fmtDMS(v)}</td></tr>`).join("")}</tbody>
  </table>`;
}

function stackCell(items, renderFn) {
  if (items.length === 1) return renderFn(items[0]);
  return `<div class="dual-cell">${items.map(x => `<span>${renderFn(x)}</span>`).join("")}</div>`;
}

function renderHimalPaksha(pk, pageNo, today) {
  const pNaks = [];
  for (const k of ["sun", "mars", "saturn", "rahu", "ketu"]) {
    pNaks.push(P.NAK_SHORT[Math.floor(pk.posStart[k] / (40 / 3))]);
    pNaks.push(P.NAK_SHORT[Math.floor(pk.posEnd[k] / (40 / 3))]);
  }
  const papaStr = [...new Set(pNaks)].join(".");
  const firstRow = pk.rows[0], lastRow = pk.rows[pk.rows.length - 1];
  const overflowItems = [];
  const SIGNALS = ["➊","➋","➌","➍","➎","➏","➐","➑","➒","➓","◉","◧","◆","★"];
  const MONTH_FLAG = ["वै.","जे.","अ.","श्रा.","भा.","आ.","का.","मं.","पौ.","मा.","फा.","चै."];

  const rowsHtml = pk.rows.map((r, idx) => {
    const isSank = !!(r.bs && r.bs.isSank);
    const isToday = highlightJD !== null
      ? r.j === highlightJD
      : (r.y === today.getFullYear() && r.m === today.getMonth() + 1 && r.d === today.getDate());
    const cls = [];
    if (isSank) cls.push("sank");
    if (isToday) cls.push("today");
    const trAttr = cls.length ? ` class="${cls.join(" ")}"` : "";

    const srMin = Math.round(r.ss.rise), ssMin = Math.round(r.ss.set);
    const srStr = dig(`${Math.floor(srMin / 60)}।${p2(srMin % 60)}`);
    const ssStr = dig(`${Math.floor(ssMin / 60)}।${p2(ssMin % 60)}`);
    const dinStr = fmtGP(r.dinman);

    const kMain = P.midTithiKarana(r.sr, r.nsr);
    const kGP = kMain.end >= r.nsr ? { g: 60, p: 0 } : P.toGP(kMain.end - r.sr);

    const tiNum = stackCell(r.tithis, t => dig(t.dispNo));
    const tiGP = stackCell(r.tithis, t => fmtGP(t.gp));
    const tiHM = stackCell(r.tithis, t => t.samasta ? "समस्त" : hmDay(t.end, r.y, r.m, r.d));

    const nkName = stackCell(r.naks, n => n.short);
    const nkGP = stackCell(r.naks, n => fmtGP(n.gp));
    const nkHM = stackCell(r.naks, n => n.samasta ? "समस्त" : hmDay(n.end, r.y, r.m, r.d));

    const yoName = stackCell(r.yogas, y => y.short);
    const yoGP = stackCell(r.yogas, y => fmtGP(y.gp));

    const crName = stackCell(r.crashis, c => c.name);
    const crTime = stackCell(r.crashis, c => c.samasta ? "अहोरात्र" : `${fmtGP(c.gp)}=${hmDay(c.end, r.y, r.m, r.d)}`);

    let mFlag = "";
    if (isSank && r.bs) mFlag = `<span class="m-flag">${MONTH_FLAG[r.bs.k]}</span>`;
    else if (r.notes.some(n => n.includes("प्रदोषव्रतम्"))) mFlag = `<span class="m-flag">प्र.</span>`;

    const inlineNotes = [], restNotes = [];
    let charLen = 0;
    for (const note of r.notes) {
      const nDig = dig(note);
      if (inlineNotes.length === 0 || (inlineNotes.length < 2 && charLen + nDig.length <= 44)) {
        inlineNotes.push(nDig);
        charLen += nDig.length + 2;
      } else {
        restNotes.push(nDig);
      }
    }
    let sigHtml = "";
    if (restNotes.length > 0) {
      const sym = SIGNALS[overflowItems.length % SIGNALS.length];
      const dayLabel = r.bs ? `${r.bs.monthName} ${dig(r.bs.gate)}` : dig(r.d);
      const restText = restNotes.join(", ");
      overflowItems.push({ sym, dayLabel, text: restText });
      sigHtml = ` <span class="ov-sig" title="${esc(dayLabel)}: ${esc(restText)}">${sym}</span>`;
    }

    const sancharCell = idx === 0
      ? `<td class="sanchar" rowspan="${pk.rows.length}">
           <div><strong>पक्ष ग्रह-सञ्चार</strong></div>
           ${pk.transits.length ? pk.transits.map(x => `<div>• ${dig(x)}</div>`).join("") : "<div>राशि परिवर्तन छैन।</div>"}
         </td>`
      : "";

    return `<tr${trAttr}>
      <td class="num">${mFlag}${r.bs ? dig(r.bs.gate) : ""}</td>
      <td>${P.WEEK_SHORT[r.wd]}</td>
      <td class="num">${tiNum}</td>
      <td class="num">${tiGP}</td>
      <td class="num">${tiHM}</td>
      <td>${nkName}</td>
      <td class="num">${nkGP}</td>
      <td class="num">${nkHM}</td>
      <td>${yoName}</td>
      <td class="num">${yoGP}</td>
      <td>${P.karanaShort(kMain.no)}</td>
      <td class="num">${fmtGP(kGP)}</td>
      <td>${r.anand}</td>
      <td>${crName}</td>
      <td class="num">${crTime}</td>
      <td class="num">${dinStr}</td>
      <td class="num">${srStr}</td>
      <td class="num">${ssStr}</td>
      <td class="num">${dig(r.d)}</td>
      <td class="vrata">${inlineNotes.join(", ")}${sigHtml}</td>
      ${sancharCell}
    </tr>`;
  }).join("");

  const overflowBoxHtml = overflowItems.length
    ? `<div class="ov-box">
         <div class="himal-box-title">शेष पर्व विवरणम् (चिन्ह अनुसार पढ्नुहोस्)</div>
         <div class="ov-list">${overflowItems.map(o => `<span><strong class="ov-sig">${o.sym}</strong> <em>(${o.dayLabel})</em> ${esc(o.text)}</span>`).join(" · ")}</div>
       </div>`
    : "";

  const startLabel = firstRow.bs ? `${firstRow.bs.monthName} ${dig(firstRow.bs.gate)}` : "";
  const endLabel = lastRow.bs ? `${lastRow.bs.monthName} ${dig(lastRow.bs.gate)}` : "";
  const lagnaRashi = P.RASHI[Math.floor(pk.posStart.sun / 30)];

  return `<section class="himal-sheet">
    <div class="himal-banner">
      श्री संवत् ${dig(pk.year)} श्री शाके ${dig(pk.shakaYear)} ${dig(pk.nepalSamvat)}
      <span class="paksha-hl">${pk.pakshaTitle}</span>
      (${dig(pk.enRange)}) ${pk.ayana} ${pk.ritu} ${pk.samvatsara}नामकः संवत्सरः (पापनक्षत्रः– ${papaStr})
    </div>
    <div class="mobile-scroll-hint">← दायाँ–बायाँ स्क्रोल गरेर सबै स्तम्भ हेर्नुहोस् →</div>
    <div class="himal-wrap">
      <table class="himal-table">
        <thead>
          <tr>
            <th>ग.</th><th>बा.</th><th>ति.</th><th>घ.प.</th><th>बजेसम्म</th>
            <th>न.</th><th>घ.प.</th><th>बजेसम्म</th>
            <th>यो.</th><th>घ.प.</th><th>क.</th><th>घ.प.</th>
            <th>योगाः</th><th>च.रा.</th><th>घ.प.=बजेसम्म</th>
            <th>दिनमान</th><th>सूर्योदय</th><th>सूर्यास्त</th><th>ता.</th>
            <th>व्रतपर्व तथा भद्रादि विवरणम् (बजेमा)</th>
            <th>गतेक्रम ग्रह-सञ्चार</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
    <div class="himal-bottom">
      <div class="himal-box">
        <div class="himal-box-title">पाक्षिक पञ्चाङ्ग सार</div>
        <div>• <strong>अवधि:</strong> ${startLabel} देखि ${endLabel} (${dig(pk.rows.length)} दिन)</div>
        <div>• <strong>सूर्योदय लग्न:</strong> ${lagnaRashi} (पक्षारम्भ)</div>
        <div>• <strong>समय संकेत:</strong> दिन १ बजेलाई १३, राति ११ बजेलाई २३, मध्यरात्रि १२ बजेलाई २४ र भोलिपल्ट सूर्योदयअघि २५–३० बजे सम्झनुहोला।</div>
        <div>• <strong>चिन्ह संकेत:</strong> एकै दिन धेरै पर्व पर्दा ➊, ➋, ➌ चिन्हले तलको "शेष पर्व विवरणम्" सँग जोडिएको छ।</div>
      </div>
      <div>${renderGrahaTable(`पक्षारम्भ (${startLabel}) स्पष्टग्रह`, pk.posStart)}</div>
      <div class="kundali-wrap">
        <div style="font-weight:800;font-size:.76rem;margin-bottom:2px">सूर्योदय लग्न चक्र</div>
        ${renderKundaliSVG(pk.posStart)}
      </div>
      <div>${renderGrahaTable(`पक्षान्त (${endLabel}) स्पष्टग्रह`, pk.posEnd)}</div>
    </div>
    ${overflowBoxHtml}
    <div class="himal-page-foot">शिवराम <span class="pg-badge">${dig(pageNo)}</span> पञ्चाङ्ग</div>
  </section>`;
}

function renderSimpleMonth(info, today) {
  const start = P.jd(info.start.y, info.start.m, info.start.d, 0);
  const toSR = (y, m, d, riseMin) => P.jd(y, m, d, 0) + (riseMin / 60 - 5.75) / 24;
  let html = `<h2 class="simple-title">${info.name} — ${dig(info.days)} दिन</h2><div class="mobile-scroll-hint">← दायाँ–बायाँ स्क्रोल गरेर सबै स्तम्भ हेर्नुहोस् →</div><div class="wrap"><table class="simple-table"><thead><tr>` +
    `<th>गते</th><th>अंग्रेजी तारिख</th><th>बार</th><th>सूर्योदय</th><th>तिथि</th><th>तिथि अन्त्य</th>` +
    `<th>नक्षत्र</th><th>नक्षत्र अन्त्य</th><th>योग</th><th>योग अन्त्य</th><th>करण</th><th>करण अन्त्य</th><th>विशेष</th></tr></thead><tbody>`;
  let curT = P.fromJD(start + 0.5);
  let curSS = P.sunriseSunset(curT.y, curT.m, curT.d);
  let curSR = toSR(curT.y, curT.m, curT.d, curSS.rise);
  let curPA = P.panchangaAt(curSR);
  for (let i = 0; i < info.days; i++) {
    const y = curT.y, m = curT.m, d = curT.d, sr = curSR, pa = curPA, s = Math.round(curSS.rise);
    const nxt = P.fromJD(start + i + 1.5);
    const nxtSS = P.sunriseSunset(nxt.y, nxt.m, nxt.d);
    const nsr = toSR(nxt.y, nxt.m, nxt.d, nxtSS.rise);
    const pa2 = P.panchangaAt(nsr);
    const kmain = P.midTithiKarana(sr, nsr);
    let flag = "";
    const dt = (pa2.tithi.no - pa.tithi.no + 30) % 30;
    if (dt === 0) flag = "वृद्धि तिथि"; else if (dt === 2) flag = "क्षय तिथि";
    const isSank = i === 0;
    const isToday = highlightJD !== null
      ? Math.round(start + i) === highlightJD
      : (y === today.getFullYear() && m === today.getMonth() + 1 && d === today.getDate());
    const classes = [];
    if (isSank) classes.push("sank");
    if (isToday) classes.push("today");
    const trAttr = classes.length ? ` class="${classes.join(" ")}"` : "";
    const special = isSank ? ("संक्रान्ति " + hmDayColon(info.sankranti, y, m, d) + (flag ? " · " + flag : "")) : flag;
    html += `<tr${trAttr}><td>${dig(i + 1)}</td>` +
      `<td>${dig(y + "-" + p2(m) + "-" + p2(d))}</td><td>${P.WEEK[P.weekday(y, m, d)]}</td>` +
      `<td>${dig(p2(Math.floor(s / 60)) + ":" + p2(s % 60))}</td>` +
      `<td>${pa.tithi.name}</td><td class="end">${hmDayColon(pa.tithi.end, y, m, d)}</td>` +
      `<td>${pa.nakshatra.name}</td><td class="end">${hmDayColon(pa.nakshatra.end, y, m, d)}</td>` +
      `<td>${pa.yoga.name}</td><td class="end">${hmDayColon(pa.yoga.end, y, m, d)}</td>` +
      `<td>${kmain.name}</td><td class="end">${hmDayColon(kmain.end, y, m, d)}</td>` +
      `<td class="flag">${special}</td></tr>`;
    curT = nxt; curSS = nxtSS; curSR = nsr; curPA = pa2;
  }
  return html + "</tbody></table></div>";
}

function scrollToToday() {
  const wraps = out.querySelectorAll(".himal-wrap, .wrap");
  wraps.forEach(w => { w.scrollLeft = 0; });
  const todayRow = document.querySelector("tr.today");
  if (todayRow) todayRow.scrollIntoView({ behavior: "smooth", block: "center", inline: "start" });
}

function renderPatro() {
  const Y = +yEl.value, sel = mEl.value, view = viewEl.value;
  const { months, pakshas } = getYearData(Y);
  const today = new Date();
  if (view === "himal") {
    const list = sel === "all" ? pakshas.map((p, i) => ({ p, n: i + 26 })) : [{ p: pakshas[+sel], n: +sel + 26 }];
    out.innerHTML = list.map(x => renderHimalPaksha(x.p, x.n, today)).join("");
  } else {
    const list = sel === "all" ? months : [months[+sel]];
    out.innerHTML = list.map(m => renderSimpleMonth(m, today)).join("");
  }
  scrollToToday();
}

function stepPeriod(delta) {
  highlightJD = null;
  const Y = +yEl.value;
  if (mEl.value === "all") { mEl.value = "0"; renderPatro(); return; }
  const cur = +mEl.value;
  const max = mEl.options.length - 2;
  const nxt = cur + delta;
  const { start: minYearLimit, end: maxYearLimit } = getEffectiveYearRange();
  if (nxt >= 0 && nxt <= max) {
    mEl.value = String(nxt);
    renderPatro();
  } else if (nxt < 0 && Y > minYearLimit) {
    yEl.value = String(Y - 1);
    const prevLen = (viewEl.value === "himal" ? getYearData(Y - 1).pakshas.length : 12) - 1;
    populatePeriodSelect(prevLen);
    renderPatro();
  } else if (nxt > max && Y < maxYearLimit) {
    yEl.value = String(Y + 1);
    populatePeriodSelect(0);
    renderPatro();
  }
}

function goToday() {
  highlightJD = null;
  const t = findTodayTarget();
  yEl.value = String(t.year);
  populatePeriodSelect(viewEl.value === "himal" ? t.pakshaIdx : t.monthIdx);
  renderPatro();
  if (t.todayRow && t.todayRow.bs) {
    const label = `${dig(t.year)} ${t.todayRow.bs.monthName} ${dig(t.todayRow.bs.gate)} · ${P.WEEK[t.todayRow.wd]}`;
    todayPill.textContent = `आज: ${label} (${t.todayRow.tithis[0].name})`;
    hubSubPatro.textContent = `${t.todayRow.bs.monthName} ${dig(t.todayRow.bs.gate)} · ${t.todayRow.tithis[0].name}`;
  }
}

function jumpToPatroDate(targetYear, targetJD) {
  highlightJD = targetJD;
  switchTab("patro");
  yEl.value = String(targetYear);
  const { months, pakshas } = getYearData(targetYear);
  if (viewEl.value === "himal") {
    const pIdx = pakshas.findIndex(pk => pk.rows.some(r => r.j === targetJD));
    populatePeriodSelect(pIdx >= 0 ? pIdx : 0);
  } else {
    let mIdx = 0;
    for (let k = 0; k < 12; k++) {
      const s = months[k].start;
      const sJD = P.jd(s.y, s.m, s.d, 0);
      if (targetJD >= sJD && targetJD < sJD + months[k].days) { mIdx = k; break; }
    }
    populatePeriodSelect(mIdx);
  }
  renderPatro();
}

// ================== २. यजमान सूची र आगामी तिथि सूचना ==================
const STORAGE_KEY = "patro_yajman_v1";
let yajmanList = [];
let yajmanState = { subtab: "notifications", search: "", gotra: "all", range: "all", sohraYear: null, sohraTithi: "all" };
let yajmanDataVersion = 0;
let notifCache = { key: "", version: -1, data: null };

function invalidateYajmanCaches() {
  yajmanDataVersion++;
  notifCache = { key: "", version: -1, data: null };
}

function loadYajmans() {
  try {
    if (typeof localStorage !== "undefined") {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    }
  } catch (_) {}
  return Array.isArray(window.INITIAL_YAJMAN_ENTRIES)
    ? JSON.parse(JSON.stringify(window.INITIAL_YAJMAN_ENTRIES))
    : [];
}

let cloudSyncTimer = null;
let lastCloudPullAt = 0;

function pushCloudSync() {
  if (typeof fetch !== "function") return;
  clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(() => {
    fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ yajmans: yajmanList, gotras: gotraList })
    }).catch(() => {});
  }, 180);
}

async function pullCloudSync(force) {
  if (typeof fetch !== "function") return;
  const now = Date.now();
  if (!force && now - lastCloudPullAt < 20000) return;
  lastCloudPullAt = now;
  try {
    const res = await fetch("/api/sync", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (!data || typeof data !== "object") return;
    if (data.empty) {
      const hasLocalYj = typeof localStorage !== "undefined" && !!localStorage.getItem(STORAGE_KEY);
      const hasLocalGt = typeof localStorage !== "undefined" && !!localStorage.getItem(GOTRA_STORAGE_KEY);
      if (hasLocalYj || hasLocalGt) pushCloudSync();
      return;
    }
    let changed = false;
    if (Array.isArray(data.yajmans) && data.yajmans.length) {
      const nextStr = JSON.stringify(data.yajmans);
      if (nextStr !== JSON.stringify(yajmanList)) {
        yajmanList = data.yajmans;
        try { if (typeof localStorage !== "undefined") localStorage.setItem(STORAGE_KEY, nextStr); } catch (_) {}
        invalidateYajmanCaches();
        changed = true;
      }
    }
    if (Array.isArray(data.gotras) && data.gotras.length) {
      const nextGStr = JSON.stringify(data.gotras);
      if (nextGStr !== JSON.stringify(gotraList)) {
        gotraList = data.gotras;
        try { if (typeof localStorage !== "undefined") localStorage.setItem(GOTRA_STORAGE_KEY, nextGStr); } catch (_) {}
        changed = true;
      }
    }
    if (changed) {
      updateHubBadges();
      if (tabPanels.yajman && !tabPanels.yajman.hidden) renderYajmanTab();
      else if (tabPanels.gotrawali && !tabPanels.gotrawali.hidden) renderGotrawaliTab();
    }
  } catch (_) {}
}

function saveYajmans() {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(yajmanList));
    }
  } catch (_) {}
  invalidateYajmanCaches();
  pushCloudSync();
}

function canonicalTithiRelationLabel(rel) {
  const s = String(rel == null ? "" : rel).trim();
  if (!s) return "";
  if (FAM && typeof FAM.canonicalTithiRelationLabel === "function") return FAM.canonicalTithiRelationLabel(s);
  return s;
}

function extractEntryTithis(entry) {
  const list = [];
  const relNames = rel => {
    if (FAM && FAM.getRelationNames) return FAM.getRelationNames(entry, rel).join(", ");
    return entry[rel] || "";
  };
  if (entry["पिता तिथि"] && String(entry["पिता तिथि"]).trim()) {
    const raw = String(entry["पिता तिथि"]).trim();
    const isHusband = /पति/.test(raw);
    const pitaName = relNames("पिता");
    const patiName = isHusband ? relNames("पति") : "";
    const forWho = isHusband
      ? (patiName && patiName !== "यथानाम" ? `पति (${patiName})` : "पति तिथि")
      : (pitaName && pitaName !== "यथानाम" ? `पिता (${pitaName})` : "पिता तिथि");
    list.push({ rel: forWho, raw });
  }
  if (entry["माता तिथि"] && String(entry["माता तिथि"]).trim()) {
    const raw = String(entry["माता तिथि"]).trim();
    const mataName = relNames("माता");
    const forWho = mataName && mataName !== "यथानाम" ? `माता (${mataName})` : "माता तिथि";
    list.push({ rel: forWho, raw });
  }
  if (Array.isArray(entry["अतिरिक्त तिथिहरू"])) {
    for (const extra of entry["अतिरिक्त तिथिहरू"]) {
      if (extra && extra.tithi && String(extra.tithi).trim()) {
        const rawLabel = String(extra.label || "").trim();
        const relLabel = canonicalTithiRelationLabel(rawLabel) || "अन्य तिथि";
        list.push({ rel: relLabel, raw: String(extra.tithi).trim() });
      }
    }
  }
  if (entry["अन्य"] && /सोह्र\s*स[र|रा]द/.test(entry["अन्य"])) {
    list.push({ rel: "सोह्र श्राद्ध", raw: String(entry["अन्य"]).trim() });
  }
  return list;
}

function isEntryNotifEnabled(entry) {
  return !entry || entry["नोटिफिकेसन"] !== false;
}

function pickSohraSourceTithi(entry) {
  const gender = (FAM && typeof FAM.inferEntryGender === "function")
    ? FAM.inferEntryGender(entry)
    : (entry && entry["लिङ्ग"] === "महिला" ? "महिला" : "पुरुष");
  const items = extractEntryTithis(entry);
  const targetRel = gender === "महिला" ? "पति" : "पिता";
  const matchRe = gender === "महिला" ? /^पति(?:\s|$|\()/u : /^पिता(?:\s|$|\()/u;
  const match = items.find(it => matchRe.test(String(it.rel || "").trim()));
  if (!match) return null;
  const parsed = P.parseTithiText(match.raw);
  if (!parsed || !parsed.ok) return null;
  return { rel: targetRel, raw: match.raw, parsed };
}

function getCurrentBSYear() {
  const t = findTodayTarget();
  return t && t.year ? t.year : 2083;
}

function computeSohraForYear(targetBSYear, refDate) {
  const d = refDate instanceof Date ? refDate : new Date();
  const Y = Number(targetBSYear) || getCurrentBSYear();
  const items = [];
  const counts = new Map();
  yajmanList.forEach((entry, idx) => {
    if (!isEntryNotifEnabled(entry)) return;
    const sohraSrc = pickSohraSourceTithi(entry);
    if (!sohraSrc) return;
    const isPurnima = sohraSrc.parsed.dispNo === 15;
    const defaultDispNo = (isPurnima || sohraSrc.parsed.dispNo === 30) ? 30 : sohraSrc.parsed.dispNo;
    const rawOverride = Number(entry["सोह्र श्राद्ध सरेको तिथि"]);
    const hasValidOverride = Number.isInteger(rawOverride) && ((rawOverride >= 1 && rawOverride <= 14) || rawOverride === 30);
    const sohraDispNo = hasValidOverride ? rawOverride : defaultDispNo;
    const isMoved = hasValidOverride && rawOverride !== defaultDispNo;
    const sohraParsed = { ok: true, lunarIdx: 5, isShukla: false, dispNo: sohraDispNo };
    const upSohra = P.shraddhaDayInBSYear ? P.shraddhaDayInBSYear(sohraParsed, Y, d) : null;
    if (!upSohra) return;
    const tName = sohraDispNo === 30 ? "औँसी" : ((P.TITHI && P.TITHI[sohraDispNo - 1]) || "");
    const isMagha = Array.isArray(upSohra.day && upSohra.day.notes)
      && upSohra.day.notes.some(n => String(n).includes("मघाश्राद्धम्"));
    counts.set(sohraDispNo, (counts.get(sohraDispNo) || 0) + 1);
    items.push({
      entryIndex: idx,
      name: entry["नाम"] || "नाम नभएको",
      gotra: entry["गोत्र१"] || "",
      mobile: entry["मोबाईल नम्बर"] || "",
      rel: sohraSrc.rel,
      raw: sohraSrc.raw,
      annualLabel: sohraSrc.parsed.label,
      isPurnima,
      isMoved,
      defaultDispNo,
      isMagha,
      tithiLabel: `आश्विन कृष्ण ${tName}`,
      dispNo: sohraDispNo,
      daysLeft: upSohra.daysLeft,
      year: upSohra.year,
      day: upSohra.day,
      gpText: upSohra.gpText,
      ruleNote: upSohra.ruleNote,
      pakshaTitle: upSohra.pakshaTitle
    });
  });
  items.sort((a, b) => a.day.j - b.day.j || a.dispNo - b.dispNo || a.name.localeCompare(b.name));
  return { year: Y, items, counts };
}

function sohraDaysBadgeHtml(days) {
  if (days < 0) return `<span class="days-pill sohra-past-pill">सकियो (${dig(Math.abs(days))} दिन अघि)</span>`;
  if (days === 0) return `<span class="days-pill sohra-active-pill">आज !</span>`;
  if (days === 1) return `<span class="days-pill sohra-active-pill">भोलि (१ दिन)</span>`;
  return `<span class="days-pill sohra-active-pill">${dig(days)} दिन बाँकी</span>`;
}

function computeNotifications(refDate) {
  const d = refDate instanceof Date ? refDate : new Date();
  const cacheKey = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  if (notifCache.data && notifCache.key === cacheKey && notifCache.version === yajmanDataVersion) {
    return notifCache.data;
  }
  const events = [];
  const incomplete = [];
  yajmanList.forEach((entry, idx) => {
    if (!isEntryNotifEnabled(entry)) return;
    const items = extractEntryTithis(entry);
    for (const it of items) {
      const parsed = P.parseTithiText(it.raw);
      if (!parsed.ok) {
        incomplete.push({
          entryIndex: idx,
          name: entry["नाम"] || "नाम नभएको",
          gotra: entry["गोत्र१"] || "",
          mobile: entry["मोबाईल नम्बर"] || "",
          rel: it.rel,
          raw: it.raw,
          reason: parsed.reason
        });
        continue;
      }
      const up = P.nextUpcomingShraddha(parsed, refDate);
      if (up) {
        events.push({
          entryIndex: idx,
          name: entry["नाम"] || "नाम नभएको",
          gotra: entry["गोत्र१"] || "",
          mobile: entry["मोबाईल नम्बर"] || "",
          rel: it.rel,
          raw: it.raw,
          tithiLabel: parsed.label,
          daysLeft: up.daysLeft,
          year: up.year,
          day: up.day,
          gpText: up.gpText,
          ruleNote: up.ruleNote,
          pakshaTitle: up.pakshaTitle
        });
      }
    }
  });
  events.sort((a, b) => a.daysLeft - b.daysLeft || a.name.localeCompare(b.name));
  const result = { events, incomplete };
  notifCache = { key: cacheKey, version: yajmanDataVersion, data: result };
  return result;
}

function daysBadgeHtml(days) {
  if (days === 0) return `<span class="days-pill urgent">आज !</span>`;
  if (days === 1) return `<span class="days-pill urgent">भोलि (१ दिन)</span>`;
  if (days <= 3) return `<span class="days-pill soon">${dig(days)} दिन बाँकी</span>`;
  if (days <= 15) return `<span class="days-pill near">${dig(days)} दिन बाँकी</span>`;
  return `<span class="days-pill later">${dig(days)} दिन बाँकी</span>`;
}

function updateHubBadges(light) {
  hubSubYajman.textContent = `${dig(yajmanList.length)} यजमान`;
  hubSubGotra.textContent = `${dig(gotraList.length)} गोत्र सूची`;
  if (light) return;
  const { events } = computeNotifications(new Date());
  const soonCount = events.filter(e => e.daysLeft <= 15).length;
  if (soonCount > 0) {
    yajmanAlertBadge.hidden = false;
    yajmanAlertBadge.textContent = dig(soonCount);
  } else {
    yajmanAlertBadge.hidden = true;
  }
  hubSubYajman.textContent = `${dig(yajmanList.length)} यजमान · ${dig(events.filter(e => e.daysLeft <= 30).length)} मासिक`;
}

function scheduleAfterPaint(fn) {
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(() => fn(), { timeout: 1200 });
  } else {
    setTimeout(fn, 60);
  }
}

function renderYajmanTab() {
  const today = new Date();
  const curBSYear = getCurrentBSYear();
  if (!yajmanState.sohraYear) yajmanState.sohraYear = curBSYear;
  const activeSohraYear = yajmanState.sohraYear;
  const { events, incomplete } = computeNotifications(today);
  const sohraData = computeSohraForYear(activeSohraYear, today);
  const sohraEvents = sohraData.items;
  updateHubBadges();

  const gotras = [...new Set(yajmanList.map(e => (e["गोत्र१"] || "").trim()).filter(Boolean))].sort();
  const gFilter = yajmanState.gotra;
  const within7 = events.filter(e => e.daysLeft <= 7).length;
  const within30 = events.filter(e => e.daysLeft <= 30).length;

  yajmanRoot.innerHTML = `<div class="yj-wrap">
    <div class="yj-toolbar">
      <div class="yj-toolbar-left">
        <input type="search" id="yjSearch" value="${esc(yajmanState.search)}" placeholder="नाम, गोत्र, मोबाईल वा पितृ खोज्नुहोस्...">
        <select id="yjGotraFilter">
          <option value="all">सबै गोत्र</option>
          ${gotras.map(g => `<option value="${esc(g)}"${g === gFilter ? " selected" : ""}>${esc(g)}</option>`).join("")}
        </select>
        ${yajmanState.subtab === "notifications" ? `
          <select id="yjRangeFilter">
            <option value="all"${yajmanState.range === "all" ? " selected" : ""}>सबै आगामी तिथि (${dig(events.length)})</option>
            <option value="30"${yajmanState.range === "30" ? " selected" : ""}>आगामी ३० दिन (${dig(within30)})</option>
            <option value="7"${yajmanState.range === "7" ? " selected" : ""}>आगामी ७ दिन (${dig(within7)})</option>
            <option value="incomplete"${yajmanState.range === "incomplete" ? " selected" : ""}>अपूर्ण तिथि (${dig(incomplete.length)})</option>
          </select>` : ""}
      </div>
      <div class="yj-toolbar-right">
        <button type="button" id="addYajmanBtn" class="btn-primary btn-compact">+ नयाँ यजमान</button>
        <button type="button" id="importJsonBtn" class="btn-secondary btn-compact">आयात</button>
        <button type="button" id="exportJsonBtn" class="btn-ghost btn-compact">निर्यात</button>
        <button type="button" id="resetYajmanBtn" class="btn-ghost btn-compact" title="saved_entries.json बाट पुनः लोड">डिफल्ट</button>
      </div>
    </div>

    <div class="yj-subtabs">
      <button type="button" class="subtab-btn subtab-top${yajmanState.subtab === "all" ? " active" : ""}" data-subtab="all" id="yjSubtabAll">📋 सबै यजमान विवरण (${dig(yajmanList.length)})</button>
      <div class="yj-subtabs-pair">
        <button type="button" class="subtab-btn${yajmanState.subtab === "notifications" ? " active" : ""}" data-subtab="notifications" id="yjSubtabNotif">🔔 आगामी तिथि सूचना क्रम (${dig(events.length)})</button>
        <button type="button" class="subtab-btn${yajmanState.subtab === "sohra" ? " active" : ""}" data-subtab="sohra" id="yjSubtabSohra">🪔 सोह्र श्राद्ध (${dig(sohraEvents.length)})</button>
      </div>
    </div>

    <div id="yjListContainer"></div>
  </div>`;

  const listContainer = document.getElementById("yjListContainer");
  const subtabNotifBtn = document.getElementById("yjSubtabNotif");
  const subtabSohraBtn = document.getElementById("yjSubtabSohra");
  const subtabAllBtn = document.getElementById("yjSubtabAll");

  function renderYajmanBody() {
    const q = yajmanState.search.trim().toLowerCase();
    const curGotra = yajmanState.gotra;
    const matchesFilter = (itemName, itemGotra, extraText) => {
      if (curGotra !== "all" && !itemGotra.toLowerCase().includes(curGotra.toLowerCase())) return false;
      if (!q) return true;
      return [itemName, itemGotra, extraText || ""].join(" ").toLowerCase().includes(q);
    };

    let filteredEvents = events.filter(ev => matchesFilter(ev.name, ev.gotra, ev.rel + " " + ev.tithiLabel + " " + ev.mobile));
    if (yajmanState.range === "30") filteredEvents = filteredEvents.filter(ev => ev.daysLeft <= 30);
    else if (yajmanState.range === "7") filteredEvents = filteredEvents.filter(ev => ev.daysLeft <= 7);

    let filteredSohra = sohraEvents.filter(ev =>
      matchesFilter(ev.name, ev.gotra, ev.rel + " " + ev.tithiLabel + " " + ev.annualLabel + " " + ev.mobile)
    );
    const sohraDayOpts = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 30];
    const sohraCountByDisp = new Map();
    for (const ev of filteredSohra) {
      sohraCountByDisp.set(ev.dispNo, (sohraCountByDisp.get(ev.dispNo) || 0) + 1);
    }
    const activeTithiFilter = yajmanState.sohraTithi || "all";
    const visibleSohra = activeTithiFilter === "all"
      ? filteredSohra
      : filteredSohra.filter(ev => String(ev.dispNo) === String(activeTithiFilter));

    const filteredIncomplete = incomplete.filter(inc => matchesFilter(inc.name, inc.gotra, inc.rel + " " + inc.raw));
    const filteredEntries = yajmanList
      .map((e, idx) => ({ e, idx }))
      .filter(({ e }) => matchesFilter(
        e["नाम"] || "",
        e["गोत्र१"] || "",
        [
          e["पिता तिथि"], e["माता तिथि"], e["मोबाईल नम्बर"], e["अन्य"],
          FAM && FAM.buildShraddhaNames ? FAM.buildShraddhaNames(e).map(n => n.relation + " " + n.name).join(" ") : ""
        ].join(" ")
      ));

    if (subtabNotifBtn) subtabNotifBtn.textContent = `🔔 आगामी तिथि सूचना क्रम (${dig(filteredEvents.length)})`;
    if (subtabSohraBtn) subtabSohraBtn.textContent = `🪔 सोह्र श्राद्ध (${dig(filteredSohra.length)})`;
    if (subtabAllBtn) subtabAllBtn.textContent = `📋 सबै यजमान विवरण (${dig(filteredEntries.length)})`;

    let bodyHtml = "";
    if (yajmanState.subtab === "notifications") {
      const showIncompleteOnly = yajmanState.range === "incomplete";
      if (showIncompleteOnly) {
        bodyHtml = filteredIncomplete.length
          ? `<div class="notif-table-wrap"><table class="yj-table">
               <thead><tr><th>स्थिति</th><th>यजमान नाम</th><th>गोत्र</th><th>कसको लागि</th><th>लेखिएको तिथि</th><th>कारण</th><th>कार्य</th></tr></thead>
               <tbody>${filteredIncomplete.map(inc => `<tr>
                 <td data-label="स्थिति"><span class="days-pill warn">अपूर्ण</span></td>
                 <td data-label="यजमान नाम"><strong>${esc(inc.name)}</strong></td>
                 <td data-label="गोत्र">${esc(inc.gotra || "—")}</td>
                 <td data-label="कसको लागि"><span class="rel-tag">${esc(inc.rel)}</span></td>
                 <td data-label="लेखिएको तिथि">${esc(inc.raw)}</td>
                 <td data-label="कारण">${esc(inc.reason)}</td>
                 <td data-label="कार्य"><button type="button" class="btn-mini js-edit-yj" data-idx="${inc.entryIndex}">सच्याउनुहोस्</button></td>
               </tr>`).join("")}</tbody></table></div>`
          : `<div class="placeholder-box">अपूर्ण तिथि भएका यजमान छैनन्।</div>`;
      } else {
        bodyHtml = filteredEvents.length
          ? `<div class="notif-list">
               ${filteredEvents.map(ev => {
                 const bs = ev.day.bs;
                 const bsDateStr = bs
                   ? `${dig(ev.year)} ${bs.monthName} ${dig(bs.gate)}, ${P.WEEK[ev.day.wd]}`
                   : "";
                 return `<article class="notif-card js-yj-row" data-yidx="${ev.entryIndex}" data-rel="${esc(ev.rel)}" data-raw="${esc(ev.raw)}" role="button" tabindex="0" aria-label="${esc(ev.name)} — ${esc(ev.rel)} — ${esc(ev.tithiLabel)}">
                   <div class="notif-line notif-line-1">
                     <div class="notif-line1-main">
                       <strong class="notif-tithi">${esc(ev.tithiLabel)}</strong>
                       <span class="notif-date">${esc(bsDateStr)}</span>
                     </div>
                     <span class="notif-days">${daysBadgeHtml(ev.daysLeft)}</span>
                   </div>
                   <div class="notif-line notif-line-2">
                     <span class="notif-name">${esc(ev.name)}</span>
                   </div>
                   <div class="notif-line notif-line-3">
                     <span class="notif-rel-prefix">कसको तिथि:</span>
                     <span class="rel-tag">${esc(ev.rel)}</span>
                   </div>
                 </article>`;
               }).join("")}
             </div>`
          : `<div class="placeholder-box">छानिएको फिल्टर भित्र आगामी श्राद्ध तिथि भेटिएन।</div>`;
      }
    } else if (yajmanState.subtab === "sohra") {
      const sohraOptionsHtml = (selectedNo, defaultNo, isMoved) => {
        const opts = sohraDayOpts.map(n => {
          const nm = n === 30 ? "औँसी" : ((P.TITHI && P.TITHI[n - 1]) || "");
          return `<option value="${n}"${n === selectedNo ? " selected" : ""}>आश्विन कृष्ण ${nm} (${dig(n === 30 ? 15 : n)})</option>`;
        });
        if (isMoved) {
          const defNm = defaultNo === 30 ? "औँसी" : ((P.TITHI && P.TITHI[defaultNo - 1]) || "");
          opts.unshift(`<option value="reset">↺ मूल (${defNm}) मा फर्काउनुहोस्</option>`);
        }
        return opts.join("");
      };

      const { start: minY, end: maxY } = getEffectiveYearRange(curBSYear);
      const clampedSohraY = Math.max(minY, Math.min(maxY, activeSohraYear));
      const yearOptionsHtml = Array.from({ length: maxY - minY + 1 }, (_, i) => {
        const y = minY + i;
        const tag = y === curBSYear ? " — यो वर्ष" : "";
        return `<option value="${y}"${y === clampedSohraY ? " selected" : ""}>वि.सं. ${dig(y)}${tag}</option>`;
      }).join("");

      const countsPillsHtml = [
        `<button type="button" class="sohra-count-chip${activeTithiFilter === "all" ? " active" : ""}" data-stithi="all">सबै (${dig(filteredSohra.length)})</button>`,
        ...sohraDayOpts
          .filter(n => sohraCountByDisp.has(n))
          .map(n => {
            const nm = n === 30 ? "औँसी" : ((P.TITHI && P.TITHI[n - 1]) || "");
            const cnt = sohraCountByDisp.get(n) || 0;
            return `<button type="button" class="sohra-count-chip${String(activeTithiFilter) === String(n) ? " active" : ""}" data-stithi="${n}">${esc(nm)}: <strong>${dig(cnt)}</strong></button>`;
          })
      ].join("");

      bodyHtml = `
        <div class="sohra-top-bar">
          <label class="sohra-year-label">वर्ष:
            <select id="sohraYearSelect" class="sohra-year-select" aria-label="सोह्र श्राद्ध वर्ष">${yearOptionsHtml}</select>
          </label>
          <div class="sohra-legend">
            <span class="sohra-leg-item is-green">● आउन बाँकी / आज</span>
            <span class="sohra-leg-item is-yellow">● तिथि सकिएको</span>
            <span class="sohra-leg-item is-red">● मघा तिथि (वर्जित)</span>
          </div>
        </div>
        <div class="sohra-counts-strip" aria-label="तिथि अनुसार संख्या">${countsPillsHtml}</div>
        ${visibleSohra.length
          ? `<div class="notif-list">
               ${visibleSohra.map(ev => {
                 const bs = ev.day.bs;
                 const bsDateStr = bs
                   ? `${dig(ev.year)} ${bs.monthName} ${dig(bs.gate)}, ${P.WEEK[ev.day.wd]}`
                   : "";
                 const originText = `एकोद्दिष्ट: ${ev.annualLabel}`;
                 const fromTithiName = ev.isPurnima
                   ? "पूर्णिमा"
                   : (ev.defaultDispNo === 30 ? "औँसी" : ((P.TITHI && P.TITHI[ev.defaultDispNo - 1]) || ""));
                 const toTithiName = ev.dispNo === 30 ? "औँसी" : ((P.TITHI && P.TITHI[ev.dispNo - 1]) || "");
                 const stateCls = ev.daysLeft < 0 ? " is-past-yellow" : " is-active-green";
                 return `<article class="notif-card js-yj-row${stateCls}${ev.isMagha ? " is-magha-warn" : ""}" data-yidx="${ev.entryIndex}" data-rel="${esc(ev.rel)}" data-raw="${esc(ev.raw)}" role="button" tabindex="0" aria-label="${esc(ev.name)} — ${esc(ev.rel)} — ${esc(ev.tithiLabel)}">
                   <div class="notif-line notif-line-1">
                     <div class="notif-line1-main">
                       <strong class="notif-tithi">${esc(ev.tithiLabel)}</strong>
                       <span class="notif-date">${esc(bsDateStr)}</span>
                     </div>
                     <span class="notif-days">${sohraDaysBadgeHtml(ev.daysLeft)}</span>
                   </div>
                   ${ev.isMagha ? `<div class="sohra-magha-alert">🔴 मघा तिथि — यो दिन श्राद्ध गर्न नमिल्ने (कृपया तिथि सार्नुहोस्)</div>` : ""}
                   <div class="notif-line notif-line-2">
                     <span class="notif-name">${esc(ev.name)}</span>
                   </div>
                   <div class="notif-line notif-line-3">
                     <span class="notif-rel-prefix">कसको तिथि:</span>
                     <span class="rel-tag">${esc(ev.rel)}</span>
                     <span class="rule-note">(${esc(originText)})</span>
                     ${ev.isMoved ? `<span class="sohra-moved-pill">${esc(fromTithiName)} → ${esc(toTithiName)}मा सारिएको</span>` : ""}
                   </div>
                   <div class="sohra-move-row">
                     <label class="sohra-move-label">तिथि सार्नुहोस्:
                       <select class="sohra-move-sel js-sohra-move" data-idx="${ev.entryIndex}" aria-label="सोह्र श्राद्ध तिथि सार्नुहोस्">
                         ${sohraOptionsHtml(ev.dispNo, ev.defaultDispNo, ev.isMoved)}
                       </select>
                     </label>
                   </div>
                 </article>`;
               }).join("")}
             </div>`
          : `<div class="placeholder-box">सोह्र श्राद्धका लागि पुरुष (पिता) वा महिला (पति) को मान्य तिथि भेटिएन।</div>`}`;
    } else {
      bodyHtml = filteredEntries.length
        ? `<div class="yj-cards">
             ${filteredEntries.map(({ e, idx }) => {
               const tithis = extractEntryTithis(e);
               const tHtml = tithis.length
                 ? tithis.map(it => {
                     const pt = P.parseTithiText(it.raw);
                     const up = pt.ok ? P.nextUpcomingShraddha(pt, today) : null;
                     const rightBadge = up
                       ? `${daysBadgeHtml(up.daysLeft)} <span class="rule-note">${dig(up.year)} ${up.day.bs.monthName} ${dig(up.day.bs.gate)}</span>`
                       : `<span class="days-pill warn">अपूर्ण (${esc(pt.reason || "?")})</span>`;
                     return `<div class="yj-tithi-item">
                       <div><span class="rel-tag">${esc(it.rel)}</span> <strong>${esc(pt.ok ? pt.label : it.raw)}</strong></div>
                       <div style="text-align:right">${rightBadge}</div>
                     </div>`;
                   }).join("")
                 : `<div class="rule-note">तिथि प्रविष्ट गरिएको छैन।</div>`;

               const relNamesOf = rel => (FAM && FAM.getRelationNames) ? FAM.getRelationNames(e, rel).join(", ") : (e[rel] || "");
               const isFem = (FAM && FAM.inferEntryGender) ? FAM.inferEntryGender(e) === "महिला" : e["लिङ्ग"] === "महिला";
               const anc = (isFem
                 ? [
                     relNamesOf("पति") ? `पति: ${relNamesOf("पति")}` : "",
                     relNamesOf("श्वसुर") ? `श्वसुर: ${relNamesOf("श्वसुर")}` : "",
                     relNamesOf("पिता") ? `पिता: ${relNamesOf("पिता")}` : ""
                   ]
                 : [
                     relNamesOf("पिता") ? `पिता: ${relNamesOf("पिता")}` : "",
                     relNamesOf("माता") ? `माता: ${relNamesOf("माता")}` : "",
                     relNamesOf("पितामह") ? `पितामह: ${relNamesOf("पितामह")}` : ""
                   ]).filter(Boolean).join(" | ");

               return `<article class="yj-card${isEntryNotifEnabled(e) ? "" : " is-notif-off"}" data-yidx="${idx}">
                 <div class="yj-card-head">
                   <div>
                     <div class="yj-card-name">${esc(e["नाम"] || "—")} ${isEntryNotifEnabled(e) ? "" : `<span class="days-pill later" style="font-size:.7rem;margin-left:4px">🔕 सूचना बन्द</span>`}</div>
                     <div class="yj-card-meta">${esc(e["गोत्र१"] || "गोत्र नखुलेको")}${e["गोत्र२"] ? " · मावली: " + esc(e["गोत्र२"]) : ""}${e["मोबाईल नम्बर"] ? " · 📞 " + esc(dig(e["मोबाईल नम्बर"])) : ""}</div>
                   </div>
                 </div>
                 ${tHtml}
                 ${anc ? `<div class="rule-note">${esc(anc)}</div>` : ""}
                 ${e["अन्य"] ? `<div class="rule-note">नोट: ${esc(e["अन्य"])}</div>` : ""}
                 <div class="yj-card-foot">
                   <span class="rule-note">कुल तिथि: ${dig(tithis.length)}</span>
                   <div>
                     <button type="button" class="btn-mini js-edit-yj" data-idx="${idx}">सम्पादन</button>
                     <button type="button" class="btn-mini btn-danger js-del-yj" data-idx="${idx}">मेटाउनुहोस्</button>
                   </div>
                 </div>
               </article>`;
             }).join("")}
           </div>`
        : `<div class="placeholder-box">खोज अनुसार यजमान भेटिएनन्।</div>`;
    }

    listContainer.innerHTML = bodyHtml;
  }

  renderYajmanBody();

  listContainer.addEventListener("click", e => {
    const chipBtn = e.target.closest(".sohra-count-chip");
    if (chipBtn) {
      yajmanState.sohraTithi = chipBtn.dataset.stithi || "all";
      renderYajmanBody();
      return;
    }
    const editBtn = e.target.closest(".js-edit-yj");
    if (editBtn) { openYajmanModal(+editBtn.dataset.idx); return; }
    const delBtn = e.target.closest(".js-del-yj");
    if (delBtn) {
      const idx = +delBtn.dataset.idx;
      requireEditPin(() => {
        const name = (yajmanList[idx] && yajmanList[idx]["नाम"]) ? yajmanList[idx]["नाम"] : "यो यजमान";
        if (!confirm(`के तपाईं "${name}" को विवरण मेटाउन चाहनुहुन्छ?`)) return;
        yajmanList.splice(idx, 1);
        saveYajmans();
        renderYajmanTab();
      });
      return;
    }
    const jumpBtn = e.target.closest(".js-jump-patro");
    if (jumpBtn) { jumpToPatroDate(+jumpBtn.dataset.year, +jumpBtn.dataset.jd); return; }
    if (e.target.closest("button, select, input, label, a")) return;
    const card = e.target.closest(".yj-card, .js-yj-row");
    if (card) {
      const isNotif = card.classList.contains("js-yj-row");
      openYajmanDetailModal(
        +card.dataset.yidx,
        isNotif ? { source: "notification", rel: card.dataset.rel, raw: card.dataset.raw } : { source: "all" }
      );
    }
  });
  listContainer.addEventListener("change", e => {
    const yearSel = e.target.closest("#sohraYearSelect");
    if (yearSel) {
      yajmanState.sohraYear = parseInt(yearSel.value, 10) || curBSYear;
      yajmanState.sohraTithi = "all";
      renderYajmanTab();
      return;
    }
    const moveSel = e.target.closest(".js-sohra-move");
    if (!moveSel) return;
    const idx = +moveSel.dataset.idx;
    if (!yajmanList[idx]) return;
    const val = moveSel.value;
    requireEditPin(() => {
      if (val === "reset") {
        delete yajmanList[idx]["सोह्र श्राद्ध सरेको तिथि"];
      } else {
        const num = parseInt(val, 10);
        if ((num >= 1 && num <= 14) || num === 30) {
          yajmanList[idx]["सोह्र श्राद्ध सरेको तिथि"] = num;
        }
      }
      saveYajmans();
      renderYajmanTab();
    }, () => renderYajmanBody());
  });
  listContainer.addEventListener("keydown", e => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const card = e.target.closest(".notif-card");
    if (!card) return;
    e.preventDefault();
    openYajmanDetailModal(+card.dataset.yidx, { source: "notification", rel: card.dataset.rel, raw: card.dataset.raw });
  });

  let yjSearchTimer = null;
  document.getElementById("yjSearch").addEventListener("input", e => {
    yajmanState.search = e.target.value;
    clearTimeout(yjSearchTimer);
    yjSearchTimer = setTimeout(renderYajmanBody, 120);
  });
  document.getElementById("yjGotraFilter").addEventListener("change", e => {
    yajmanState.gotra = e.target.value;
    renderYajmanBody();
  });
  const rangeEl = document.getElementById("yjRangeFilter");
  if (rangeEl) {
    rangeEl.addEventListener("change", e => {
      yajmanState.range = e.target.value;
      renderYajmanBody();
    });
  }
  yajmanRoot.querySelectorAll(".subtab-btn").forEach(b => {
    b.addEventListener("click", () => { yajmanState.subtab = b.dataset.subtab; renderYajmanTab(); });
  });
  document.getElementById("addYajmanBtn").addEventListener("click", () => openYajmanModal(-1));
  document.getElementById("importJsonBtn").addEventListener("click", () => requireEditPin(() => jsonImportInput.click()));
  document.getElementById("exportJsonBtn").addEventListener("click", exportYajmanJson);
  document.getElementById("resetYajmanBtn").addEventListener("click", () => {
    requireEditPin(() => {
      if (!confirm("के तपाईं डिफल्ट यजमान सूची पुनः लोड गर्न चाहनुहुन्छ? हाल गरिएका परिवर्तनहरू हट्नेछन्।")) return;
      if (Array.isArray(window.INITIAL_YAJMAN_ENTRIES)) {
        yajmanList = JSON.parse(JSON.stringify(window.INITIAL_YAJMAN_ENTRIES));
        saveYajmans();
        renderYajmanTab();
      }
    });
  });
}

let activeDetailIdx = -1;
let activeDetailOpts = {};
let activeDetailPanchangIdx = -1;

function detailLineageCellHtml(row) {
  const r = row || {};
  const name = r.name ? esc(r.name) : "-";
  const gotra = r.gotra ? esc(r.gotra) : "-";
  return `<div class="lineage-cell">
    <span class="lineage-rel">${esc(r.label || r.relation || "")}</span>
    <span class="lineage-name">${name}</span>
    <span class="lineage-gotra">${gotra}</span>
  </div>`;
}

function detailFamilyGroupsHtml(view) {
  const groups = Array.isArray(view && view.familyGroups) ? view.familyGroups : [];
  if (!groups.length) return "";
  const titleById = {};
  if (FAM && Array.isArray(FAM.ALL_GROUP_DEFS)) {
    FAM.ALL_GROUP_DEFS.forEach(d => { titleById[d.id] = d.title; });
  } else if (FAM && Array.isArray(FAM.FAMILY_GROUP_DEFS)) {
    FAM.FAMILY_GROUP_DEFS.forEach(d => { titleById[d.id] = d.title; });
  }
  return `<div class="detail-fam-groups">${groups.map(g => {
    const title = g.title || titleById[g.id] || "";
    const gotra = g.gotra || "";
    const renderSideCell = side => {
      if (!side) return `<div class="detail-fam-cell is-empty" aria-hidden="true"></div>`;
      const names = (Array.isArray(side.names) && side.names.length ? side.names : [side.name])
        .filter(Boolean);
      return `<div class="detail-fam-cell">
        <span class="detail-fam-rel">${esc(side.relation || "")}</span>
        <strong class="detail-fam-name">${esc(names.join(", "))}</strong>
      </div>`;
    };
    const groupHasPair = (g.rows || []).some(r => Boolean(r && r.right));
    const rowsHtml = (g.rows || []).map(row => {
      const useTwoCols = Boolean(row.right) || groupHasPair;
      if (useTwoCols) {
        return `<div class="detail-fam-row cols-2">${renderSideCell(row.left)}${renderSideCell(row.right)}</div>`;
      }
      return `<div class="detail-fam-row cols-1">${renderSideCell(row.left)}</div>`;
    }).join("");
    return `<section class="detail-fam-group" data-group-id="${esc(g.id || "")}">
      <header class="detail-fam-head">
        <h3 class="detail-fam-group-title">${esc(title)}</h3>
        ${gotra ? `<span class="detail-fam-group-gotra">${esc(gotra)}</span>` : ""}
      </header>
      <div class="detail-fam-rows">${rowsHtml}</div>
    </section>`;
  }).join("")}</div>`;
}

function detailLineageRowsHtml(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const pairs = [];
  for (let i = 0; i < list.length; i += 2) pairs.push([list[i], list[i + 1] || null]);
  return `<div class="lineage-rows">${pairs.map(([left, right]) => `<div class="lineage-row">
    ${detailLineageCellHtml(left)}
    ${right ? detailLineageCellHtml(right) : ""}
  </div>`).join("")}</div>`;
}

function detailDefaultGotraForRelation(relation, view) {
  const raw = String(relation || "").trim();
  const rel = (FAM && typeof FAM.canonicalRelationLabel === "function") ? FAM.canonicalRelationLabel(raw) : raw;
  const pitri = new Set([
    "पिता", "माता", "विमाता", "पितामह", "पितामही", "प्रपितामह", "प्रपितामही",
    "ज्येष्ठ पितृव्य", "मध्यम पितृव्य", "कनिष्ठ पितृव्य",
    "भ्राता", "भ्राता १", "भ्राता २", "ज्येष्ठ भ्राता",
    "भगिनी", "भगिनी १", "भगिनी २", "ज्येष्ठ भगिनी",
    "पितृश्वसा", "पुत्र", "पुत्री", "पौत्र", "पौत्री"
  ]);
  const matri = new Set([
    "मातामह", "मातामही", "प्रमातामह", "प्रमातामही", "वृद्ध प्रमातामह", "वृद्ध प्रमातामही",
    "मातुल", "मातुलानी", "मातृश्वसा"
  ]);
  if (pitri.has(rel)) return view.pitriGotra || "";
  if (matri.has(rel)) return view.matriGotra || "";
  return "";
}

function detailExtraRowsHtml(rows, view) {
  const list = Array.isArray(rows) ? rows.filter(r => r && r.name) : [];
  if (!list.length) return "";
  return `<section class="detail-extra-section" id="detailExtraRelationsSection">
    <div class="detail-extra-list">${list.map(r => {
      const gotra = r.gotra || detailDefaultGotraForRelation(r.relation, view) || "-";
      return `<div class="detail-extra-row">
        <span class="detail-extra-rel">${esc(r.relation)}</span>
        <span class="detail-extra-person">
          <strong class="detail-extra-name">${esc(r.name)}</strong>
          <span class="detail-extra-gotra">${esc(gotra)}</span>
        </span>
      </div>`;
    }).join("")}</div>
  </section>`;
}

function detailTithiValueHtml(info) {
  if (!info) return `<span class="detail-tithi-empty">-</span>`;
  const pt = info.pt;
  const tithiLabel = pt && pt.ok ? pt.label : (info.raw || "");
  let whenHtml = "";
  if (info.up && info.up.day && info.up.day.bs) {
    const up = info.up;
    const bs = up.day.bs;
    const dateStr = `${dig(up.year)} ${bs.monthName} ${dig(bs.gate)}, ${P.WEEK[up.day.wd]}`;
    whenHtml = `<span class="detail-tithi-date">${esc(dateStr)}${up.daysLeft === 0 ? " (आज)" : ` (${dig(up.daysLeft)} दिन बाँकी)`}</span>`;
  } else if (pt && !pt.ok) {
    whenHtml = `<span class="detail-tithi-warn">अपूर्ण (${esc(pt.reason || "?")})</span>`;
  }
  return `<span class="detail-tithi-main"><strong>${esc(tithiLabel)}</strong></span>${whenHtml}`;
}

function detailTithiSectionHtml(tithiInfos) {
  const list = Array.isArray(tithiInfos) ? tithiInfos : [];
  const isPati = info => /^पति(?:\s*\(| तिथि|$)/u.test(info.rel || "");
  const isPita = info => /^पिता(?:\s*\(| तिथि|$)/u.test(info.rel || "");
  const isMata = info => /^माता(?:\s*\(| तिथि|$)/u.test(info.rel || "");
  const pati = list.find(isPati) || null;
  const pita = list.find(isPita) || null;
  const mata = list.find(isMata) || null;
  const others = list.filter(info => !isPati(info) && !isPita(info) && !isMata(info));
  const othersHtml = others.length
    ? others.map(info => `<div class="detail-other-tithi">
        <span class="detail-other-tithi-rel">${esc(info.rel || "अन्य तिथि")}</span>
        <span class="detail-other-tithi-val">${detailTithiValueHtml(info)}</span>
      </div>`).join("")
    : `<span class="detail-tithi-empty">-</span>`;
  return `<section class="detail-tithi-section detail-tithi-simple" id="detailTithiSection">
    ${pati ? `<div class="simple-tithi-row">
      <span class="simple-tithi-label">पति तिथि</span>
      <div class="simple-tithi-val">${detailTithiValueHtml(pati)}</div>
    </div>` : ""}
    <div class="simple-tithi-row">
      <span class="simple-tithi-label">पिता तिथि</span>
      <div class="simple-tithi-val">${detailTithiValueHtml(pita)}</div>
    </div>
    <div class="simple-tithi-row">
      <span class="simple-tithi-label">माता तिथि</span>
      <div class="simple-tithi-val">${detailTithiValueHtml(mata)}</div>
    </div>
    <div class="simple-tithi-row">
      <span class="simple-tithi-label">अन्य तिथि</span>
      <div class="simple-tithi-val">${othersHtml}</div>
    </div>
  </section>`;
}

function detailTithiShortName(no) {
  if (!no) return "";
  if (no === 30) return "औंसी";
  if (no === 15) return "पूर्णिमा";
  return P.TITHI[no - 1] || "";
}

function shortTithiRelLabel(rel) {
  let s = String(rel || "").trim();
  const paren = s.indexOf("(");
  if (paren > 0) s = s.slice(0, paren).trim();
  s = s.replace(/\s*तिथि$/u, "").trim();
  return s || "तिथि";
}

function detailPanchangForUp(up, parsedTithi) {
  if (!up || !up.day) return null;
  const day = up.day;
  const pos = P.planetaryPositions(day.sr);
  const sunRashi = P.RASHI[Math.floor(pos.sun / 30)] || "";
  const moonRashi = P.RASHI[Math.floor(pos.moon / 30)] || "";
  const guruRashi = P.RASHI[Math.floor(pos.jupiter / 30)] || "";
  // श्राद्ध गरिने तिथि नै देखाउने (क्षय तिथिमा सूर्योदयको भिन्न तिथि भए पनि संकल्पको तिथि यही हो)
  const t0 = day.tithis && day.tithis[0];
  const tithiNo = parsedTithi && parsedTithi.ok && parsedTithi.dispNo
    ? parsedTithi.dispNo
    : (t0 ? t0.dispNo : null);
  const tithiName = detailTithiShortName(tithiNo);
  const prefix = up.isAdhika ? "अधिक" : (up.isShukla && up.prefix === "शुद्ध" ? "शुद्ध" : "");
  const masa = `${prefix ? prefix + " " : ""}${P.LUNAR_MONTH[up.lunarIdx] || ""}`;
  const paksha = up.isShukla ? "शुक्लपक्ष" : "कृष्णपक्ष";
  const bara = P.WEEK[day.wd] || "";
  const fields = [
    ["सम्वत्सर", up.samvatsara || ""],
    ["अयन", up.ayana || ""],
    ["ऋतु", up.ritu || ""],
    ["मास", masa],
    ["पक्ष", paksha],
    ["तिथि", tithiName],
    ["बार", bara],
    ["सूर्य राशि", sunRashi],
    ["चन्द्रमा राशि", moonRashi],
    ["गुरु राशि", guruRashi]
  ];
  return { fields };
}

function detailPanchangCardHtml(info, o) {
  o = o || {};
  const tagsInfo = (o.todayInfos && o.todayInfos.length) ? o.todayInfos : [info];
  const tagHtml = tagsInfo.map(x => `<span class="rel-tag">${esc(x.tabLabel || shortTithiRelLabel(x.rel))}</span>`).join(" ");
  const label = info && info.pt && info.pt.ok ? info.pt.label : (info ? info.raw : "");
  if (!info || !info.panchang) {
    const reason = info && info.pt && !info.pt.ok && info.pt.reason ? ` (${esc(info.pt.reason)})` : "";
    return `<div class="detail-panchang-card is-empty">
      <div class="detail-panchang-meta">${tagHtml} <strong class="detail-panchang-tithi">${esc(label)}</strong></div>
      <div class="detail-panchang-hint">यो तिथिको श्राद्ध मिति तथा पञ्चाङ्ग गणना गर्न सकिएन${reason}।</div>
    </div>`;
  }
  const up = info.up;
  const day = up.day;
  const bs = day.bs;
  const dateStr = bs
    ? `${dig(up.year)} ${bs.monthName} ${dig(bs.gate)}, ${P.WEEK[day.wd]}`
    : `${dig(day.y)}-${dig(day.m)}-${dig(day.d)}`;
  const fieldsHtml = info.panchang.fields
    .map(([k, v]) => `<span class="pchang-field"><span class="pchang-k">${esc(k)}:</span> ${esc(v)}</span>`)
    .join('<span class="pchang-sep">, </span>');
  return `<div class="detail-panchang-card">
    <div class="detail-panchang-meta">
      ${tagHtml}
      <strong class="detail-panchang-tithi">${esc(label)}</strong>
      ${o.today ? `<span class="days-pill urgent">आज</span>` : ""}
      <span class="detail-panchang-date">श्राद्ध दिन: ${esc(dateStr)}</span>
    </div>
    <div class="detail-panchang-line">${fieldsHtml}</div>
  </div>`;
}

function detailPanchangTopHtml(tithiInfos, opts) {
  if (!tithiInfos.length) return "";
  const source = opts && opts.source;
  if (source === "notification") {
    let info = null;
    if (opts && (opts.rel != null || opts.raw != null)) {
      info = tithiInfos.find(x => x.rel === opts.rel && x.raw === opts.raw) || null;
    }
    if (!info) info = tithiInfos[0];
    return `<section class="detail-panchang" id="detailPanchangSection" aria-label="श्राद्ध पञ्चाङ्ग">
      <h3 class="detail-block-title">श्राद्ध दिनको पञ्चाङ्ग</h3>
      ${detailPanchangCardHtml(info, { today: !!(info.up && info.up.daysLeft === 0) })}
    </section>`;
  }
  const todays = tithiInfos.filter(x => x.up && x.up.daysLeft === 0 && x.panchang);
  if (todays.length) {
    return `<section class="detail-panchang" id="detailPanchangSection" aria-label="आजको श्राद्ध पञ्चाङ्ग">
      <h3 class="detail-block-title">आजको श्राद्ध पञ्चाङ्ग</h3>
      ${detailPanchangCardHtml(todays[0], { today: true, todayInfos: todays })}
    </section>`;
  }
  return `<section class="detail-panchang" id="detailPanchangSection" aria-label="श्राद्ध पञ्चाङ्ग">
    <h3 class="detail-block-title">श्राद्ध दिनको पञ्चाङ्ग</h3>
    <div class="detail-panchang-tabs" role="tablist" aria-label="तिथि छान्नुहोस्">
      ${tithiInfos.map((info, i) => `<button type="button" class="detail-pchang-tab" role="tab" aria-selected="false" data-pchang-idx="${i}">${esc(info.tabLabel || shortTithiRelLabel(info.rel))}</button>`).join("")}
    </div>
    <div class="detail-pchang-panel" id="detailPanchangPanel" role="tabpanel">
      <div class="detail-panchang-hint">माथिको बटनबाट तिथि छान्दा त्यसको श्राद्ध दिनको पञ्चाङ्ग देखिनेछ।</div>
    </div>
  </section>`;
}

function openYajmanDetailModal(idx, opts) {
  const entry = yajmanList[idx];
  if (!entry || !detailModalEl) return;
  opts = opts || {};
  activeDetailIdx = idx;
  activeDetailOpts = opts;
  activeDetailPanchangIdx = -1;
  syncAppViewport();
  const view = FAM ? FAM.buildFamilyView(entry) : {
    name: entry["नाम"] || "नाम नभएको",
    gotra: entry["गोत्र१"] || "",
    phone: entry["मोबाईल नम्बर"] || "",
    address: entry["ठेगाना"] || "",
    pitriGotra: entry["गोत्र१"] || "",
    matriGotra: entry["गोत्र२"] || "",
    pitriRows: [],
    matriRows: [],
    extraRows: [],
    familyGroups: [],
    notes: entry["अन्य"] || ""
  };
  if (detailModalTitle) {
    detailModalTitle.textContent = view.gotra ? `${view.name} — ${view.gotra}` : view.name;
  }

  const today = new Date();
  const tithis = extractEntryTithis(entry);
  const tithiInfos = tithis.map(it => {
    const pt = P.parseTithiText(it.raw);
    const up = pt.ok ? P.nextUpcomingShraddha(pt, today) : null;
    const panchang = up ? detailPanchangForUp(up, pt) : null;
    return { ...it, pt, up, panchang };
  });
  const relCounts = {};
  tithiInfos.forEach(info => {
    info.shortRel = shortTithiRelLabel(info.rel);
    relCounts[info.shortRel] = (relCounts[info.shortRel] || 0) + 1;
  });
  tithiInfos.forEach(info => {
    info.tabLabel = info.shortRel;
    if (relCounts[info.shortRel] > 1 && info.pt && info.pt.ok) {
      info.tabLabel = `${info.shortRel} (${detailTithiShortName(info.pt.dispNo)})`;
    }
  });
  const panchangTopHtml = detailPanchangTopHtml(tithiInfos, opts);

  const heroContactHtml = [
    view.address
      ? `<span class="detail-contact-item"><span class="detail-contact-label">ठेगाना</span><strong>${esc(dig(view.address))}</strong></span>`
      : "",
    view.phone
      ? `<span class="detail-contact-item"><span class="detail-contact-label">सम्पर्क</span><strong>${esc(dig(view.phone))}</strong></span>`
      : ""
  ].filter(Boolean).join("");

  detailModalBody.innerHTML = `
    ${panchangTopHtml}

    <header class="detail-hero">
      <div class="detail-hero-line detail-hero-id">
        <h2 class="detail-name">${esc(view.name)}</h2>
        ${view.gotra ? `<span class="detail-gotra">${esc(view.gotra)}</span>` : ""}
        ${view.matriGotra && view.matriGotra !== view.gotra ? `<span class="detail-gotra detail-gotra-matri">मावली: ${esc(view.matriGotra)}</span>` : ""}
      </div>
      ${heroContactHtml ? `<div class="detail-hero-line detail-hero-contact">${heroContactHtml}</div>` : ""}
    </header>

    <div class="detail-body-inner">
      ${detailTithiSectionHtml(tithiInfos)}
      ${detailFamilyGroupsHtml(view)}
      ${view.notes ? `<div class="detail-note">${esc(dig(view.notes))}</div>` : ""}
    </div>
  `;
  detailModalEl.hidden = false;
  document.body.classList.add("modal-open");

  // सबै यजमान बाट खोल्दा (आज कुनै तिथि नपरेको अवस्थामा) तिथि-बटन क्लिक गरेपछि त्यसको पञ्चाङ्ग देखाउने
  detailModalBody.querySelectorAll(".detail-pchang-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      const idxTab = +btn.dataset.pchangIdx;
      const chosen = tithiInfos[idxTab];
      if (!chosen) return;
      activeDetailPanchangIdx = idxTab;
      detailModalBody.querySelectorAll(".detail-pchang-tab").forEach(b => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });
      const panel = detailModalBody.querySelector("#detailPanchangPanel");
      if (panel) {
        panel.innerHTML = detailPanchangCardHtml(chosen, {
          today: !!(chosen.up && chosen.up.daysLeft === 0)
        });
      }
    });
  });

  detailModalEl.scrollTop = 0;
  const sheet = detailModalEl.querySelector(".detail-sheet");
  if (sheet) sheet.scrollTop = 0;
}

function closeDetailModal() {
  if (detailModalEl) detailModalEl.hidden = true;
  document.body.classList.remove("modal-open");
}

// ================== यजमान पूरा विवरण इमेज (PNG) र PDF निर्यात ==================
function splitGraphemes(str) {
  const s = String(str || "");
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    const seg = new Intl.Segmenter("ne", { granularity: "grapheme" });
    return Array.from(seg.segment(s), x => x.segment);
  }
  return Array.from(s);
}

function wrapCanvasText(ctx, text, maxW, font) {
  const src = String(text || "").replace(/\s+/g, " ").trim();
  if (!src) return [];
  ctx.save();
  if (font) ctx.font = font;
  const words = src.split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width <= maxW) {
      cur = test;
    } else {
      if (cur) lines.push(cur);
      if (ctx.measureText(w).width <= maxW) {
        cur = w;
      } else {
        // धेरै लामो शब्द भए अक्षर-समूह (grapheme) अनुसार तोड्ने
        let part = "";
        for (const ch of splitGraphemes(w)) {
          if (ctx.measureText(part + ch).width <= maxW) part += ch;
          else { if (part) lines.push(part); part = ch; }
        }
        cur = part;
      }
    }
  }
  if (cur) lines.push(cur);
  ctx.restore();
  return lines;
}

function drawRoundedRect(ctx, x, y, w, h, r, fill, stroke, lineW) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineW || 1; ctx.stroke(); }
}

function buildYajmanExportModel(idx) {
  const entry = yajmanList[idx];
  if (!entry) return null;
  const view = FAM ? FAM.buildFamilyView(entry) : {
    name: entry["नाम"] || "नाम नभएको",
    gotra: entry["गोत्र१"] || "",
    phone: entry["मोबाईल नम्बर"] || "",
    address: entry["ठेगाना"] || "",
    matriGotra: entry["गोत्र२"] || "",
    familyGroups: [],
    notes: entry["अन्य"] || ""
  };
  const today = new Date();
  const tithis = extractEntryTithis(entry);
  const tithiInfos = tithis.map(it => {
    const pt = P.parseTithiText(it.raw);
    const up = pt.ok ? P.nextUpcomingShraddha(pt, today) : null;
    const panchang = up ? detailPanchangForUp(up, pt) : null;
    return { ...it, pt, up, panchang };
  }).filter(it => String(it.raw || "").trim() !== "");

  // सक्रिय पञ्चाङ्ग (यदि नोटिफिकेसनबाट खुलेको वा आजको हो वा प्रयोगकर्ताले ट्याब छानेको छ भने मात्र)
  let panchangBlock = null;
  let chosenInfo = null;
  if (activeDetailPanchangIdx >= 0 && tithiInfos[activeDetailPanchangIdx] && tithiInfos[activeDetailPanchangIdx].panchang) {
    chosenInfo = tithiInfos[activeDetailPanchangIdx];
  } else if (activeDetailOpts && activeDetailOpts.source === "notification") {
    chosenInfo = tithiInfos.find(x => x.rel === activeDetailOpts.rel && x.raw === activeDetailOpts.raw && x.panchang)
      || tithiInfos.find(x => x.panchang) || null;
  } else {
    chosenInfo = tithiInfos.find(x => x.up && x.up.daysLeft === 0 && x.panchang) || null;
  }
  if (chosenInfo && chosenInfo.up && chosenInfo.panchang) {
    const up = chosenInfo.up;
    const bs = up.day.bs;
    const dateStr = bs
      ? `${dig(up.year)} ${bs.monthName} ${dig(bs.gate)}, ${P.WEEK[up.day.wd]}`
      : `${dig(up.day.y)}-${dig(up.day.m)}-${dig(up.day.d)}`;
    panchangBlock = {
      title: up.daysLeft === 0 ? "आजको श्राद्ध पञ्चाङ्ग" : "श्राद्ध दिनको पञ्चाङ्ग",
      rel: shortTithiRelLabel(chosenInfo.rel),
      tithiLabel: chosenInfo.pt && chosenInfo.pt.ok ? chosenInfo.pt.label : chosenInfo.raw,
      dateStr,
      line: chosenInfo.panchang.fields.map(([k, v]) => `${k}: ${v}`).join(", ")
    };
  }

  const filledTithis = tithiInfos.map(info => {
    const label = info.pt && info.pt.ok ? info.pt.label : (info.raw || "");
    let dateText = "";
    if (info.up && info.up.day && info.up.day.bs) {
      const up = info.up;
      const bs = up.day.bs;
      const dStr = `${dig(up.year)} ${bs.monthName} ${dig(bs.gate)}, ${P.WEEK[up.day.wd]}`;
      dateText = `${dStr} (${up.daysLeft === 0 ? "आज" : `${dig(up.daysLeft)} दिन बाँकी`})`;
    }
    return {
      rel: String(info.rel || "तिथि").trim(),
      label: String(label).trim(),
      dateText
    };
  });

  const titleById = {};
  if (FAM && Array.isArray(FAM.ALL_GROUP_DEFS)) {
    FAM.ALL_GROUP_DEFS.forEach(d => { titleById[d.id] = d.title; });
  } else if (FAM && Array.isArray(FAM.FAMILY_GROUP_DEFS)) {
    FAM.FAMILY_GROUP_DEFS.forEach(d => { titleById[d.id] = d.title; });
  }

  const filledGroups = [];
  for (const g of (view.familyGroups || [])) {
    const cleanRows = [];
    for (const row of (g.rows || [])) {
      const leftNames = row && row.left
        ? ((Array.isArray(row.left.names) && row.left.names.length ? row.left.names : [row.left.name]).filter(Boolean))
        : [];
      const rightNames = row && row.right
        ? ((Array.isArray(row.right.names) && row.right.names.length ? row.right.names : [row.right.name]).filter(Boolean))
        : [];
      if (!leftNames.length && !rightNames.length) continue;
      cleanRows.push({
        left: leftNames.length ? { rel: (row.left.relation || "").trim(), name: leftNames.join(", ") } : null,
        right: rightNames.length ? { rel: (row.right.relation || "").trim(), name: rightNames.join(", ") } : null
      });
    }
    if (!cleanRows.length) continue;
    filledGroups.push({
      id: g.id || "",
      title: g.title || titleById[g.id] || "",
      gotra: String(g.gotra || "").trim(),
      hasPairCols: cleanRows.some(r => Boolean(r.right)),
      rows: cleanRows
    });
  }

  const tToday = findTodayTarget();
  const exportDateStr = (tToday && tToday.todayRow && tToday.todayRow.bs)
    ? `${dig(tToday.year)} ${tToday.todayRow.bs.monthName} ${dig(tToday.todayRow.bs.gate)}`
    : "";

  return {
    name: String(view.name || "यजमान").trim(),
    gotra: String(view.gotra || "").trim(),
    matriGotra: (view.matriGotra && view.matriGotra !== view.gotra) ? String(view.matriGotra).trim() : "",
    address: view.address ? dig(String(view.address).trim()) : "",
    phone: view.phone ? dig(String(view.phone).trim()) : "",
    panchangBlock,
    tithis: filledTithis,
    groups: filledGroups,
    notes: view.notes ? dig(String(view.notes).trim()) : "",
    exportDateStr
  };
}

function buildPdfFromJpegs(pages) {
  const enc = new TextEncoder();
  const parts = [];
  let offset = 0;
  const pushStr = s => { const b = enc.encode(s); parts.push(b); offset += b.length; };
  const pushBytes = b => { parts.push(b); offset += b.length; };

  pushStr("%PDF-1.4\n");
  pushBytes(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));
  const offsets = [0];
  const ptW = 595.28;
  const ptH = 841.89;
  const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ");

  offsets[1] = offset;
  pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  offsets[2] = offset;
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>\nendobj\n`);

  pages.forEach((p, i) => {
    const pageId = 3 + i * 3;
    const imgId = 4 + i * 3;
    const contId = 5 + i * 3;
    const content = `q ${ptW.toFixed(2)} 0 0 ${ptH.toFixed(2)} 0 0 cm /Im${i} Do Q\n`;

    offsets[pageId] = offset;
    pushStr(`${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW.toFixed(2)} ${ptH.toFixed(2)}] /Resources << /XObject << /Im${i} ${imgId} 0 R >> >> /Contents ${contId} 0 R >>\nendobj\n`);

    offsets[imgId] = offset;
    pushStr(`${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`);
    pushBytes(p.bytes);
    pushStr("\nendstream\nendobj\n");

    offsets[contId] = offset;
    pushStr(`${contId} 0 obj\n<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);
  });

  const xrefPos = offset;
  const totalObjs = 3 + pages.length * 3;
  pushStr(`xref\n0 ${totalObjs}\n0000000000 65535 f \n`);
  for (let id = 1; id < totalObjs; id++) {
    pushStr(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}

function renderYajmanExportPages(model, mode) {
  const W = 1240;
  const PAGE_H = 1754;
  const PAD_X = 48;
  const PAD_TOP = 42;
  const PAD_BOT = mode === "pdf" ? 72 : 60;
  const CW = W - PAD_X * 2;
  const FONT_SERIF = '"Noto Serif Devanagari", "Noto Sans Devanagari", serif';
  const FONT_SANS = '"Noto Sans Devanagari", "Noto Serif Devanagari", sans-serif';

  const probeCanvas = document.createElement("canvas");
  probeCanvas.width = 4;
  probeCanvas.height = 4;
  const mctx = probeCanvas.getContext("2d");

  const blocks = [];

  // १. हेडर कार्ड (नाम, गोत्र, ठेगाना, सम्पर्क — भरिएको मात्र)
  {
    const fBrand = `700 18px ${FONT_SANS}`;
    const fName = `800 40px ${FONT_SERIF}`;
    const fBadge = `700 20px ${FONT_SANS}`;
    const fContact = `700 22px ${FONT_SANS}`;
    const nameLines = wrapCanvasText(mctx, model.name, CW - 64, fName);
    const pills = [];
    if (model.gotra) pills.push(model.gotra);
    if (model.matriGotra) pills.push(`मावली: ${model.matriGotra}`);
    const contactParts = [];
    if (model.address) contactParts.push(`ठेगाना: ${model.address}`);
    if (model.phone) contactParts.push(`सम्पर्क: ${model.phone}`);
    const contactLines = contactParts.length
      ? wrapCanvasText(mctx, contactParts.join("   |   "), CW - 64, fContact)
      : [];

    let h = 24 + 26 + nameLines.length * 50;
    if (pills.length) h += 46;
    if (contactLines.length) h += 14 + contactLines.length * 32;
    h += 24;

    blocks.push({
      height: h,
      draw(ctx, y) {
        const grad = ctx.createLinearGradient(PAD_X, y, PAD_X + CW, y + h);
        grad.addColorStop(0, "#5c1111");
        grad.addColorStop(0.6, "#7c1919");
        grad.addColorStop(1, "#8f2a1f");
        drawRoundedRect(ctx, PAD_X, y, CW, h, 18, grad, null, 0);

        let cy = y + 24;
        ctx.fillStyle = "#ffe0b2";
        ctx.font = fBrand;
        ctx.textBaseline = "top";
        ctx.fillText("ॐ  शिवराम पञ्चाङ्गम् · यजमान विवरण", PAD_X + 30, cy);
        cy += 30;

        ctx.fillStyle = "#ffffff";
        ctx.font = fName;
        for (const ln of nameLines) {
          ctx.fillText(ln, PAD_X + 30, cy);
          cy += 50;
        }

        if (pills.length) {
          cy += 4;
          let px = PAD_X + 30;
          ctx.font = fBadge;
          for (const pText of pills) {
            const tw = Math.ceil(ctx.measureText(pText).width);
            const pw = tw + 28;
            if (px + pw > PAD_X + CW - 30) { px = PAD_X + 30; cy += 42; }
            drawRoundedRect(ctx, px, cy, pw, 34, 17, "rgba(255,224,178,0.18)", "rgba(255,224,178,0.6)", 1.5);
            ctx.fillStyle = "#ffe6c2";
            ctx.fillText(pText, px + 14, cy + 6);
            px += pw + 10;
          }
          cy += 42;
        }

        if (contactLines.length) {
          cy += 8;
          ctx.fillStyle = "#f7e8d4";
          ctx.font = fContact;
          for (const ln of contactLines) {
            ctx.fillText(ln, PAD_X + 30, cy);
            cy += 32;
          }
        }
      }
    });
  }

  // २. सक्रिय पञ्चाङ्ग कार्ड (यदि खुला छ भने मात्र)
  if (model.panchangBlock) {
    const pb = model.panchangBlock;
    const fTitle = `800 24px ${FONT_SERIF}`;
    const fMeta = `700 20px ${FONT_SANS}`;
    const fLine = `800 22px ${FONT_SANS}`;
    const lineLines = wrapCanvasText(mctx, pb.line, CW - 76, fLine);
    const metaStr = `${pb.rel} · ${pb.tithiLabel} · श्राद्ध दिन: ${pb.dateStr}`;
    const metaLines = wrapCanvasText(mctx, metaStr, CW - 76, fMeta);
    const h = 22 + 34 + 12 + metaLines.length * 28 + 10 + lineLines.length * 34 + 22;

    blocks.push({
      height: h,
      draw(ctx, y) {
        drawRoundedRect(ctx, PAD_X, y, CW, h, 14, "#fffdf8", "#d8c8ad", 1.5);
        drawRoundedRect(ctx, PAD_X, y, 7, h, 3, "#c48a2c", null, 0);
        let cy = y + 20;
        ctx.fillStyle = "#5c1111";
        ctx.font = fTitle;
        ctx.textBaseline = "top";
        ctx.fillText(pb.title, PAD_X + 26, cy);
        cy += 36;

        const innerH = 12 + metaLines.length * 28 + 10 + lineLines.length * 34 + 12;
        drawRoundedRect(ctx, PAD_X + 24, cy, CW - 48, innerH, 10, "#faf4e7", "#e0d2b8", 1);
        let iy = cy + 12;
        ctx.fillStyle = "#5c1111";
        ctx.font = fMeta;
        for (const ln of metaLines) { ctx.fillText(ln, PAD_X + 38, iy); iy += 28; }
        iy += 8;
        ctx.fillStyle = "#2a1a10";
        ctx.font = fLine;
        for (const ln of lineLines) { ctx.fillText(ln, PAD_X + 38, iy); iy += 34; }
      }
    });
  }

  // ३. श्राद्ध तिथि विवरण (केवल भरिएका तिथिहरू मात्र)
  if (model.tithis.length) {
    const fTitle = `800 24px ${FONT_SERIF}`;
    const fRel = `800 20px ${FONT_SANS}`;
    const fVal = `800 22px ${FONT_SANS}`;

    const tRows = model.tithis.map(t => {
      const relLines = wrapCanvasText(mctx, t.rel, 230, fRel);
      const textStr = t.dateText ? `${t.label}  —  ${t.dateText}` : t.label;
      const valLines = wrapCanvasText(mctx, textStr, CW - 340, fVal);
      const rh = Math.max(46, relLines.length * 28 + 18, valLines.length * 30 + 18);
      return { ...t, relLines, valLines, rh };
    });

    const totalTHeight = 20 + 36 + 10 + tRows.reduce((s, r) => s + r.rh + 8, 0) + 12;
    blocks.push({
      height: totalTHeight,
      draw(ctx, y) {
        drawRoundedRect(ctx, PAD_X, y, CW, totalTHeight, 14, "#fffdf8", "#d8c8ad", 1.5);
        drawRoundedRect(ctx, PAD_X, y, 7, totalTHeight, 3, "#7c1919", null, 0);
        let cy = y + 20;
        ctx.fillStyle = "#5c1111";
        ctx.font = fTitle;
        ctx.textBaseline = "top";
        ctx.fillText("श्राद्ध तिथि विवरण", PAD_X + 26, cy);
        cy += 40;

        for (const r of tRows) {
          drawRoundedRect(ctx, PAD_X + 24, cy, CW - 48, r.rh, 10, "#faf4e7", "#e0d2b8", 1);
          ctx.fillStyle = "#5c1111";
          ctx.font = fRel;
          let ry = cy + 12;
          for (const rln of r.relLines) {
            ctx.fillText(rln, PAD_X + 40, ry);
            ry += 28;
          }

          ctx.fillStyle = "#1c1610";
          ctx.font = fVal;
          let ly = cy + 11;
          for (const ln of r.valLines) {
            ctx.fillText(ln, PAD_X + 290, ly);
            ly += 30;
          }
          cy += r.rh + 8;
        }
      }
    });
  }

  // ४. पारिवारिक समूहहरू (भरेको विवरण मात्र, बायाँ-दायाँ जोडी कायम)
  const fGroupTitle = `800 24px ${FONT_SERIF}`;
  const fGroupGotra = `700 18px ${FONT_SANS}`;
  const fCellRel = `700 17px ${FONT_SANS}`;
  const fCellName = `800 22px ${FONT_SANS}`;

  const measureSideLayout = (side, cellW) => {
    if (!side) return null;
    const rel = String(side.rel || "").trim();
    const relLines = rel ? wrapCanvasText(mctx, rel, cellW - 28, fCellRel) : [];
    const nameLines = wrapCanvasText(mctx, side.name, cellW - 28, fCellName);
    const h = 10 + (relLines.length ? relLines.length * 22 + 4 : 0) + nameLines.length * 30 + 10;
    return { relLines, nameLines, h };
  };

  const makeGroupBlock = (g, rowsSlice, isCont) => {
    const innerW = CW - 48;
    const colGap = 14;
    const colW = g.hasPairCols ? (innerW - colGap) / 2 : innerW;
    const rowLayouts = rowsSlice.map(r => {
      const l = measureSideLayout(r.left, colW);
      const ri = g.hasPairCols ? measureSideLayout(r.right, colW) : null;
      const rh = Math.max(l ? l.h : 0, ri ? ri.h : 0, 50);
      return { left: l, right: ri, rh };
    });
    const headH = 54;
    const h = 18 + headH + rowLayouts.reduce((s, x) => s + x.rh + 10, 0) + 12;

    const accentByGroup = {
      pitri: "#7c1919",
      matri: "#b3742a",
      patiVansh: "#8e3b46",
      husband: "#8e3b46",
      swasur: "#9a5a24"
    };
    const accentColor = accentByGroup[g.id] || "#c48a2c";
    const titleStr = isCont ? `${g.title} (क्रमशः)` : g.title;

    return {
      height: h,
      draw(ctx, y) {
        drawRoundedRect(ctx, PAD_X, y, CW, h, 14, "#fffdf8", "#d8c8ad", 1.5);
        drawRoundedRect(ctx, PAD_X, y, 7, h, 3, accentColor, null, 0);

        let cy = y + 18;
        ctx.fillStyle = "#5c1111";
        ctx.font = fGroupTitle;
        ctx.textBaseline = "top";
        ctx.fillText(titleStr, PAD_X + 26, cy);
        const titleW = ctx.measureText(titleStr).width;

        if (g.gotra) {
          ctx.font = fGroupGotra;
          const gw = Math.ceil(ctx.measureText(g.gotra).width) + 24;
          const gx = Math.min(PAD_X + CW - 26 - gw, PAD_X + 26 + titleW + 16);
          drawRoundedRect(ctx, gx, cy + 1, gw, 30, 15, "#f3e7d2", "#d8bf98", 1);
          ctx.fillStyle = "#5c1111";
          ctx.fillText(g.gotra, gx + 12, cy + 5);
        }

        ctx.strokeStyle = "#e6d8c0";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(PAD_X + 24, cy + 40);
        ctx.lineTo(PAD_X + CW - 24, cy + 40);
        ctx.stroke();

        cy += headH;

        const drawCell = (cell, cx, cw, ch) => {
          if (!cell) return;
          drawRoundedRect(ctx, cx, cy, cw, ch, 10, "#faf4e7", "#e6d8c0", 1);
          let ty = cy + 10;
          if (cell.relLines.length) {
            ctx.fillStyle = "#6c5b49";
            ctx.font = fCellRel;
            for (const ln of cell.relLines) { ctx.fillText(ln, cx + 14, ty); ty += 22; }
            ty += 4;
          }
          ctx.fillStyle = "#1c1610";
          ctx.font = fCellName;
          for (const ln of cell.nameLines) { ctx.fillText(ln, cx + 14, ty); ty += 30; }
        };

        for (const rl of rowLayouts) {
          drawCell(rl.left, PAD_X + 24, colW, rl.rh);
          if (g.hasPairCols && rl.right) {
            drawCell(rl.right, PAD_X + 24 + colW + colGap, colW, rl.rh);
          }
          cy += rl.rh + 10;
        }
      }
    };
  };

  const maxPageBodyH = PAGE_H - PAD_TOP - PAD_BOT;
  for (const g of model.groups) {
    const fullBlock = makeGroupBlock(g, g.rows, false);
    if (mode !== "pdf" || fullBlock.height <= maxPageBodyH) {
      blocks.push(fullBlock);
    } else {
      // यदि एउटै समूह एक पृष्ठभन्दा लामो भएमा पङ्क्ति अनुसार सुरक्षित विभाजन
      let slice = [];
      let cont = false;
      for (const r of g.rows) {
        const test = makeGroupBlock(g, [...slice, r], cont);
        if (slice.length && test.height > maxPageBodyH) {
          blocks.push(makeGroupBlock(g, slice, cont));
          slice = [r];
          cont = true;
        } else {
          slice.push(r);
        }
      }
      if (slice.length) blocks.push(makeGroupBlock(g, slice, cont));
    }
  }

  // ५. अन्य विवरण (भरेको भए मात्र)
  if (model.notes) {
    const fNote = `700 20px ${FONT_SANS}`;
    const noteLines = wrapCanvasText(mctx, `अन्य विवरण: ${model.notes}`, CW - 56, fNote);
    const h = 18 + noteLines.length * 30 + 16;
    blocks.push({
      height: h,
      draw(ctx, y) {
        drawRoundedRect(ctx, PAD_X, y, CW, h, 12, "#fdf6e6", "#e4d2b0", 1.5);
        drawRoundedRect(ctx, PAD_X, y, 6, h, 3, "#c48a2c", null, 0);
        let cy = y + 18;
        ctx.fillStyle = "#3a2f24";
        ctx.font = fNote;
        ctx.textBaseline = "top";
        for (const ln of noteLines) { ctx.fillText(ln, PAD_X + 24, cy); cy += 30; }
      }
    });
  }

  const gap = 18;
  const footText = `शिवराम पञ्चाङ्गम्${model.exportDateStr ? " · मिति: " + model.exportDateStr : ""}`;

  if (mode === "image") {
    const totalContentH = PAD_TOP + blocks.reduce((s, b) => s + b.height + gap, 0) + PAD_BOT;
    const scale = totalContentH > 12000 ? 12000 / totalContentH : 1;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(totalContentH * scale);
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    ctx.fillStyle = "#f4ecdc";
    ctx.fillRect(0, 0, W, totalContentH);

    let cy = PAD_TOP;
    for (const b of blocks) {
      b.draw(ctx, cy);
      cy += b.height + gap;
    }

    ctx.fillStyle = "#5c5145";
    ctx.font = `700 17px ${FONT_SANS}`;
    ctx.textBaseline = "top";
    ctx.fillText(footText, PAD_X, totalContentH - PAD_BOT + 18);
    return [canvas];
  }

  // PDF पृष्ठ विभाजन (कुनै कार्ड बीचैमा नकाटिने गरी)
  const pagesBlocks = [[]];
  let curY = PAD_TOP;
  const limitY = PAGE_H - PAD_BOT;
  for (const b of blocks) {
    if (pagesBlocks[pagesBlocks.length - 1].length > 0 && curY + b.height > limitY) {
      pagesBlocks.push([]);
      curY = PAD_TOP;
    }
    pagesBlocks[pagesBlocks.length - 1].push({ block: b, y: curY });
    curY += b.height + gap;
  }

  return pagesBlocks.map((items, pageIdx) => {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = PAGE_H;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#f4ecdc";
    ctx.fillRect(0, 0, W, PAGE_H);

    for (const it of items) {
      it.block.draw(ctx, it.y);
    }

    ctx.strokeStyle = "#d8c8ad";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD_X, PAGE_H - PAD_BOT + 12);
    ctx.lineTo(W - PAD_X, PAGE_H - PAD_BOT + 12);
    ctx.stroke();

    ctx.fillStyle = "#5c5145";
    ctx.font = `700 17px ${FONT_SANS}`;
    ctx.textBaseline = "top";
    ctx.fillText(footText, PAD_X, PAGE_H - PAD_BOT + 22);
    const pgLabel = `पृष्ठ ${dig(pageIdx + 1)} / ${dig(pagesBlocks.length)}`;
    const pgW = ctx.measureText(pgLabel).width;
    ctx.fillText(pgLabel, W - PAD_X - pgW, PAGE_H - PAD_BOT + 22);
    return canvas;
  });
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function canvasToBlobAsync(canvas, mime, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error("Export failed"))), mime, quality);
  });
}

function buildYajmanShareText(model, scope) {
  const lines = [];
  const head = `${model.name}${model.gotra ? ` (${model.gotra})` : ""}`;
  lines.push(`🙏 ${head}`);
  if (scope === "tithi") {
    if (model.tithis.length) {
      lines.push("📅 श्राद्ध तिथि जानकारी:");
      for (const t of model.tithis) {
        lines.push(`• ${t.rel}: ${t.label}${t.dateText ? ` — ${t.dateText}` : ""}`);
      }
    }
    if (model.panchangBlock) {
      lines.push(`${model.panchangBlock.title}: ${model.panchangBlock.dateStr}`);
      lines.push(model.panchangBlock.line);
    }
  } else {
    lines.push("श्राद्ध तथा पारिवारिक पूरा विवरण");
    if (model.tithis.length) {
      for (const t of model.tithis) {
        lines.push(`• ${t.rel}: ${t.label}${t.dateText ? ` — ${t.dateText}` : ""}`);
      }
    }
  }
  lines.push("— शिवराम पञ्चाङ्गम्");
  return lines.join("\n");
}

async function waitFontsBriefly() {
  if (!document.fonts || document.fonts.status === "loaded" || !document.fonts.ready) return;
  await Promise.race([
    document.fonts.ready.catch(() => {}),
    new Promise(r => setTimeout(r, 250))
  ]);
}

async function shareActiveYajmanDetail(scope) {
  if (activeDetailIdx < 0 || !yajmanList[activeDetailIdx]) return;
  const isTithiOnly = scope === "tithi";
  const btn = isTithiOnly ? detailShareTithiBtn : detailShareFullBtn;
  const origLabel = btn ? btn.textContent : "";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "तयार हुँदै...";
  }
  try {
    await waitFontsBriefly();
    const fullModel = buildYajmanExportModel(activeDetailIdx);
    if (!fullModel) return;
    if (isTithiOnly && !fullModel.tithis.length && !fullModel.panchangBlock) {
      alert("यो यजमानको तिथि विवरण भरिएको छैन।");
      return;
    }

    const exportModel = isTithiOnly ? { ...fullModel, groups: [], notes: "" } : fullModel;
    const safeName = (fullModel.name || "यजमान").replace(/[\\/:*?"<>|]/g, "_").trim() || "यजमान";
    const filename = isTithiOnly ? `${safeName}_तिथि.png` : `${safeName}_पूरा_विवरण.png`;
    const shareTitle = isTithiOnly ? `${fullModel.name} — तिथि जानकारी` : `${fullModel.name} — पूरा विवरण`;
    const shareText = buildYajmanShareText(fullModel, scope);

    const canvases = renderYajmanExportPages(exportModel, "image");
    const blob = await canvasToBlobAsync(canvases[0], "image/png");
    const file = (typeof File === "function") ? new File([blob], filename, { type: "image/png" }) : null;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      const canShareFile = !!(file && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] }));
      if (canShareFile) {
        try {
          await navigator.share({ title: shareTitle, text: shareText, files: [file] });
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
          // केही मोबाइल ब्राउजरले files + text सँगै नमान्ने हुँदा files मात्र प्रयास गर्ने
          try {
            await navigator.share({ title: shareTitle, files: [file] });
            return;
          } catch (err2) {
            if (err2 && err2.name === "AbortError") return;
          }
        }
      }
      try {
        await navigator.share({ title: shareTitle, text: shareText });
        return;
      } catch (err3) {
        if (err3 && err3.name === "AbortError") return;
      }
    }

    // डेस्कटप वा शेयर समर्थन नभएको ब्राउजरमा सुरक्षित विकल्प
    let copied = false;
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(shareText);
        copied = true;
      } catch (_) {}
    }
    triggerBlobDownload(blob, filename);
    alert(copied
      ? "यो ब्राउजरमा सिधा Share समर्थित नभएकाले इमेज (PNG) डाउनलोड गरियो र सन्देश क्लिपबोर्डमा कपी गरियो।"
      : "यो ब्राउजरमा सिधा Share समर्थित नभएकाले इमेज (PNG) डाउनलोड गरियो।");
  } catch (err) {
    alert("पठाउन सकिएन: " + (err && err.message ? err.message : "त्रुटि"));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = origLabel;
    }
  }
}

async function exportActiveYajmanDetail(format) {
  if (activeDetailIdx < 0 || !yajmanList[activeDetailIdx]) return;
  const btn = format === "pdf" ? detailExportPdfBtn : detailExportImgBtn;
  const origLabel = btn ? btn.textContent : "";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "बन्दैछ...";
  }
  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready.catch(() => {});
    }
    const model = buildYajmanExportModel(activeDetailIdx);
    if (!model) return;
    const safeName = (model.name || "यजमान").replace(/[\\/:*?"<>|]/g, "_").trim() || "यजमान";

    if (format === "image") {
      const canvases = renderYajmanExportPages(model, "image");
      const blob = await canvasToBlobAsync(canvases[0], "image/png");
      triggerBlobDownload(blob, `${safeName}_विवरण.png`);
    } else {
      const canvases = renderYajmanExportPages(model, "pdf");
      const jpegPages = [];
      for (const c of canvases) {
        const jBlob = await canvasToBlobAsync(c, "image/jpeg", 0.92);
        const buf = await jBlob.arrayBuffer();
        jpegPages.push({ bytes: new Uint8Array(buf), width: c.width, height: c.height });
      }
      const pdfBlob = buildPdfFromJpegs(jpegPages);
      triggerBlobDownload(pdfBlob, `${safeName}_विवरण.pdf`);
    }
  } catch (err) {
    alert("निर्यात गर्न सकिएन: " + (err && err.message ? err.message : "त्रुटि"));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = origLabel;
    }
  }
}

function relationOptionList() {
  if (FAM && Array.isArray(FAM.RELATION_OPTIONS) && FAM.RELATION_OPTIONS.length) return FAM.RELATION_OPTIONS;
  return ["पिता", "माता", "प्रपिता", "प्रमाता", "बृद्ध प्रपिता", "बृद्ध प्रमाता", "मातामह", "मातामही", "अन्य"];
}

function familyPrimaryOptions() {
  if (FAM && Array.isArray(FAM.FAMILY_RELATION_OPTIONS) && FAM.FAMILY_RELATION_OPTIONS.length) return FAM.FAMILY_RELATION_OPTIONS;
  return relationOptionList();
}

function familySpouseOptions() {
  const base = (FAM && Array.isArray(FAM.SPOUSE_RELATION_OPTIONS) && FAM.SPOUSE_RELATION_OPTIONS.length)
    ? FAM.SPOUSE_RELATION_OPTIONS
    : ["सपत्नी", "पति", "पत्नी"];
  const all = familyPrimaryOptions();
  return base.concat(all).filter((v, i, arr) => v && arr.indexOf(v) === i);
}

function relationOptionsHtml(selectedVal, options) {
  const list = (options || []).slice();
  const hasVal = selectedVal != null;
  const val = String(selectedVal || "").trim();
  if (val && !list.includes(val)) list.unshift(val);
  const effective = hasVal ? val : (list[0] || "");
  return `<option value=""${effective === "" ? " selected" : ""}></option>` +
    list.map(o => `<option value="${esc(o)}"${o === effective ? " selected" : ""}>${esc(o)}</option>`).join("");
}

function refreshGotraDatalist() {
  if (!gotraOptionsDatalist) return;
  const set = new Set();
  const add = v => { const s = String(v || "").trim(); if (s) set.add(s); };
  if (Array.isArray(yajmanList)) {
    yajmanList.forEach(e => {
      add(e["गोत्र१"]);
      add(e["गोत्र२"]);
      if (Array.isArray(e["पारिवारिक समूह"])) {
        e["पारिवारिक समूह"].forEach(g => { if (g) add(g.gotra); });
      }
    });
    if (FAM && FAM.getRelationRows) {
      yajmanList.forEach(e => FAM.getRelationRows(e).forEach(r => add(r.gotra)));
    }
  }
  if (Array.isArray(gotraList)) {
    gotraList.forEach(g => {
      const name = String((g && g["गोत्र"]) || "").trim();
      if (!name) return;
      add(name);
      add(`${name} गोत्र`);
    });
  }
  gotraOptionsDatalist.innerHTML = [...set]
    .sort((a, b) => a.localeCompare(b, "hi"))
    .map(v => `<option value="${esc(v)}"></option>`)
    .join("");
}

let lastTopGotra = "";

function pitriGotraInputEl() {
  if (!familyGroupsContainer) return null;
  const gid = getSelectedFormGender() === "महिला" ? "patiVansh" : "pitri";
  return familyGroupsContainer.querySelector(`.fg-edit-group[data-group-id="${gid}"] .fg-gotra-input`)
    || familyGroupsContainer.querySelector('.fg-edit-group[data-group-id="pitri"] .fg-gotra-input');
}

function syncPitriGotraFromTop() {
  const p = pitriGotraInputEl();
  if (!p) return;
  const curTop = (fGotra1.value || "").trim();
  const pv = (p.value || "").trim();
  const formattedOld = (FAM && FAM.formatGotra) ? FAM.formatGotra(lastTopGotra) : lastTopGotra;
  if (pv === "" || pv === lastTopGotra || pv === formattedOld) {
    p.value = curTop;
  }
  lastTopGotra = curTop;
}

function relationNeedsSpouseBox(rel) {
  if (FAM && typeof FAM.relationNeedsSpouse === "function") return FAM.relationNeedsSpouse(rel);
  return /^(?:स्वसुर|ससुर|श्वसुर|प्रश्वसुर|प्र\s*स्वसुर|प्रस्वसुर|प्र\s*ससुर|प्रससुर|बृद्ध\s*प्रश्वसुर|बृद्ध\s*स्वसुर|बृद्ध\s*ससुर|बृ\s*प्रस्वसुर|बृप्रस्वसुर|बृ\s*प्रससुर|बृप्रससुर)$/u.test(String(rel || "").trim());
}

function familyRowLeftPlaceholder(rel) {
  const r = String(rel || "").trim();
  if (r === "पति") return "पतिको नाम";
  if (relationNeedsSpouseBox(r)) return "स्वसुरको नाम";
  return "";
}

function familyRightCellHtml(relation, name, placeholder) {
  const ph = placeholder ? ` placeholder="${esc(placeholder)}"` : "";
  const relVal = relation != null ? relation : "";
  return `<div class="fg-cell fg-cell-right">
      <select class="fg-rel fg-spouse-rel" aria-label="दायाँ नाता">${relationOptionsHtml(relVal, familySpouseOptions())}</select>
      <input type="text" class="fg-name fg-right-name" value="${esc(name || "")}"${ph} autocomplete="off">
    </div>`;
}

function syncFamilyRowSpouseBox(groupId, rowEl) {
  if (groupId !== "other" || !rowEl) return;
  const leftSel = rowEl.querySelector(".fg-rel");
  if (!leftSel) return;
  const rel = leftSel.value;
  let rightCell = rowEl.querySelector(".fg-cell-right");
  if (!rightCell) {
    const holder = document.createElement("div");
    holder.innerHTML = familyRightCellHtml("", "", "नाम");
    rightCell = holder.firstElementChild;
    const actions = rowEl.querySelector(".fg-row-actions");
    if (actions) rowEl.insertBefore(rightCell, actions);
    else rowEl.appendChild(rightCell);
    rowEl.classList.remove("no-right");
    rowEl.classList.add("has-right");
  }
  const leftNameIn = rowEl.querySelector(".fg-left-name");
  if (leftNameIn) {
    const ph = familyRowLeftPlaceholder(rel);
    if (ph) leftNameIn.setAttribute("placeholder", ph);
    else leftNameIn.removeAttribute("placeholder");
  }
}

function createFamilyRowEl(groupId, rowData) {
  const gender = getSelectedFormGender();
  const def = (FAM && typeof FAM.familyDefById === "function")
    ? FAM.familyDefById(groupId, gender)
    : (FAM && Array.isArray(FAM.FAMILY_GROUP_DEFS) ? FAM.FAMILY_GROUP_DEFS.find(d => d.id === groupId) : null);
  const isOtherGroup = groupId === "other";
  const slot = Number.isInteger(rowData.slot) ? rowData.slot : 0;
  const baseDef = def && def.rows[slot] ? def.rows[slot] : null;
  const leftRel = rowData.left ? (rowData.left.relation || "") : "";
  const needsSpouseBox = isOtherGroup && relationNeedsSpouseBox(leftRel);
  const hasRight = !!(rowData.right) || needsSpouseBox;
  const canPlus = !!(baseDef && baseDef.plus);
  const canRemove = !!rowData.added;
  const actionsHtml = `${canPlus ? `<button type="button" class="fg-plus" title="थप्नुहोस्" aria-label="थप्नुहोस्">+</button>` : ""}${canRemove ? `<button type="button" class="fg-remove" title="हटाउनुहोस्" aria-label="हटाउनुहोस्">✕</button>` : ""}`;
  const rightRel = rowData.right ? (rowData.right.relation != null ? rowData.right.relation : "") : "";
  const rightName = (rowData.right && rowData.right.name) || "";
  const leftPh = isOtherGroup ? familyRowLeftPlaceholder(leftRel) : "";
  const rightPh = isOtherGroup ? "नाम" : "";
  const rowEl = document.createElement("div");
  rowEl.className = `fg-edit-row ${hasRight ? "has-right" : "no-right"}${actionsHtml ? " has-actions" : ""}`;
  rowEl.dataset.slot = String(slot);
  if (canRemove) rowEl.dataset.added = "1";
  rowEl.innerHTML = `
    <div class="fg-cell">
      <select class="fg-rel" aria-label="नाता">${relationOptionsHtml(leftRel, familyPrimaryOptions())}</select>
      <input type="text" class="fg-name fg-left-name" value="${esc((rowData.left && rowData.left.name) || "")}"${leftPh ? ` placeholder="${esc(leftPh)}"` : ""} autocomplete="off">
    </div>
    ${hasRight ? familyRightCellHtml(rightRel, rightName, rightPh) : ""}
    ${actionsHtml ? `<div class="fg-row-actions">${actionsHtml}</div>` : ""}
  `;
  const leftRelSel = rowEl.querySelector(".fg-rel");
  if (leftRelSel && isOtherGroup) {
    leftRelSel.addEventListener("change", () => syncFamilyRowSpouseBox(groupId, rowEl));
  }
  const plusBtn = rowEl.querySelector(".fg-plus");
  if (plusBtn) {
    plusBtn.addEventListener("click", () => {
      const curLeft = rowEl.querySelector(".fg-rel") ? rowEl.querySelector(".fg-rel").value : "";
      const curRightCell = rowEl.querySelector(".fg-cell-right");
      const curRightSel = curRightCell ? curRightCell.querySelector(".fg-spouse-rel") : null;
      const rightRelNow = curRightSel ? curRightSel.value : "";
      const newRow = {
        slot,
        added: true,
        left: { relation: curLeft, name: "" },
        right: curRightCell ? { relation: rightRelNow, name: "" } : null
      };
      const newEl = createFamilyRowEl(groupId, newRow);
      rowEl.parentNode.insertBefore(newEl, rowEl.nextSibling);
      const nameInput = newEl.querySelector(".fg-left-name");
      if (nameInput) nameInput.focus();
    });
  }
  const rmBtn = rowEl.querySelector(".fg-remove");
  if (rmBtn) rmBtn.addEventListener("click", () => rowEl.remove());
  return rowEl;
}

function renderFamilyGroupsEditor(groups) {
  if (!familyGroupsContainer) return;
  familyGroupsContainer.innerHTML = "";
  for (const g of (groups || [])) {
    const filledCount = (g.rows || []).reduce((sum, r) => {
      const hasL = r && r.left && String(r.left.name || "").trim() !== "";
      const hasR = r && r.right && String(r.right.name || "").trim() !== "";
      return sum + (hasL ? 1 : 0) + (hasR ? 1 : 0);
    }, 0);
    const hasGotra = String(g.gotra || "").trim() !== "";
    const startExpanded = g.id === "patiVansh" || g.id === "pitri" || g.id === "matri" || filledCount > 0 || hasGotra;

    const groupEl = document.createElement("section");
    groupEl.className = "fg-edit-group" + (startExpanded ? "" : " is-collapsed");
    groupEl.dataset.groupId = g.id;
    groupEl.innerHTML = `
      <div class="fg-edit-head">
        <button type="button" class="fg-toggle-btn" aria-expanded="${startExpanded ? "true" : "false"}">
          <span class="fg-toggle-caret" aria-hidden="true">${startExpanded ? "▾" : "▸"}</span>
          <span class="fg-edit-title">${esc(g.title || "पारिवारिक समूह")}</span>
          <span class="fg-count-pill">${dig(filledCount)}</span>
        </button>
        <label class="fg-gotra-field">
          <span class="fg-gotra-label">गोत्र</span>
          <input type="text" class="fg-gotra-input" list="gotraOptions" value="${esc(g.gotra || "")}" autocomplete="off">
        </label>
      </div>
      <div class="fg-edit-rows"></div>
    `;
    groupEl.setAttribute("aria-label", g.title || "पारिवारिक समूह");
    const toggleBtn = groupEl.querySelector(".fg-toggle-btn");
    const caretEl = groupEl.querySelector(".fg-toggle-caret");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        const collapsed = groupEl.classList.toggle("is-collapsed");
        toggleBtn.setAttribute("aria-expanded", collapsed ? "false" : "true");
        if (caretEl) caretEl.textContent = collapsed ? "▸" : "▾";
      });
    }
    const rowsWrap = groupEl.querySelector(".fg-edit-rows");
    for (const r of (g.rows || [])) {
      rowsElAppend(rowsWrap, createFamilyRowEl(g.id, r));
    }
    familyGroupsContainer.appendChild(groupEl);
  }
}

function rowsElAppend(container, el) {
  if (container && el) container.appendChild(el);
}

function fillFamilyGroups(entry) {
  if (!familyGroupsContainer) return;
  familyGroupsContainer.innerHTML = "";
  const groups = (FAM && FAM.buildFamilyFormGroups) ? FAM.buildFamilyFormGroups(entry || {}) : [];
  renderFamilyGroupsEditor(groups);
  const p = pitriGotraInputEl();
  if (p) p.value = p.value || "";
  lastTopGotra = (fGotra1.value || "").trim();
  if (p && p.value.trim() !== "" && p.value.trim() !== lastTopGotra) {
    // पहिले नै फरक गोत्र भएको डेटा हो भने स्वतः नबदल्ने
  }
}

function collectFamilyGroups() {
  const groups = [];
  if (!familyGroupsContainer) return groups;
  const cleanVal = v => String(v == null ? "" : v).replace(/\s+/g, " ").trim();
  const cleanName = v => (FAM && FAM.parseNameSequence) ? FAM.parseNameSequence(v, { sep: ", " }) : cleanVal(v);
  familyGroupsContainer.querySelectorAll(".fg-edit-group").forEach(groupEl => {
    const id = groupEl.dataset.groupId || "";
    const gotraIn = groupEl.querySelector(".fg-gotra-input");
    const gotra = cleanVal(gotraIn ? gotraIn.value : "");
    const rows = [];
    groupEl.querySelectorAll(".fg-edit-row").forEach(rowEl => {
      const slot = Number(rowEl.dataset.slot) || 0;
      const relSel = rowEl.querySelector(".fg-rel");
      const spouseSel = rowEl.querySelector(".fg-spouse-rel");
      const leftNameIn = rowEl.querySelector(".fg-left-name");
      const rightNameIn = rowEl.querySelector(".fg-right-name");
      const row = {
        slot,
        added: rowEl.dataset.added === "1",
        left: {
          relation: cleanVal(relSel ? relSel.value : ""),
          name: cleanName(leftNameIn ? leftNameIn.value : "")
        }
      };
      if (spouseSel) {
        row.right = {
          relation: cleanVal(spouseSel.value),
          name: cleanName(rightNameIn ? rightNameIn.value : "")
        };
      }
      rows.push(row);
    });
    groups.push({ id, gotra, rows });
  });
  return groups;
}

function tithiRelationGroups() {
  if (FAM && Array.isArray(FAM.TITHI_RELATION_GROUPS)) return FAM.TITHI_RELATION_GROUPS;
  return [{ label: "तिथि", options: ["पिता तिथि", "माता तिथि", "पति तिथि", "पत्नी तिथि", "पितामह तिथि", "पितामही तिथि", "अन्य"] }];
}

function allTithiRelations() {
  return tithiRelationGroups().reduce((all, group) => all.concat(group.options), []);
}

function tithiRelOptionsHtml(relVal) {
  const groups = tithiRelationGroups();
  const all = allTithiRelations();
  const effective = relVal || "पिता तिथि";
  const selected = all.includes(effective) ? effective : "अन्य";
  return groups.map(group => `<optgroup label="${esc(group.label)}">${group.options.map(r => `<option value="${esc(r)}"${r === selected ? " selected" : ""}>${esc(r)}</option>`).join("")}</optgroup>`).join("");
}

function tithiMonthOptionsHtml(selectedIdx) {
  const sel = Number.isInteger(selectedIdx) && selectedIdx >= 0 ? selectedIdx : null;
  return `<option value="">महिना</option>` + P.LUNAR_MONTH
    .map((m, i) => `<option value="${i}"${sel === i ? " selected" : ""}>${esc(m)}</option>`)
    .join("");
}

function tithiPakshaOptionsHtml(selectedP) {
  return `<option value="">पक्ष</option>` +
    `<option value="S"${selectedP === "S" ? " selected" : ""}>शुक्ल</option>` +
    `<option value="K"${selectedP === "K" ? " selected" : ""}>कृष्ण</option>`;
}

function tithiDayOptionsHtml(paksha, selectedNo) {
  let list = P.TITHI.slice(0, 14).map((t, i) => [i + 1, t]);
  if (paksha === "S") list.push([15, "पूर्णिमा"]);
  else if (paksha === "K") list.push([30, "औंसी"]);
  else list.push([15, "पूर्णिमा"], [30, "औंसी"]);
  let sel = selectedNo ? Number(selectedNo) : null;
  if (sel === 15 && paksha === "K") sel = 30;
  if (sel === 30 && paksha === "S") sel = 15;
  return `<option value="">तिथि</option>` + list
    .map(([no, nm]) => `<option value="${no}"${sel === no ? " selected" : ""}>${esc(nm)}</option>`)
    .join("");
}

function tithiOtherRelationOptionsHtml(relVal) {
  const groups = tithiRelationGroups();
  const val = canonicalTithiRelationLabel(relVal);
  const available = allTithiRelations().filter(r => r !== "पिता तिथि" && r !== "माता तिथि");
  let selected = "";
  let custom = "";
  if (val) {
    if (val === "अन्य") selected = "अन्य";
    else if (available.includes(val)) selected = val;
    else { selected = "अन्य"; custom = val; }
  }
  const html = `<option value="">नाता छान्नुहोस्</option>` + groups.map(group => {
    const opts = group.options.filter(o => o !== "पिता तिथि" && o !== "माता तिथि");
    if (!opts.length) return "";
    return `<optgroup label="${esc(group.label)}">${opts
      .map(r => `<option value="${esc(r)}"${r === selected ? " selected" : ""}>${esc(r)}</option>`)
      .join("")}</optgroup>`;
  }).join("");
  return { html, selected, custom };
}

function createTithiEditorCard(kind, title, rawVal, relVal) {
  const row = document.createElement("div");
  row.className = `tithi-edit-row tithi-fixed-row tithi-kind-${kind}${kind === "other" ? " tithi-other-row" : ""}`;
  row.dataset.tithiKind = kind;
  const raw = String(rawVal || "").trim();
  const parsed = P.parseTithiText(raw);
  if (raw && !parsed.ok) row.dataset.rawFallback = raw;
  const mVal = parsed.ok && Number.isInteger(parsed.lunarIdx) ? parsed.lunarIdx : null;
  const pVal = parsed.ok ? (parsed.isShukla ? "S" : "K") : "";
  const tVal = parsed.ok ? parsed.dispNo : null;

  let relFieldsHtml = "";
  if (kind === "other") {
    const relOpts = tithiOtherRelationOptionsHtml(relVal);
    const showCustom = relOpts.selected === "अन्य" || !!relOpts.custom;
    relFieldsHtml = `
      <label class="tr-field tr-rel-field">
        <span class="tr-field-label">नाता</span>
        <select class="tr-rel" aria-label="नाता">${relOpts.html}</select>
      </label>
      <label class="tr-field tr-rel-custom-field"${showCustom ? "" : " hidden"}>
        <span class="tr-field-label">नाता लेख्नुहोस्</span>
        <input type="text" class="tr-rel-custom" value="${esc(relOpts.custom)}" placeholder="नाता लेख्नुहोस्" aria-label="अन्य नाता" autocomplete="off">
      </label>`;
  }

  row.innerHTML = `
    <div class="tr-fixed-title">${esc(kind === "other" ? "अन्य" : title)}</div>
    <div class="tr-tithi-fields">
      ${relFieldsHtml}
      <label class="tr-field">
        <span class="tr-field-label">महिना</span>
        <select class="tr-m" aria-label="महिना">${tithiMonthOptionsHtml(mVal)}</select>
      </label>
      <label class="tr-field">
        <span class="tr-field-label">पक्ष</span>
        <select class="tr-p" aria-label="पक्ष">${tithiPakshaOptionsHtml(pVal)}</select>
      </label>
      <label class="tr-field">
        <span class="tr-field-label">तिथि</span>
        <select class="tr-t" aria-label="तिथि">${tithiDayOptionsHtml(pVal, tVal)}</select>
      </label>
      ${kind === "other" ? `<button type="button" class="btn-mini tr-rm" title="हटाउनुहोस्" aria-label="यो अन्य तिथि हटाउनुहोस्">✕</button>` : ""}
    </div>
  `;

  const pSel = row.querySelector(".tr-p");
  const tSel = row.querySelector(".tr-t");
  const relSel = row.querySelector(".tr-rel");
  const relCustomField = row.querySelector(".tr-rel-custom-field");
  const relCustomIn = row.querySelector(".tr-rel-custom");
  if (pSel && tSel) {
    pSel.addEventListener("change", () => {
      const prev = tSel.value;
      tSel.innerHTML = tithiDayOptionsHtml(pSel.value, prev);
    });
  }
  if (relSel && relCustomIn && relCustomField) {
    relSel.addEventListener("change", () => {
      const isOther = relSel.value === "अन्य";
      relCustomField.hidden = !isOther;
      if (isOther) relCustomIn.focus();
    });
  }
  const rmBtn = row.querySelector(".tr-rm");
  if (rmBtn) rmBtn.addEventListener("click", () => row.remove());
  tithiRowsContainer.appendChild(row);
  return row;
}

function addFixedTithiEditorRow(kind, title, rawVal) {
  return createTithiEditorCard(kind, title, rawVal, "");
}

function addOtherTithiEditorRow(label, rawVal) {
  return createTithiEditorCard("other", "अन्य", rawVal, label);
}

function fillTithiEditor(entry) {
  tithiRowsContainer.innerHTML = "";
  if (!entry) {
    addFixedTithiEditorRow("pita", "पिता तिथि", "");
    addFixedTithiEditorRow("mata", "माता तिथि", "");
    addOtherTithiEditorRow("", "");
    return;
  }
  let pitaRaw = entry["पिता तिथि"] ? String(entry["पिता तिथि"]).trim() : "";
  const mataRaw = entry["माता तिथि"] ? String(entry["माता तिथि"]).trim() : "";
  const extras = [];
  if (pitaRaw && /पति/.test(pitaRaw)) {
    extras.push({ label: "पति तिथि", tithi: pitaRaw });
    pitaRaw = "";
  }
  if (Array.isArray(entry["अतिरिक्त तिथिहरू"])) {
    for (const ex of entry["अतिरिक्त तिथिहरू"]) {
      if (!ex) continue;
      const rawLabel = String(ex.label == null ? "" : ex.label).trim();
      const label = rawLabel ? (canonicalTithiRelationLabel(rawLabel) || rawLabel) : "";
      const tithi = String(ex.tithi || "").trim();
      if (!rawLabel && !tithi) continue;
      extras.push({ label, tithi });
    }
  }
  addFixedTithiEditorRow("pita", "पिता तिथि", pitaRaw);
  addFixedTithiEditorRow("mata", "माता तिथि", mataRaw);
  if (!extras.length) extras.push({ label: "", tithi: "" });
  for (const ex of extras) addOtherTithiEditorRow(ex.label, ex.tithi);
}

function tithiRawFromRow(row) {
  const mSel = row.querySelector(".tr-m");
  const pSel = row.querySelector(".tr-p");
  const tSel = row.querySelector(".tr-t");
  const m = mSel ? mSel.value : "";
  const p = pSel ? pSel.value : "";
  let tNo = tSel && tSel.value !== "" ? +tSel.value : null;
  if (m === "" || !p || !tNo) return "";
  if (p === "K" && tNo === 15) tNo = 30;
  if (p === "S" && tNo === 30) tNo = 15;
  const mName = P.LUNAR_MONTH[+m];
  const pName = p === "S" ? "शुक्ल" : "कृष्ण";
  const tName = tNo === 30 ? "औंसी" : (tNo === 15 ? "पूर्णिमा" : P.TITHI[tNo - 1]);
  return `${mName} ${pName} ${tName}`;
}

function tithiValueFromRow(row) {
  const built = tithiRawFromRow(row);
  if (built) return built;
  return row.dataset.rawFallback || "";
}

function collectTithiEditorData() {
  let pita = "";
  let mata = "";
  const extras = [];
  tithiRowsContainer.querySelectorAll(".tithi-edit-row").forEach(row => {
    const kind = row.dataset.tithiKind || "";
    const raw = tithiValueFromRow(row);
    if (kind === "pita") {
      if (!pita && raw) pita = raw;
      return;
    }
    if (kind === "mata") {
      if (!mata && raw) mata = raw;
      return;
    }
    if (kind !== "other" || !raw) return;
    const relSel = row.querySelector(".tr-rel");
    const customIn = row.querySelector(".tr-rel-custom");
    let label = relSel ? relSel.value.trim() : "";
    if (label === "अन्य" && customIn && customIn.value.trim()) {
      const custom = customIn.value.trim();
      label = canonicalTithiRelationLabel(custom) || custom;
    }
    if (!label) label = "अन्य";
    extras.push({ label, tithi: raw });
  });
  return { pita, mata, extras };
}


function getSelectedFormGender() {
  const checked = yajmanForm ? yajmanForm.querySelector('input[name="yajmanGender"]:checked') : null;
  return checked && checked.value === "महिला" ? "महिला" : "पुरुष";
}

function setSelectedFormGender(gender) {
  if (!yajmanForm) return;
  const val = gender === "महिला" ? "महिला" : "पुरुष";
  yajmanForm.querySelectorAll('input[name="yajmanGender"]').forEach(r => {
    r.checked = r.value === val;
  });
}

function handleFormGenderToggle() {
  if (!familyGroupsContainer || !FAM) return;
  const gender = getSelectedFormGender();
  const curGroups = collectFamilyGroups();
  const curById = new Map(curGroups.map(g => [g.id, g]));
  const defs = (typeof FAM.getGroupDefsForGender === "function")
    ? FAM.getGroupDefsForGender(gender)
    : (FAM.FAMILY_GROUP_DEFS || []);
  const topGotra = (fGotra1 && fGotra1.value.trim())
    ? ((FAM.formatGotra) ? FAM.formatGotra(fGotra1.value.trim()) : fGotra1.value.trim())
    : "";
  const nextGroups = defs.map(def => {
    const existing = curById.get(def.id);
    if (existing) {
      return {
        id: def.id,
        title: def.title,
        gotra: existing.gotra,
        rows: existing.rows
      };
    }
    const g = (def.defaultGotraKey === "गोत्र१") ? topGotra : "";
    return {
      id: def.id,
      title: def.title,
      gotra: g,
      rows: def.rows.map((r, i) => ({
        slot: i,
        added: false,
        left: { relation: r.left, name: "" },
        right: r.right != null ? { relation: r.right, name: "" } : null
      }))
    };
  });
  renderFamilyGroupsEditor(nextGroups);
}

function openYajmanModal(idx) {
  if (!editPinUnlocked) {
    requireEditPin(() => openYajmanModal(idx));
    return;
  }
  editIndexEl.value = String(idx);
  tithiRowsContainer.innerHTML = "";
  refreshGotraDatalist();
  if (idx >= 0 && yajmanList[idx]) {
    const e = yajmanList[idx];
    const gender = (FAM && FAM.inferEntryGender) ? FAM.inferEntryGender(e) : (e["लिङ्ग"] || "पुरुष");
    modalTitle.textContent = "यजमान विवरण सम्पादन";
    setSelectedFormGender(gender);
    if (fNotifEnabled) fNotifEnabled.checked = isEntryNotifEnabled(e);
    fName.value = e["नाम"] || "";
    fGotra1.value = e["गोत्र१"] || "";
    fMobile.value = e["मोबाईल नम्बर"] || "";
    fAddress.value = e["ठेगाना"] || "";
    fillFamilyGroups({ ...e, "लिङ्ग": gender });
    fAnya.value = e["अन्य"] || "";
    if (deleteModalBtn) deleteModalBtn.hidden = false;
  } else {
    modalTitle.textContent = "नयाँ यजमान थप्नुहोस्";
    yajmanForm.reset();
    editIndexEl.value = "-1";
    setSelectedFormGender("पुरुष");
    if (fNotifEnabled) fNotifEnabled.checked = true;
    if (fAddress) fAddress.value = "";
    fillFamilyGroups({ "लिङ्ग": "पुरुष" });
    if (deleteModalBtn) deleteModalBtn.hidden = true;
  }
  fillTithiEditor(idx >= 0 && yajmanList[idx] ? yajmanList[idx] : null);
  syncAppViewport();
  modalEl.hidden = false;
  document.body.classList.add("modal-open");
  const dialog = modalEl.querySelector(".modal-dialog");
  if (dialog) dialog.scrollTop = 0;
  const dialogBody = modalEl.querySelector(".modal-body");
  if (dialogBody) dialogBody.scrollTop = 0;
}

// संस्कृत नाता शब्दमा २ सेकेन्ड कर्सर राख्दा नेपाली अर्थ देखाउने (डिस्टर्ब नगरी, हटाउनासाथ गायब हुने)
let sanskritTipEl = null;
let sanskritTipTimer = null;
let sanskritTipTarget = null;
let sanskritLastPointer = "mouse";

function hideSanskritHoverTip() {
  if (sanskritTipTimer) {
    clearTimeout(sanskritTipTimer);
    sanskritTipTimer = null;
  }
  sanskritTipTarget = null;
  if (sanskritTipEl) sanskritTipEl.hidden = true;
}

function getSanskritRelationInfo(el) {
  if (!el) return null;
  let rel = "";
  if (el.tagName === "SELECT") rel = String(el.value || "").trim();
  else rel = String(el.textContent || "").trim();
  if (!rel) return null;
  const meaning = (FAM && typeof FAM.getNepaliMeaning === "function") ? FAM.getNepaliMeaning(rel) : "";
  if (!meaning) return null;
  return { rel, meaning };
}

function showSanskritHoverTipFor(el) {
  if (!el || !document.body || (modalEl && modalEl.hidden)) return;
  const info = getSanskritRelationInfo(el);
  if (!info) return;
  if (!sanskritTipEl) {
    sanskritTipEl = document.createElement("div");
    sanskritTipEl.id = "sanskritHoverTip";
    sanskritTipEl.className = "sanskrit-hover-tip";
    sanskritTipEl.setAttribute("role", "tooltip");
    sanskritTipEl.hidden = true;
    document.body.appendChild(sanskritTipEl);
  }
  sanskritTipEl.innerHTML = `<span class="sht-sa">${esc(info.rel)}</span> <span class="sht-ne">${esc(info.meaning)}</span>`;
  sanskritTipEl.style.left = "-9999px";
  sanskritTipEl.style.top = "-9999px";
  sanskritTipEl.hidden = false;

  const rect = el.getBoundingClientRect();
  const tipRect = sanskritTipEl.getBoundingClientRect();
  const pad = 8;
  let left = rect.left + (rect.width - tipRect.width) / 2;
  left = Math.max(pad, Math.min(window.innerWidth - tipRect.width - pad, left));
  let top = rect.top - tipRect.height - 7;
  if (top < pad) top = Math.min(window.innerHeight - tipRect.height - pad, rect.bottom + 7);
  sanskritTipEl.style.left = `${Math.round(left)}px`;
  sanskritTipEl.style.top = `${Math.round(top)}px`;
}

if (typeof document !== "undefined" && yajmanForm) {
  document.addEventListener("pointermove", e => {
    if (e && e.pointerType) sanskritLastPointer = e.pointerType;
  }, true);
  yajmanForm.addEventListener("mouseover", e => {
    if (sanskritLastPointer === "touch") return;
    const hit = e.target && e.target.closest ? e.target.closest(".fg-rel, .tr-rel, .tr-fixed-title") : null;
    if (!hit) return;
    if (sanskritTipTarget === hit) return;
    hideSanskritHoverTip();
    if (!getSanskritRelationInfo(hit)) return;
    sanskritTipTarget = hit;
    sanskritTipTimer = setTimeout(() => {
      sanskritTipTimer = null;
      if (sanskritTipTarget === hit) showSanskritHoverTipFor(hit);
    }, 2000);
  });
  yajmanForm.addEventListener("mouseout", e => {
    if (!sanskritTipTarget) return;
    const to = e.relatedTarget;
    if (to && (sanskritTipTarget === to || sanskritTipTarget.contains(to))) return;
    hideSanskritHoverTip();
  });
  yajmanForm.addEventListener("mousedown", hideSanskritHoverTip, true);
  yajmanForm.addEventListener("change", hideSanskritHoverTip, true);
  yajmanForm.addEventListener("keydown", hideSanskritHoverTip, true);
  if (modalEl) modalEl.addEventListener("scroll", hideSanskritHoverTip, true);
  const dlgBody = modalEl ? modalEl.querySelector(".modal-body") : null;
  if (dlgBody) dlgBody.addEventListener("scroll", hideSanskritHoverTip, true);
}

function closeYajmanModal() {
  hideSanskritHoverTip();
  modalEl.hidden = true;
  document.body.classList.remove("modal-open");
}

function exportYajmanJson() {
  if (typeof Blob === "undefined" || typeof URL === "undefined") return;
  const blob = new Blob([JSON.stringify(yajmanList, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "yajman_entries.json";
  a.click();
  URL.revokeObjectURL(a.href);
}

// ================== ३. गोत्रावली खण्ड (Gotrawali) ==================
const GOTRA_STORAGE_KEY = "patro_gotra_v1";
let gotraList = [];
let gotraState = {
  searchGotra: "",
  searchThar: "",
  selectedIdx: -1,
  editIdx: -1,
  inputGotra: "",
  inputThar: ""
};

function loadGotras() {
  try {
    if (typeof localStorage !== "undefined") {
      const saved = localStorage.getItem(GOTRA_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    }
  } catch (_) {}
  return Array.isArray(window.INITIAL_GOTRA_ENTRIES)
    ? JSON.parse(JSON.stringify(window.INITIAL_GOTRA_ENTRIES))
    : [];
}

function saveGotras() {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(GOTRA_STORAGE_KEY, JSON.stringify(gotraList));
    }
  } catch (_) {}
  updateHubBadges();
  pushCloudSync();
}

function highlightText(text, query) {
  const safe = esc(text);
  const q = query.trim();
  if (!q) return safe;
  const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return safe.replace(new RegExp(`(${escapedQ})`, "gi"), `<mark class="hl">$1</mark>`);
}

function countYajmansForGotra(gotraName) {
  const tokens = gotraName.split(/[,/]/).map(s => s.trim().toLowerCase()).filter(Boolean);
  if (!tokens.length) return 0;
  let count = 0;
  for (const y of yajmanList) {
    const g1 = (y["गोत्र१"] || "").toLowerCase();
    if (tokens.some(t => g1.includes(t))) count++;
  }
  return count;
}

function renderGotrawaliTab() {
  updateHubBadges();

  const isEditing = gotraState.editIdx >= 0;

  gotrawaliRoot.innerHTML = `<div class="yj-wrap">
    <form id="gotraForm" class="gotra-form-card">
      <div class="gotra-form-grid">
        <label>गोत्र:
          <input type="text" id="gInputGotra" required value="${esc(gotraState.inputGotra)}" placeholder="गोत्र (उदा: अंगिरस)">
        </label>
        <label>थर:
          <input type="text" id="gInputThar" value="${esc(gotraState.inputThar)}" placeholder="थर (उदा: जोशी, सेढाई, शौनक)">
        </label>
      </div>
      <div class="gotra-form-actions">
        <button type="submit" class="btn-save-green">${isEditing ? "अपडेट गर्नुहोस्" : "सेभ गर्नुहोस्"}</button>
        ${isEditing ? `<button type="button" id="gCancelEditBtn" class="btn-ghost">रद्द गर्नुहोस्</button>` : ""}
      </div>
    </form>

    <div class="gotra-search-row">
      <label>गोत्र खोज्नुहोस्:
        <input type="search" id="gSearchGotra" value="${esc(gotraState.searchGotra)}" placeholder="गोत्र खोज्नुहोस्">
      </label>
      <label>थर खोज्नुहोस्:
        <input type="search" id="gSearchThar" value="${esc(gotraState.searchThar)}" placeholder="थर खोज्नुहोस्">
      </label>
      <div class="gotra-io-actions">
        <button type="button" id="gImportBtn" class="btn-secondary">JSON आयात</button>
        <button type="button" id="gExportBtn" class="btn-ghost">JSON निर्यात</button>
        <button type="button" id="gResetBtn" class="btn-ghost">डिफल्ट लोड</button>
      </div>
    </div>

    <div id="gotraCountMeta" class="rule-note" style="margin-bottom:8px"></div>

    <div class="notif-table-wrap">
      <table class="yj-table">
        <thead>
          <tr>
            <th style="width:54px">क्र.सं.</th>
            <th style="width:230px">गोत्र</th>
            <th>थर</th>
            <th style="width:110px">यजमान</th>
            <th style="width:165px">कार्य</th>
          </tr>
        </thead>
        <tbody id="gotraTableBody"></tbody>
      </table>
    </div>
  </div>`;

  const tbodyEl = document.getElementById("gotraTableBody");
  const countMetaEl = document.getElementById("gotraCountMeta");

  function renderGotraRows() {
    const curG = gotraState.searchGotra.trim().toLowerCase();
    const curT = gotraState.searchThar.trim().toLowerCase();
    const filtered = gotraList
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        const g = (item["गोत्र"] || "").toLowerCase();
        const t = (item["थर"] || "").toLowerCase();
        return (!curG || g.includes(curG)) && (!curT || t.includes(curT));
      });

    if (countMetaEl) {
      countMetaEl.textContent = `कुल गोत्र: ${dig(gotraList.length)} · देखिएको सूची: ${dig(filtered.length)} · जम्मा यजमान: ${dig(yajmanList.length)}`;
    }

    tbodyEl.innerHTML = filtered.length
      ? filtered.map(({ item, idx }, rowNo) => {
          const yCount = countYajmansForGotra(item["गोत्र"] || "");
          const firstToken = (item["गोत्र"] || "").split(/[,/]/)[0].trim();
          const isSel = idx === gotraState.selectedIdx;
          return `<tr data-gidx="${idx}" class="js-gotra-row${isSel ? " selected-row" : ""}">
            <td data-label="क्र.सं.">${dig(rowNo + 1)}</td>
            <td data-label="गोत्र"><strong>${highlightText(item["गोत्र"] || "", gotraState.searchGotra)}</strong></td>
            <td data-label="थर">${highlightText(item["थर"] || "", gotraState.searchThar)}</td>
            <td data-label="यजमान">${yCount > 0
              ? `<button type="button" class="thar-chip-link js-gotra-yajman" data-gotra="${esc(firstToken)}">${dig(yCount)} यजमान</button>`
              : `<span class="rule-note">०</span>`}
            </td>
            <td data-label="कार्य">
              <button type="button" class="btn-mini js-g-edit" data-idx="${idx}">सम्पादन</button>
              <button type="button" class="btn-mini btn-danger js-g-del" data-idx="${idx}">हटाउनुहोस्</button>
            </td>
          </tr>`;
        }).join("")
      : `<tr><td colspan="5" style="text-align:center;padding:18px">खोज अनुसार गोत्र वा थर भेटिएन।</td></tr>`;
  }

  renderGotraRows();

  const gInG = document.getElementById("gInputGotra");
  const gInT = document.getElementById("gInputThar");
  gInG.addEventListener("input", e => { gotraState.inputGotra = e.target.value; });
  gInT.addEventListener("input", e => { gotraState.inputThar = e.target.value; });

  document.getElementById("gotraForm").addEventListener("submit", e => {
    e.preventDefault();
    const gVal = gInG.value.trim();
    const tVal = gInT.value.trim();
    if (!gVal) return;
    requireEditPin(() => {
      if (gotraState.editIdx >= 0 && gotraList[gotraState.editIdx]) {
        gotraList[gotraState.editIdx] = { "गोत्र": gVal, "थर": tVal };
        gotraState.editIdx = -1;
      } else {
        gotraList.push({ "गोत्र": gVal, "थर": tVal });
      }
      gotraState.inputGotra = "";
      gotraState.inputThar = "";
      saveGotras();
      renderGotrawaliTab();
    });
  });

  const cancelBtn = document.getElementById("gCancelEditBtn");
  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      gotraState.editIdx = -1;
      gotraState.inputGotra = "";
      gotraState.inputThar = "";
      renderGotrawaliTab();
    });
  }

  let gSearchTimer = null;
  const onGotraSearch = () => {
    clearTimeout(gSearchTimer);
    gSearchTimer = setTimeout(renderGotraRows, 120);
  };
  document.getElementById("gSearchGotra").addEventListener("input", e => {
    gotraState.searchGotra = e.target.value;
    onGotraSearch();
  });
  document.getElementById("gSearchThar").addEventListener("input", e => {
    gotraState.searchThar = e.target.value;
    onGotraSearch();
  });

  document.getElementById("gImportBtn").addEventListener("click", () => requireEditPin(() => gotraImportInput.click()));
  document.getElementById("gExportBtn").addEventListener("click", () => {
    if (typeof Blob === "undefined" || typeof URL === "undefined") return;
    const blob = new Blob([JSON.stringify(gotraList, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "gotra_data.json";
    a.click();
    URL.revokeObjectURL(a.href);
  });
  document.getElementById("gResetBtn").addEventListener("click", () => {
    requireEditPin(() => {
      if (!confirm("के तपाईं डिफल्ट गोत्रावली पुनः लोड गर्न चाहनुहुन्छ? हाल गरिएका परिवर्तनहरू हट्नेछन्।")) return;
      if (Array.isArray(window.INITIAL_GOTRA_ENTRIES)) {
        gotraList = JSON.parse(JSON.stringify(window.INITIAL_GOTRA_ENTRIES));
        gotraState.selectedIdx = -1;
        gotraState.editIdx = -1;
        saveGotras();
        renderGotrawaliTab();
      }
    });
  });

  const startEditGotra = idx => {
    if (!gotraList[idx]) return;
    requireEditPin(() => {
      gotraState.editIdx = idx;
      gotraState.selectedIdx = idx;
      gotraState.inputGotra = gotraList[idx]["गोत्र"] || "";
      gotraState.inputThar = gotraList[idx]["थर"] || "";
      renderGotrawaliTab();
      const el = document.getElementById("gInputGotra");
      if (el) el.focus();
    });
  };
  const deleteGotra = idx => {
    if (!gotraList[idx]) return;
    requireEditPin(() => {
      const gName = gotraList[idx]["गोत्र"] || "यो गोत्र";
      if (!confirm(`के तपाईं "${gName}" लाई गोत्रावलीबाट हटाउन चाहनुहुन्छ?`)) return;
      gotraList.splice(idx, 1);
      if (gotraState.selectedIdx === idx) gotraState.selectedIdx = -1;
      if (gotraState.editIdx === idx) { gotraState.editIdx = -1; gotraState.inputGotra = ""; gotraState.inputThar = ""; }
      saveGotras();
      renderGotrawaliTab();
    });
  };

  tbodyEl.addEventListener("click", e => {
    const editBtn = e.target.closest(".js-g-edit");
    if (editBtn) { startEditGotra(+editBtn.dataset.idx); return; }
    const delBtn = e.target.closest(".js-g-del");
    if (delBtn) { deleteGotra(+delBtn.dataset.idx); return; }
    const yBtn = e.target.closest(".js-gotra-yajman");
    if (yBtn) {
      yajmanState.subtab = "all";
      yajmanState.gotra = yBtn.dataset.gotra;
      switchTab("yajman");
      return;
    }
    if (e.target.closest("button")) return;
    const tr = e.target.closest(".js-gotra-row");
    if (!tr) return;
    gotraState.selectedIdx = +tr.dataset.gidx;
    tbodyEl.querySelectorAll(".js-gotra-row.selected-row").forEach(r => r.classList.remove("selected-row"));
    tr.classList.add("selected-row");
  });
}

// ================== ४. कर्मकाण्ड खण्ड ==================
const SRADDHA_PAGE_KEY = "patro_sraddha_page_v1";
let sraddhaBookPages = null;
let sraddhaBookMode = "single"; // "single" | "scroll"
let sraddhaBookIndex = (() => {
  try {
    const v = parseInt(localStorage.getItem(SRADDHA_PAGE_KEY) || "0", 10);
    return Number.isFinite(v) && v >= 0 ? v : 0;
  } catch (_) { return 0; }
})();

const FALLBACK_SRADDHA_PAGES = Array.from({ length: 92 }, (_, i) =>
  `Saraddha%20Kitab%20Images/${encodeURIComponent(`CamScanner 10-06-2024 08.43_${i + 1}.jpg`)}`
);

async function fetchSraddhaBookPages() {
  if (Array.isArray(sraddhaBookPages)) return sraddhaBookPages;
  try {
    const res = await fetch("/api/sraddha-book");
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.pages) && data.pages.length) {
        sraddhaBookPages = data.pages;
        return sraddhaBookPages;
      }
    }
  } catch (_) {}
  sraddhaBookPages = FALLBACK_SRADDHA_PAGES;
  return sraddhaBookPages;
}

function closeSraddhaBook() {
  const el = document.getElementById("sraddhaBookModal");
  if (el) el.hidden = true;
  document.body.classList.remove("modal-open");
}

async function openSraddhaBook() {
  let modal = document.getElementById("sraddhaBookModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "sraddhaBookModal";
    modal.className = "modal-backdrop detail-backdrop";
    modal.hidden = true;
    modal.innerHTML = `
      <div class="detail-sheet sraddha-book-sheet" role="dialog" aria-modal="true" aria-label="सराद किताब">
        <div class="detail-topbar sraddha-book-topbar">
          <button type="button" id="closeSraddhaBookBtn" class="btn-ghost detail-back-btn">← फिर्ता</button>
          <strong class="sraddha-book-title">📖 सराद किताब</strong>
          <div class="sraddha-book-controls">
            <button type="button" id="sbPrevBtn" class="btn-ghost">◀ अघिल्लो</button>
            <select id="sbPageSelect" class="sraddha-page-select" aria-label="पृष्ठ छान्नुहोस्"></select>
            <button type="button" id="sbNextBtn" class="btn-ghost">अर्को ▶</button>
            <button type="button" id="sbModeBtn" class="btn-edit-amber">सबै पृष्ठ</button>
          </div>
        </div>
        <div id="sraddhaBookBody" class="sraddha-book-body"></div>
      </div>`;
    document.body.appendChild(modal);

    document.getElementById("closeSraddhaBookBtn").addEventListener("click", closeSraddhaBook);
    modal.addEventListener("click", e => { if (e.target === modal) closeSraddhaBook(); });
    document.addEventListener("keydown", e => {
      if (modal.hidden) return;
      if (e.key === "Escape") closeSraddhaBook();
      else if (sraddhaBookMode === "single" && e.key === "ArrowLeft") stepSraddhaPage(-1);
      else if (sraddhaBookMode === "single" && e.key === "ArrowRight") stepSraddhaPage(1);
    });
    document.getElementById("sbPrevBtn").addEventListener("click", () => stepSraddhaPage(-1));
    document.getElementById("sbNextBtn").addEventListener("click", () => stepSraddhaPage(1));
    document.getElementById("sbPageSelect").addEventListener("change", e => {
      sraddhaBookIndex = Math.max(0, parseInt(e.target.value, 10) || 0);
      renderSraddhaBookView();
    });
    document.getElementById("sbModeBtn").addEventListener("click", () => {
      sraddhaBookMode = sraddhaBookMode === "single" ? "scroll" : "single";
      renderSraddhaBookView();
    });
  }

  modal.hidden = false;
  document.body.classList.add("modal-open");
  const bodyEl = document.getElementById("sraddhaBookBody");
  bodyEl.innerHTML = `<div class="placeholder-box">सराद किताब लोड हुँदैछ...</div>`;

  try {
    const pages = await fetchSraddhaBookPages();
    if (!pages.length) {
      bodyEl.innerHTML = `<div class="placeholder-box">सराद किताबका पृष्ठहरू भेटिएनन्।</div>`;
      return;
    }
    if (sraddhaBookIndex >= pages.length) sraddhaBookIndex = 0;
    const sel = document.getElementById("sbPageSelect");
    sel.innerHTML = pages.map((_, i) => `<option value="${i}">पृष्ठ ${dig(i + 1)} / ${dig(pages.length)}</option>`).join("");
    renderSraddhaBookView();
  } catch (err) {
    bodyEl.innerHTML = `<div class="placeholder-box">सराद किताब खोल्न सकिएन: ${esc(err && err.message ? err.message : "Error")}</div>`;
  }
}

function stepSraddhaPage(delta) {
  if (!Array.isArray(sraddhaBookPages) || !sraddhaBookPages.length) return;
  const nxt = sraddhaBookIndex + delta;
  if (nxt < 0 || nxt >= sraddhaBookPages.length) return;
  sraddhaBookIndex = nxt;
  renderSraddhaBookView();
}

function renderSraddhaBookView() {
  const pages = sraddhaBookPages || [];
  const bodyEl = document.getElementById("sraddhaBookBody");
  const sel = document.getElementById("sbPageSelect");
  const prevBtn = document.getElementById("sbPrevBtn");
  const nextBtn = document.getElementById("sbNextBtn");
  const modeBtn = document.getElementById("sbModeBtn");
  const sheet = document.querySelector(".sraddha-book-sheet");
  if (!bodyEl || !pages.length) return;

  try { localStorage.setItem(SRADDHA_PAGE_KEY, String(sraddhaBookIndex)); } catch (_) {}

  if (sel) sel.value = String(sraddhaBookIndex);
  if (prevBtn) prevBtn.disabled = sraddhaBookMode !== "single" || sraddhaBookIndex <= 0;
  if (nextBtn) nextBtn.disabled = sraddhaBookMode !== "single" || sraddhaBookIndex >= pages.length - 1;
  if (modeBtn) modeBtn.textContent = sraddhaBookMode === "single" ? "सबै पृष्ठ" : "एक-एक पृष्ठ";

  if (sraddhaBookMode === "single") {
    const src = pages[sraddhaBookIndex];
    bodyEl.innerHTML = `
      <div class="sraddha-single-wrap">
        <div class="sraddha-page-badge">पृष्ठ ${dig(sraddhaBookIndex + 1)} / ${dig(pages.length)}</div>
        <img class="sraddha-page-img" src="${src}" alt="सराद किताब पृष्ठ ${dig(sraddhaBookIndex + 1)}">
      </div>`;
    if (sheet) sheet.scrollTop = 0;
    // अर्को पृष्ठ पृष्ठभूमिमा प्रि-लोड गर्ने
    if (sraddhaBookIndex + 1 < pages.length) {
      const preload = new Image();
      preload.src = pages[sraddhaBookIndex + 1];
    }
  } else {
    bodyEl.innerHTML = `
      <div class="sraddha-scroll-list">
        ${pages.map((src, i) => `
          <figure class="sraddha-scroll-item" id="sraddhaPage_${i}">
            <figcaption class="sraddha-page-badge">पृष्ठ ${dig(i + 1)} / ${dig(pages.length)}</figcaption>
            <img class="sraddha-page-img" src="${src}" loading="lazy" alt="सराद किताब पृष्ठ ${dig(i + 1)}">
          </figure>`).join("")}
      </div>`;
    const target = document.getElementById(`sraddhaPage_${sraddhaBookIndex}`);
    if (target) target.scrollIntoView({ block: "start" });
  }
}

let pdfBooksCache = null;

const FALLBACK_PDF_BOOKS = [
  "सराद.pdf",
  "अग्निस्थापना विधि.pdf",
  "अन्त्य कर्म पद्धति.pdf",
  "रुद्राअष्टाध्यायी पुजा विधि.pdf",
  "Rudrashtadhyayi - GIta Press Gorakhpur (1).pdf",
  "Srimad Bhagavat Mahapuran Volume 1 Sanskrit Hindi.pdf",
  "shreemad bhagwat mahapuran nepali.pdf"
].map(name => ({
  name,
  title: name.replace(/\.pdf$/i, ""),
  size: 0,
  url: `/kitab/${encodeURIComponent(name)}`
}));

async function fetchPdfBooks() {
  if (Array.isArray(pdfBooksCache)) return pdfBooksCache;
  try {
    const res = await fetch("/api/books");
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.books) && data.books.length) {
        pdfBooksCache = data.books;
        return pdfBooksCache;
      }
    }
  } catch (_) {}
  pdfBooksCache = FALLBACK_PDF_BOOKS;
  return pdfBooksCache;
}

function fmtMb(bytes) {
  if (!bytes || bytes <= 0) return "";
  const mb = (bytes / (1024 * 1024)).toFixed(1);
  return `${dig(mb)} MB`;
}

const PDFJS_CDN = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
const PDFJS_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
let pdfJsLoadPromise = null;
let activePdfDoc = null;
let activePdfPage = 1;
let activePdfScale = 1.0;
let activePdfRenderTask = null;
let activePdfBook = null;

function ensurePdfJs() {
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
    return Promise.resolve(window.pdfjsLib);
  }
  if (pdfJsLoadPromise) return pdfJsLoadPromise;
  pdfJsLoadPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = PDFJS_CDN;
    s.async = true;
    s.onload = () => {
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
        resolve(window.pdfjsLib);
      } else {
        reject(new Error("PDF रिडर लोड हुन सकेन"));
      }
    };
    s.onerror = () => reject(new Error("PDF रिडर स्क्रिप्ट लोड हुन सकेन"));
    document.head.appendChild(s);
  });
  return pdfJsLoadPromise;
}

let pdfObserver = null;
let pdfDefaultRatio = 1.414; // A4 अनुमानित अनुपात (पहिलो पृष्ठ लोड भएपछि वास्तविक अनुपात राखिन्छ)
let pdfRenderSeq = 0;

function syncPdfNavUi() {
  const total = activePdfDoc ? (activePdfDoc.numPages || 1) : 1;
  const prevBtn = document.getElementById("pdfPrevBtn");
  const nextBtn = document.getElementById("pdfNextBtn");
  const zoomOutBtn = document.getElementById("pdfZoomOutBtn");
  const zoomInBtn = document.getElementById("pdfZoomInBtn");
  const sel = document.getElementById("pdfPageSelect");
  if (prevBtn) prevBtn.disabled = activePdfPage <= 1;
  if (nextBtn) nextBtn.disabled = activePdfPage >= total;
  if (zoomOutBtn) zoomOutBtn.disabled = activePdfScale <= 0.6;
  if (zoomInBtn) zoomInBtn.disabled = activePdfScale >= 3.0;
  if (sel && sel.value !== String(activePdfPage)) sel.value = String(activePdfPage);
}

function closePdfBookModal() {
  const modal = document.getElementById("pdfBookModal");
  if (modal) modal.hidden = true;
  pdfRenderSeq++;
  if (pdfObserver) {
    pdfObserver.disconnect();
    pdfObserver = null;
  }
  if (activePdfRenderTask && typeof activePdfRenderTask.cancel === "function") {
    try { activePdfRenderTask.cancel(); } catch (_) {}
  }
  activePdfRenderTask = null;
  const listEl = document.getElementById("pdfPagesList");
  if (listEl) listEl.innerHTML = "";
  if (activePdfDoc && typeof activePdfDoc.destroy === "function") {
    try { activePdfDoc.destroy(); } catch (_) {}
  }
  activePdfDoc = null;
  activePdfBook = null;
  document.body.classList.remove("modal-open");
}

function calcPdfDisplayWidth(bodyEl) {
  const availW = Math.max(260, (bodyEl ? bodyEl.clientWidth : 340) - 16);
  const baseW = Math.min(860, availW);
  return Math.round(baseW * activePdfScale);
}

async function renderPdfSlot(slot, seq) {
  const doc = activePdfDoc;
  const bodyEl = document.getElementById("pdfBookBody");
  if (!doc || !slot || !bodyEl || seq !== pdfRenderSeq) return;
  if (slot.dataset.rendered === "1" || slot.dataset.rendering === "1") return;
  slot.dataset.rendering = "1";

  const pageNum = parseInt(slot.dataset.page, 10) || 1;
  try {
    const page = await doc.getPage(pageNum);
    if (doc !== activePdfDoc || seq !== pdfRenderSeq) return;

    const baseVp = page.getViewport({ scale: 1 });
    const dispW = calcPdfDisplayWidth(bodyEl);
    const cssScale = dispW / baseVp.width;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const viewport = page.getViewport({ scale: cssScale * dpr });

    const dispH = Math.round(viewport.height / dpr);
    slot.style.width = `${dispW}px`;
    slot.style.minHeight = `${dispH}px`;

    let canvas = slot.querySelector("canvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "pdf-canvas";
      slot.appendChild(canvas);
    }
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.style.width = `${dispW}px`;
    canvas.style.height = `${dispH}px`;

    const ctx = canvas.getContext("2d");
    await page.render({ canvasContext: ctx, viewport }).promise;
    if (doc !== activePdfDoc || seq !== pdfRenderSeq) return;
    slot.dataset.rendered = "1";
    slot.classList.add("is-ready");
  } catch (_) {
    // रद्द वा नेटवर्क त्रुटि हुँदा अर्को पटक फेरि प्रयास गर्न मिल्छ
  } finally {
    delete slot.dataset.rendering;
  }
}

function buildPdfPageSlots() {
  const doc = activePdfDoc;
  const bodyEl = document.getElementById("pdfBookBody");
  const listEl = document.getElementById("pdfPagesList");
  const statusEl = document.getElementById("pdfStatusBox");
  if (!doc || !bodyEl || !listEl) return;

  pdfRenderSeq++;
  const seq = pdfRenderSeq;
  if (pdfObserver) {
    pdfObserver.disconnect();
    pdfObserver = null;
  }

  const total = doc.numPages || 1;
  const dispW = calcPdfDisplayWidth(bodyEl);
  const estH = Math.round(dispW * pdfDefaultRatio);

  const frag = document.createDocumentFragment();
  for (let i = 1; i <= total; i++) {
    const slot = document.createElement("div");
    slot.className = "pdf-page-slot";
    slot.dataset.page = String(i);
    slot.style.width = `${dispW}px`;
    slot.style.minHeight = `${estH}px`;
    slot.innerHTML = `<span class="pdf-slot-label">पृष्ठ ${dig(i)} / ${dig(total)}</span>`;
    frag.appendChild(slot);
  }
  listEl.innerHTML = "";
  listEl.appendChild(frag);
  if (statusEl) statusEl.hidden = true;

  if (typeof IntersectionObserver === "function") {
    pdfObserver = new IntersectionObserver(entries => {
      for (const ent of entries) {
        if (ent.isIntersecting) {
          renderPdfSlot(ent.target, seq);
        }
      }
    }, { root: bodyEl, rootMargin: "700px 0px" });
    listEl.querySelectorAll(".pdf-page-slot").forEach(s => pdfObserver.observe(s));
  } else {
    renderPdfSlot(listEl.querySelector(".pdf-page-slot"), seq);
  }
  syncPdfNavUi();
}

function scrollToPdfPage(pageNum, smooth = true) {
  const doc = activePdfDoc;
  const listEl = document.getElementById("pdfPagesList");
  if (!doc || !listEl) return;
  const total = doc.numPages || 1;
  activePdfPage = Math.max(1, Math.min(pageNum, total));
  syncPdfNavUi();
  const target = listEl.querySelector(`.pdf-page-slot[data-page="${activePdfPage}"]`);
  if (target) {
    target.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    renderPdfSlot(target, pdfRenderSeq);
  }
}

async function openPdfBookModal(book) {
  if (!book || !book.url) return;
  let modal = document.getElementById("pdfBookModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "pdfBookModal";
    modal.className = "modal-backdrop detail-backdrop";
    modal.hidden = true;
    modal.innerHTML = `
      <div class="detail-sheet pdf-book-sheet" role="dialog" aria-modal="true" aria-label="PDF पुस्तक">
        <div class="detail-topbar pdf-book-topbar">
          <button type="button" id="closePdfBookBtn" class="btn-ghost detail-back-btn">← फिर्ता</button>
          <strong id="pdfBookTitle" class="pdf-book-title"></strong>
          <div class="pdf-book-controls">
            <button type="button" id="pdfPrevBtn" class="btn-ghost">◀</button>
            <select id="pdfPageSelect" class="sraddha-page-select" aria-label="पृष्ठ छान्नुहोस्"></select>
            <button type="button" id="pdfNextBtn" class="btn-ghost">▶</button>
            <button type="button" id="pdfZoomOutBtn" class="btn-ghost" title="सानो बनाउनुहोस्">−</button>
            <button type="button" id="pdfZoomInBtn" class="btn-ghost" title="ठूलो बनाउनुहोस्">+</button>
            <a id="pdfDownloadLink" class="btn-edit-amber" download>⬇ डाउनलोड</a>
          </div>
        </div>
        <div id="pdfBookBody" class="pdf-book-body">
          <div id="pdfStatusBox" class="pdf-status-box">पुस्तक खुल्दैछ...</div>
          <div id="pdfPagesList" class="pdf-pages-list"></div>
        </div>
      </div>`;
    document.body.appendChild(modal);

    document.getElementById("closePdfBookBtn").addEventListener("click", closePdfBookModal);
    modal.addEventListener("click", e => { if (e.target === modal) closePdfBookModal(); });
    document.addEventListener("keydown", e => {
      if (modal.hidden) return;
      if (e.key === "Escape") closePdfBookModal();
      else if (e.key === "ArrowLeft") scrollToPdfPage(activePdfPage - 1);
      else if (e.key === "ArrowRight") scrollToPdfPage(activePdfPage + 1);
    });
    document.getElementById("pdfPrevBtn").addEventListener("click", () => scrollToPdfPage(activePdfPage - 1));
    document.getElementById("pdfNextBtn").addEventListener("click", () => scrollToPdfPage(activePdfPage + 1));
    document.getElementById("pdfPageSelect").addEventListener("change", e => {
      scrollToPdfPage(parseInt(e.target.value, 10) || 1);
    });
    document.getElementById("pdfZoomOutBtn").addEventListener("click", () => {
      const keep = activePdfPage;
      activePdfScale = Math.max(0.6, +(activePdfScale - 0.25).toFixed(2));
      buildPdfPageSlots();
      scrollToPdfPage(keep, false);
    });
    document.getElementById("pdfZoomInBtn").addEventListener("click", () => {
      const keep = activePdfPage;
      activePdfScale = Math.min(3.0, +(activePdfScale + 0.25).toFixed(2));
      buildPdfPageSlots();
      scrollToPdfPage(keep, false);
    });

    // मोबाइलमा दुई औँलाले तन्काएर (Pinch-to-Zoom) जुम गर्ने सुविधा
    const bodyEl = document.getElementById("pdfBookBody");
    const listEl = document.getElementById("pdfPagesList");
    let pinchStartDist = 0;
    let pinchStartScale = 1.0;
    let pinchRatio = 1.0;
    const touchDist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    bodyEl.addEventListener("touchstart", e => {
      if (e.touches && e.touches.length === 2) {
        pinchStartDist = touchDist(e.touches);
        pinchStartScale = activePdfScale;
        pinchRatio = 1.0;
      }
    }, { passive: true });
    bodyEl.addEventListener("touchmove", e => {
      if (e.touches && e.touches.length === 2 && pinchStartDist > 0) {
        e.preventDefault();
        const rawRatio = touchDist(e.touches) / pinchStartDist;
        const clampedScale = Math.max(0.6, Math.min(3.0, pinchStartScale * rawRatio));
        pinchRatio = clampedScale / pinchStartScale;
        if (listEl) {
          listEl.style.transformOrigin = "top center";
          listEl.style.transform = `scale(${pinchRatio})`;
        }
      }
    }, { passive: false });
    const finishPinch = () => {
      if (pinchStartDist <= 0) return;
      pinchStartDist = 0;
      if (listEl) {
        listEl.style.transform = "";
        listEl.style.transformOrigin = "";
      }
      if (Math.abs(pinchRatio - 1) > 0.05) {
        const keep = activePdfPage;
        activePdfScale = Math.max(0.6, Math.min(3.0, +(pinchStartScale * pinchRatio).toFixed(2)));
        buildPdfPageSlots();
        scrollToPdfPage(keep, false);
      }
    };
    bodyEl.addEventListener("touchend", finishPinch, { passive: true });
    bodyEl.addEventListener("touchcancel", finishPinch, { passive: true });
    let pdfScrollTimer = null;
    document.getElementById("pdfBookBody").addEventListener("scroll", () => {
      clearTimeout(pdfScrollTimer);
      pdfScrollTimer = setTimeout(() => {
        const bodyEl = document.getElementById("pdfBookBody");
        const listEl = document.getElementById("pdfPagesList");
        if (!bodyEl || !listEl || !activePdfDoc) return;
        const midY = bodyEl.getBoundingClientRect().top + bodyEl.clientHeight * 0.35;
        let bestPage = activePdfPage;
        for (const slot of listEl.children) {
          const r = slot.getBoundingClientRect();
          if (r.bottom >= midY) {
            bestPage = parseInt(slot.dataset.page, 10) || 1;
            break;
          }
        }
        if (bestPage !== activePdfPage) {
          activePdfPage = bestPage;
          syncPdfNavUi();
        }
      }, 90);
    }, { passive: true });
  }

  closePdfBookModal();
  activePdfBook = book;
  activePdfPage = 1;
  activePdfScale = 1.0;

  const titleEl = document.getElementById("pdfBookTitle");
  const dlLink = document.getElementById("pdfDownloadLink");
  const statusEl = document.getElementById("pdfStatusBox");
  const sel = document.getElementById("pdfPageSelect");
  if (titleEl) titleEl.textContent = `📕 ${book.title}`;
  if (dlLink) {
    dlLink.href = `${book.url}?download=1`;
    dlLink.setAttribute("download", book.name || `${book.title}.pdf`);
  }
  if (sel) sel.innerHTML = `<option value="1">लोड हुँदै...</option>`;
  if (statusEl) {
    statusEl.hidden = false;
    statusEl.textContent = "PDF पुस्तक खुल्दैछ (तल–माथि स्क्रोल गरेर पढ्नुहोस्)...";
  }

  modal.hidden = false;
  document.body.classList.add("modal-open");

  try {
    const pdfjs = await ensurePdfJs();
    const loadingTask = pdfjs.getDocument({
      url: book.url,
      rangeChunkSize: 65536,
      disableAutoFetch: true,
      disableStream: false
    });
    const doc = await loadingTask.promise;
    if (activePdfBook !== book || modal.hidden) {
      if (doc && typeof doc.destroy === "function") doc.destroy();
      return;
    }
    activePdfDoc = doc;
    try {
      const p1 = await doc.getPage(1);
      const vp1 = p1.getViewport({ scale: 1 });
      if (vp1.width > 0 && vp1.height > 0) pdfDefaultRatio = vp1.height / vp1.width;
    } catch (_) {}

    const total = doc.numPages || 1;
    if (sel) {
      sel.innerHTML = Array.from({ length: total }, (_, i) =>
        `<option value="${i + 1}">पृष्ठ ${dig(i + 1)} / ${dig(total)}</option>`
      ).join("");
    }
    buildPdfPageSlots();
  } catch (err) {
    if (statusEl) {
      statusEl.hidden = false;
      statusEl.textContent = `पुस्तक खोल्न सकिएन: ${err && err.message ? err.message : "त्रुटि"}। आवश्यक परे माथिको "डाउनलोड" बटन प्रयोग गर्न सक्नुहुन्छ।`;
    }
  }
}

function renderKarmakandPlaceholder() {
  karmakandRoot.innerHTML = `<div class="placeholder-box karmakand-hub">
    <h2>📜 कर्मकाण्ड (Karmakand)</h2>
    <p>पुस्तकको नाममा थिचेर सिधै एपभित्रै पढ्नुहोस् (आवश्यक परे छेउको डाउनलोड बटन प्रयोग गर्नुहोस्):</p>
    <div id="pdfBooksGrid" class="karmakand-pdf-grid">
      <span class="rule-note">PDF पुस्तकहरू लोड हुँदैछन्...</span>
    </div>
    <p class="rule-note" style="margin-top:14px">सङ्कल्प वाक्य, तर्पण विधि र अन्य सामग्रीहरू आगामी चरणमा थपिनेछन्।</p>
  </div>`;

  const gridEl = document.getElementById("pdfBooksGrid");
  if (!gridEl) return;
  fetchPdfBooks()
    .then(books => {
      if (!books.length) {
        gridEl.innerHTML = `<span class="rule-note">पुस्तक PDF भेटिएन।</span>`;
        return;
      }
      gridEl.innerHTML = books.map((b, i) => `
        <div class="karmakand-pdf-card">
          <button type="button" class="btn-secondary karmakand-pdf-btn js-open-pdf-book" data-bidx="${i}">
            <span class="pdf-btn-title">📕 ${esc(b.title)}</span>
            ${b.size ? `<span class="pdf-btn-size">${esc(fmtMb(b.size))}</span>` : ""}
          </button>
          <a class="btn-ghost karmakand-pdf-dl" href="${esc(b.url)}?download=1" download="${esc(b.name)}" title="${esc(b.title)} डाउनलोड गर्नुहोस्" aria-label="${esc(b.title)} डाउनलोड">⬇</a>
        </div>`).join("");
      gridEl.querySelectorAll(".js-open-pdf-book").forEach(bEl => {
        bEl.addEventListener("click", () => {
          const chosen = books[+bEl.dataset.bidx];
          if (chosen) openPdfBookModal(chosen);
        });
      });
    })
    .catch(() => {
      gridEl.innerHTML = `<span class="rule-note">PDF पुस्तक सूची लोड गर्न सकिएन।</span>`;
    });
}

// ================== ५. ट्याब र इभेन्टहरू ==================
function switchTab(tabName) {
  tabBtns.forEach(b => {
    const active = b.dataset.tab === tabName;
    b.classList.toggle("active", active);
    b.setAttribute("aria-selected", active ? "true" : "false");
  });
  Object.entries(tabPanels).forEach(([k, el]) => {
    el.hidden = k !== tabName;
    el.classList.toggle("active", k === tabName);
  });
  if (tabName === "yajman") renderYajmanTab();
  else if (tabName === "gotrawali") renderGotrawaliTab();
  else if (tabName === "karmakand") renderKarmakandPlaceholder();
}

tabBtns.forEach(b => b.addEventListener("click", () => switchTab(b.dataset.tab)));

viewEl.addEventListener("change", () => {
  highlightJD = null;
  const t = findTodayTarget();
  if (+yEl.value === t.year) populatePeriodSelect(viewEl.value === "himal" ? t.pakshaIdx : t.monthIdx);
  else populatePeriodSelect(0);
  renderPatro();
});
yEl.addEventListener("change", () => { highlightJD = null; populatePeriodSelect(0); renderPatro(); });
mEl.addEventListener("change", () => { highlightJD = null; renderPatro(); });
prevBtn.addEventListener("click", () => stepPeriod(-1));
nextBtn.addEventListener("click", () => stepPeriod(1));
todayBtn.addEventListener("click", goToday);
printBtn.addEventListener("click", () => window.print());

addTithiRowBtn.addEventListener("click", () => {
  const newRow = addOtherTithiEditorRow("", "");
  const relSel = newRow && newRow.querySelector(".tr-rel");
  if (relSel) relSel.focus();
  if (newRow && typeof newRow.scrollIntoView === "function") {
    newRow.scrollIntoView({ block: "nearest" });
  }
});
if (fGotra1) {
  fGotra1.addEventListener("input", syncPitriGotraFromTop);
}
if (familyGroupsContainer) {
  familyGroupsContainer.addEventListener("input", e => {
    const target = e.target;
    if (!target || !target.classList || !target.classList.contains("fg-gotra-input")) return;
    const groupEl = target.closest(".fg-edit-group");
    const targetGid = getSelectedFormGender() === "महिला" ? "patiVansh" : "pitri";
    if (!groupEl || groupEl.dataset.groupId !== targetGid) return;
    const val = target.value;
    if (fGotra1 && (document.activeElement === target || !fGotra1.value.trim())) {
      fGotra1.value = val;
      lastTopGotra = val.trim();
    }
  });
}
closeModalBtn.addEventListener("click", closeYajmanModal);
cancelModalBtn.addEventListener("click", closeYajmanModal);
modalEl.addEventListener("click", e => { if (e.target === modalEl) closeYajmanModal(); });
if (deleteModalBtn) {
  deleteModalBtn.addEventListener("click", () => {
    const idx = +editIndexEl.value;
    if (idx >= 0 && idx < yajmanList.length) {
      const name = yajmanList[idx]["नाम"] || "यो यजमान";
      if (!confirm(`के तपाईं "${name}" को विवरण मेटाउन चाहनुहुन्छ?`)) return;
      yajmanList.splice(idx, 1);
      saveYajmans();
      closeYajmanModal();
      renderYajmanTab();
    }
  });
}
if (closeDetailBtn) closeDetailBtn.addEventListener("click", closeDetailModal);
if (detailCloseBtn) detailCloseBtn.addEventListener("click", closeDetailModal);
if (detailModalEl) detailModalEl.addEventListener("click", e => { if (e.target === detailModalEl) closeDetailModal(); });
if (detailEditBtn) {
  detailEditBtn.addEventListener("click", () => {
    const idx = activeDetailIdx;
    if (idx < 0) return;
    requireEditPin(() => {
      closeDetailModal();
      openYajmanModal(idx);
    });
  });
}
if (detailShareTithiBtn) {
  detailShareTithiBtn.addEventListener("click", () => shareActiveYajmanDetail("tithi"));
}
if (detailShareFullBtn) {
  detailShareFullBtn.addEventListener("click", () => shareActiveYajmanDetail("full"));
}
if (detailExportImgBtn) {
  detailExportImgBtn.addEventListener("click", () => exportActiveYajmanDetail("image"));
}
if (detailExportPdfBtn) {
  detailExportPdfBtn.addEventListener("click", () => exportActiveYajmanDetail("pdf"));
}
if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (pinModalEl && !pinModalEl.hidden) closePinModal(false);
    else if (modalEl && !modalEl.hidden) closeYajmanModal();
    else if (detailModalEl && !detailModalEl.hidden) closeDetailModal();
  });
}

if (yajmanForm) {
  yajmanForm.querySelectorAll('input[name="yajmanGender"]').forEach(r => {
    r.addEventListener("change", handleFormGenderToggle);
  });
}

yajmanForm.addEventListener("submit", e => {
  e.preventDefault();
  if (!editPinUnlocked) {
    requireEditPin(() => yajmanForm.requestSubmit());
    return;
  }
  const idx = +editIndexEl.value;
  const base = idx >= 0 && yajmanList[idx] ? { ...yajmanList[idx] } : {};
  base["लिङ्ग"] = getSelectedFormGender();
  base["नोटिफिकेसन"] = fNotifEnabled ? !!fNotifEnabled.checked : true;
  base["नाम"] = fName.value.trim();
  base["गोत्र१"] = fGotra1.value.trim();
  base["मोबाईल नम्बर"] = fMobile.value.trim();
  base["ठेगाना"] = fAddress ? fAddress.value.trim() : "";
  const familyGroups = collectFamilyGroups();
  const matriGroup = familyGroups.find(g => g.id === "matri");
  const matriGotraRaw = matriGroup ? matriGroup.gotra : "";
  base["गोत्र२"] = (FAM && FAM.formatGotra) ? FAM.formatGotra(matriGotraRaw) : matriGotraRaw;
  const relationRows = (FAM && FAM.relationRowsFromFamilyGroups)
    ? FAM.relationRowsFromFamilyGroups(familyGroups, base["लिङ्ग"])
    : [];
  if (FAM && Array.isArray(FAM.RELATION_FIELDS)) {
    for (const f of FAM.RELATION_FIELDS) delete base[f.key];
  }
  delete base["विशेष नाता"];
  base["पारिवारिक समूह"] = familyGroups;
  base["नाता सूची"] = relationRows;
  base["अन्य"] = fAnya.value.trim();

  const tithiData = collectTithiEditorData();
  base["पिता तिथि"] = tithiData.pita;
  base["माता तिथि"] = tithiData.mata;
  if (tithiData.extras.length) base["अतिरिक्त तिथिहरू"] = tithiData.extras;
  else delete base["अतिरिक्त तिथिहरू"];

  if (idx >= 0) yajmanList[idx] = base;
  else yajmanList.unshift(base);

  saveYajmans();
  closeYajmanModal();
  renderYajmanTab();
});

jsonImportInput.addEventListener("change", e => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const arr = JSON.parse(String(reader.result));
      if (Array.isArray(arr)) { yajmanList = arr; saveYajmans(); renderYajmanTab(); }
    } catch (_) {}
  };
  reader.readAsText(file);
  jsonImportInput.value = "";
});

gotraImportInput.addEventListener("change", e => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const arr = JSON.parse(String(reader.result));
      if (Array.isArray(arr)) { gotraList = arr; saveGotras(); renderGotrawaliTab(); }
    } catch (_) {}
  };
  reader.readAsText(file);
  gotraImportInput.value = "";
});

// ================== ५. ब्राउजर नोटिफिकेसन (३ दिन बाँकी दैनिक सूचना) ==================
const NOTIF_SENT_KEY = "patro_notif_sent_v1";

function loadNotifLog() {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(NOTIF_SENT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    }
  } catch (_) {}
  return {};
}

function saveNotifLog(log) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(NOTIF_SENT_KEY, JSON.stringify(log));
    }
  } catch (_) {}
}

function dispatchDaily3DayNotifications() {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return 0;
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}`;
  const { events } = computeNotifications(now);
  const dueEvents = events.filter(ev => ev.daysLeft >= 0 && ev.daysLeft <= 3);
  if (!dueEvents.length) return 0;

  const log = loadNotifLog();
  // पुराना मितिका लग सफा गर्ने (आजको मात्र राख्ने)
  const cleanLog = {};
  if (log[todayKey]) cleanLog[todayKey] = { ...log[todayKey] };
  else cleanLog[todayKey] = {};

  let sentCount = 0;
  for (const ev of dueEvents) {
    const evId = `${ev.name}::${ev.rel}::${ev.tithiLabel}`;
    if (cleanLog[todayKey][evId]) continue;

    const whenText = ev.daysLeft === 0
      ? "आज !"
      : (ev.daysLeft === 1 ? "भोलि (१ दिन बाँकी)" : `${dig(ev.daysLeft)} दिन बाँकी`);
    const bs = ev.day.bs;
    const bsStr = bs ? `${dig(ev.year)} ${bs.monthName} ${dig(bs.gate)} (${P.WEEK[ev.day.wd]})` : "";
    const title = `🙏 ${whenText} — ${ev.name}`;
    const body = `${ev.rel} · ${ev.tithiLabel}\nमिति: ${bsStr}`;

    try {
      const n = new Notification(title, {
        body,
        tag: `${todayKey}::${evId}`
      });
      n.onclick = () => {
        if (typeof window.focus === "function") window.focus();
        jumpToPatroDate(ev.year, ev.day.j);
      };
      cleanLog[todayKey][evId] = true;
      sentCount++;
    } catch (_) {}
  }

  saveNotifLog(cleanLog);
  return sentCount;
}

function syncNotifBanner() {
  if (!notifBanner) return;
  if (typeof Notification === "undefined" || Notification.permission !== "default") {
    notifBanner.hidden = true;
    return;
  }
  notifBanner.hidden = false;
}

function requestNotificationAccess() {
  if (typeof Notification === "undefined") return;
  try {
    const res = Notification.requestPermission();
    if (res && typeof res.then === "function") {
      res.then(perm => {
        syncNotifBanner();
        if (perm === "granted") dispatchDaily3DayNotifications();
      }).catch(() => syncNotifBanner());
    }
  } catch (_) {
    syncNotifBanner();
  }
}

function initNotifications() {
  if (typeof Notification === "undefined") return;
  if (Notification.permission === "granted") {
    syncNotifBanner();
    dispatchDaily3DayNotifications();
  } else if (Notification.permission === "default") {
    syncNotifBanner();
    requestNotificationAccess();
  } else {
    syncNotifBanner();
  }
}

if (allowNotifBtn) allowNotifBtn.addEventListener("click", requestNotificationAccess);
if (dismissNotifBtn) dismissNotifBtn.addEventListener("click", () => { if (notifBanner) notifBanner.hidden = true; });
if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      dispatchDaily3DayNotifications();
      pullCloudSync(false);
    }
  });
}
if (typeof setInterval === "function") {
  setInterval(dispatchDaily3DayNotifications, 60 * 60 * 1000);
}

// सेटिङ मोडल नियन्त्रण
const openSettingsBtn = document.getElementById("openSettingsBtn");
const settingsModalEl = document.getElementById("settingsModal");
const closeSettingsBtn = document.getElementById("closeSettingsBtn");
const cancelSettingsBtn = document.getElementById("cancelSettingsBtn");
const settingsForm = document.getElementById("settingsForm");
const sAutoYearRange = document.getElementById("sAutoYearRange");
const sStartYear = document.getElementById("sStartYear");
const sEndYear = document.getElementById("sEndYear");
const settingsRangePreview = document.getElementById("settingsRangePreview");

function syncSettingsPreview() {
  if (!sAutoYearRange || !sStartYear || !sEndYear) return;
  const isAuto = !!sAutoYearRange.checked;
  sStartYear.disabled = isAuto;
  sEndYear.disabled = isAuto;
  const curBS = getCurrentBSYear();
  const s = isAuto ? 2000 : Math.max(1900, Math.min(3000, Number(sStartYear.value) || 2000));
  const e = isAuto ? Math.max(2100, curBS + 20) : Math.max(s, Math.min(3000, Number(sEndYear.value) || 2100));
  if (settingsRangePreview) {
    settingsRangePreview.textContent = isAuto
      ? `हाल सक्रिय दायरा: वि.सं. ${dig(s)} देखि ${dig(e)} सम्म (हरेक वर्ष स्वतः +१ वर्ष थपिँदै जान्छ)।`
      : `छानिएको दायरा: वि.सं. ${dig(s)} देखि ${dig(e)} सम्म।`;
  }
}

function openSettingsModal() {
  if (!settingsModalEl) return;
  if (sAutoYearRange) sAutoYearRange.checked = !!appSettings.autoYearRange;
  if (sStartYear) sStartYear.value = String(appSettings.startYear || 2000);
  if (sEndYear) sEndYear.value = String(appSettings.endYear || 2100);
  syncSettingsPreview();
  syncAppViewport();
  settingsModalEl.hidden = false;
  document.body.classList.add("modal-open");
}

function closeSettingsModal() {
  if (settingsModalEl) settingsModalEl.hidden = true;
  document.body.classList.remove("modal-open");
}

if (openSettingsBtn) openSettingsBtn.addEventListener("click", openSettingsModal);
if (closeSettingsBtn) closeSettingsBtn.addEventListener("click", closeSettingsModal);
if (cancelSettingsBtn) cancelSettingsBtn.addEventListener("click", closeSettingsModal);
if (settingsModalEl) settingsModalEl.addEventListener("click", e => { if (e.target === settingsModalEl) closeSettingsModal(); });
if (sAutoYearRange) sAutoYearRange.addEventListener("change", syncSettingsPreview);
if (sStartYear) sStartYear.addEventListener("input", syncSettingsPreview);
if (sEndYear) sEndYear.addEventListener("input", syncSettingsPreview);
if (settingsForm) {
  settingsForm.addEventListener("submit", e => {
    e.preventDefault();
    appSettings.autoYearRange = sAutoYearRange ? !!sAutoYearRange.checked : true;
    const s = Math.max(1900, Math.min(3000, Math.round(Number(sStartYear && sStartYear.value) || 2000)));
    const en = Math.max(s, Math.min(3000, Math.round(Number(sEndYear && sEndYear.value) || 2100)));
    appSettings.startYear = s;
    appSettings.endYear = en;
    saveAppSettings();
    populatePatroYearSelect();
    populatePeriodSelect(mEl.value);
    renderPatro();
    if (tabPanels.yajman && !tabPanels.yajman.hidden) renderYajmanTab();
    closeSettingsModal();
  });
}

// सुरुवात (पात्रो पहिले खुला हुन्छ — भारी सूचना गणना पहिलो पेन्टपछि)
yajmanList = loadYajmans();
gotraList = loadGotras();
updateHubBadges(true);
goToday();
scheduleAfterPaint(() => {
  updateHubBadges();
  initNotifications();
  pullCloudSync(true);
});
})();
