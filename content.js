// Prepared by "The Architect" using an LLM (Gemini).
// Licensed under MIT — includes Terms of Use. Runs 100% locally; no data leaves your browser.

let stopRequested = false;

const CATEGORY_RULES = [
  {
    folder: "01_medical",
    keywords: [
      "rapor", "muayene", "epikriz", "heyet", "hastane", "sağlık", "saglik",
      "ameliyat", "reçete", "recete", "tahlil", "tetkik", "röntgen", "rontgen",
      "mr ", "tomografi", "adli tıp", "adli tip", "maluliyet", "iş göremezlik", "is goremezlik"
    ]
  },
  {
    folder: "02_ohs_sgk",
    keywords: [
      "sgk", "hizmet dökümü", "hizmet dokumu", "işyeri", "isyeri", "isg",
      "iş kazası", "is kazasi", "meslek hastalığı", "meslek hastaligi",
      "sigorta", "bordro", "puantaj", "işe giriş", "ise giris", "işten ayrılış", "isten ayrilis",
      "risk değerlendirme", "risk degerlendirme"
    ]
  },
  {
    folder: "04_financial_fees",
    keywords: [
      "sayman mutemet", "tahsilat makbuzu", "reddiyat makbuzu", "reddiyat fişi", "reddiyat fisi"
    ]
  },
  {
    folder: "05_identity_registry",
    keywords: [
      "nüfus kayıt", "nufus kayit", "kimlik", "yerleşim yeri", "yerlesim yeri", "ikametgah"
    ]
  },
  {
    folder: "06_representation_poa",
    keywords: [
      "vekaletname", "yetki belgesi", "azilname"
    ]
  },
  {
    folder: "03_court_filings",
    keywords: [
      "bilirkişi teslim", "bilirkisi teslim", "bilirkişi raporu", "bilirkisi raporu",
      "bilirkişi ek raporu", "bilirkisi ek raporu", "bilirkişi raporuna itiraz",
      "bilirkişi raporuna karşı", "bilirkişi ek süre", "genel müzekkere", "genel muzekkere",
      "duruşma zaptı", "durusma zapti", "ön inceleme", "on inceleme", "tensip zaptı", "tensip zapti",
      "ara karar", "talep evrakı", "talep evraki", "beyan dilekçesi", "beyan dilekcesi",
      "cevap dilekçesi", "cevap dilekcesi", "süre uzatım", "sure uzatim", "mazeret dilekçesi",
      "mazeret dilekcesi", "hukuk genel tutanak", "tebligat", "tebliğ mazbatası", "teblig mazbatasi",
      "görevsizlik", "gorevsizlik", "yetkisizlik", "dava dilekçesi", "dava dilekcesi", "ıslah", "islah"
    ]
  }
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeTr(text) {
  return String(text || "")
    .toLocaleLowerCase("tr-TR")
    .replace(/\s+/g, " ")
    .trim();
}

function toAsciiSlug(text) {
  return String(text || "evrak")
    .replace(/İ/g, "I").replace(/ı/g, "i")
    .replace(/Ş/g, "S").replace(/ş/g, "s")
    .replace(/Ğ/g, "G").replace(/ğ/g, "g")
    .replace(/Ü/g, "U").replace(/ü/g, "u")
    .replace(/Ö/g, "O").replace(/ö/g, "o")
    .replace(/Ç/g, "C").replace(/ç/g, "c")
    .replace(/[^a-zA-Z0-9\-_]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 80);
}

function parseDateIso(rawText) {
  const m = String(rawText || "").match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (!m) return "0000-00-00";
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function classifyDocument(rawLabel) {
  const n = normalizeTr(rawLabel);
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => n.includes(kw))) {
      return rule.folder;
    }
  }
  return "09_unsorted";
}

function findTumEvraklarContainer() {
  const allEls = Array.from(document.querySelectorAll("span, div, a, li, p"));
  const target = allEls.find((el) => normalizeTr(el.textContent) === "tüm evraklar" && el.children.length === 0);
  if (!target) return null;
  return target.closest("li, [role='treeitem'], .dx-treeview-node, .ui-treenode, .node, .tree-node") || target.parentElement;
}

async function expandAllUnder(rootEl, maxPasses = 5) {
  for (let pass = 0; pass < maxPasses; pass++) {
    if (stopRequested) break;
    const collapsedToggles = Array.from(
      rootEl.querySelectorAll(
        "[aria-expanded='false'] .dx-treeview-toggle-item-visibility, " +
        ".ui-tree-toggler.ui-icon-triangle-1-e, " +
        ".dx-treeview-toggle-item-visibility:not(.dx-treeview-toggle-item-visibility-opened), " +
        "[aria-expanded='false']"
      )
    );

    let clickedAny = false;
    for (const toggle of collapsedToggles) {
      if (stopRequested) break;
      const rowText = normalizeTr(toggle.textContent || (toggle.parentElement && toggle.parentElement.textContent) || "");
      if (rowText.includes("son 20 evrak")) continue;

      const isVisible = toggle.offsetParent !== null;
      if (isVisible) {
        toggle.click();
        clickedAny = true;
        await sleep(300);
      }
    }

    if (!clickedAny) break;
    await sleep(400);
  }
}

function findDownloadButtonInRow(rowEl) {
  const candidates = Array.from(rowEl.querySelectorAll("button, a, i, span, div"));
  // Priority 1: explicit tooltip/title/aria-label matching "Evrak İndir"
  for (const el of candidates) {
    const title = normalizeTr(el.getAttribute("title") || el.getAttribute("aria-label") || el.getAttribute("data-original-title") || "");
    if (title.includes("evrak indir") || title === "indir") {
      return el;
    }
  }
  // Priority 2: download icon classes commonly used in UYAP web frameworks
  for (const el of candidates) {
    const cls = String(el.className || "").toLowerCase();
    if (cls.includes("download") || cls.includes("indir")) {
      return el;
    }
  }
  return null;
}

function collectLeafRows(rootEl) {
  const items = Array.from(rootEl.querySelectorAll("li, [role='treeitem'], .dx-treeview-node, .ui-treenode"));
  const seen = new Set();
  const rows = [];

  for (const el of items) {
    const text = (el.textContent || "").trim();
    const norm = normalizeTr(text);
    if (!text || norm.includes("son 20 evrak") || norm === "tüm evraklar") continue;

    // Must contain a date pattern DD/MM/YYYY or a direct download button
    const hasDate = /\d{2}\/\d{2}\/\d{4}/.test(text);
    const hasDownloadBtn = Boolean(findDownloadButtonInRow(el));
    if (!hasDate && !hasDownloadBtn) continue;

    // Avoid parent wrapper duplicating a child row
    if (seen.has(el)) continue;
    seen.add(el);

    rows.push(el);
  }
  return rows;
}

function reportProgress(status, current, total, detail) {
  chrome.runtime.sendMessage({
    type: "PROGRESS_UPDATE",
    status,
    current,
    total,
    detail
  }).catch(() => {});
}

async function runOrganizer(options) {
  stopRequested = false;
  const delayMs = Math.max(500, Number(options.delayMs) || 1200);
  const casePrefix = (options.casePrefix || "UYAP_Case").trim();

  await chrome.runtime.sendMessage({ type: "RESET_QUEUE" });
  await chrome.runtime.sendMessage({ type: "REGISTER_CASE_PREFIX", casePrefix });

  const tumRoot = findTumEvraklarContainer();
  if (!tumRoot) {
    reportProgress("error", 0, 0, "'Tüm Evraklar' tree node not found. Open Dosya Görüntüleme -> Evrak tab first.");
    return;
  }

  reportProgress("running", 0, 0, "Expanding folders under 'Tüm Evraklar'...");
  await expandAllUnder(tumRoot, 6);

  const rows = collectLeafRows(tumRoot);
  if (rows.length === 0) {
    reportProgress("error", 0, 0, "No downloadable document rows detected inside 'Tüm Evraklar'.");
    return;
  }

  const collisionCounter = {};
  let downloaded = 0;

  for (let i = 0; i < rows.length; i++) {
    if (stopRequested) {
      reportProgress("stopped", downloaded, rows.length, "Stopped by user.");
      return;
    }

    const row = rows[i];
    const rawText = (row.innerText || row.textContent || "").replace(/\s+/g, " ").trim();
    const dateIso = parseDateIso(rawText);
    const labelWithoutDate = rawText.replace(/\d{2}\/\d{2}\/\d{4}/g, "").trim();
    const folder = classifyDocument(labelWithoutDate);
    const baseSlug = toAsciiSlug(labelWithoutDate || "evrak");

    const key = `${folder}/${dateIso}_${baseSlug}`;
    collisionCounter[key] = (collisionCounter[key] || 0) + 1;
    const seq = String(collisionCounter[key]).padStart(2, "0");
    const filename = `${dateIso}_${baseSlug}_${seq}`;

    // Trigger hover so inline "Evrak İndir" button mounts/shows
    row.scrollIntoView({ behavior: "instant", block: "center" });
    row.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
    row.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    await sleep(200);

    const btn = findDownloadButtonInRow(row);
    if (!btn) {
      reportProgress("running", i + 1, rows.length, `Skipped (no button): ${labelWithoutDate.slice(0, 40)}`);
      continue;
    }

    await chrome.runtime.sendMessage({
      type: "QUEUE_FILENAME",
      folder,
      filename
    });

    btn.click();
    downloaded++;
    reportProgress("running", i + 1, rows.length, `Queued ${folder}/${filename}`);
    await sleep(delayMs);
  }

  reportProgress("done", downloaded, rows.length, `Finished. Triggered ${downloaded} download(s).`);
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "START_ORGANIZE") {
    runOrganizer(msg.options || {});
    sendResponse({ started: true });
  } else if (msg.type === "STOP_ORGANIZE") {
    stopRequested = true;
    sendResponse({ stopped: true });
  }
});
