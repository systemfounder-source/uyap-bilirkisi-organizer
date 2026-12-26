// UYAP Bilirkişi Document Organizer - content.js (v1.0.5)
// Prepared by "The Architect" using an LLM (Gemini). MIT License.
// 100% local DevExtreme TreeView automation. Zero telemetry. Zero external calls.

(() => {
  let isRunning = false;
  let stopRequested = false;

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function sendProgress(current, total, detail, status = "running") {
    try {
      chrome.runtime.sendMessage({
        type: "PROGRESS_UPDATE",
        current,
        total,
        detail,
        status,
      });
    } catch (_) {
      // Popup may be closed; ignore silently.
    }
  }

  function normalizeText(str) {
    return (str || "")
      .replace(/\s+/g, " ")
      .trim()
      .toLocaleLowerCase("tr-TR");
  }

  function findTumEvraklarNode() {
    const items = Array.from(document.querySelectorAll("li.dx-treeview-node"));
    for (const li of items) {
      const content = li.querySelector(
        ":scope > .dx-item.dx-treeview-item .dx-treeview-item-content"
      );
      const label =
        li.getAttribute("aria-label") || (content ? content.textContent : "");
      if (normalizeText(label).includes("tüm evraklar")) {
        return li;
      }
    }
    return null;
  }

  async function waitForNodeLoad(li, timeoutMs = 10000) {
    const start = Date.now();
    await sleep(150);
    while (Date.now() - start < timeoutMs) {
      const indicator = li.querySelector(
        ":scope > .dx-item .dx-treeview-node-loadindicator"
      );
      const isLoading =
        indicator && !indicator.classList.contains("dx-state-invisible");
      if (!isLoading) break;
      await sleep(120);
    }
    await sleep(250);
  }

  async function expandAllFolders(rootLi) {
    let expandedCount = 0;
    let pass = 0;
    const maxPasses = 15;

    while (pass < maxPasses && !stopRequested) {
      pass++;
      const allNodes = [
        rootLi,
        ...Array.from(rootLi.querySelectorAll("li.dx-treeview-node")),
      ];
      let foundCollapsed = false;

      for (const li of allNodes) {
        if (stopRequested) break;
        if (li.classList.contains("dx-treeview-node-is-leaf")) continue;

        const isExpanded = li.getAttribute("aria-expanded") === "true";
        const toggle = li.querySelector(
          ":scope > .dx-item .dx-treeview-toggle-item-visibility"
        );

        if (
          toggle &&
          !isExpanded &&
          !toggle.classList.contains("dx-treeview-toggle-item-visibility-opened")
        ) {
          foundCollapsed = true;
          expandedCount++;
          const label = li.getAttribute("aria-label") || "folder";
          sendProgress(0, 0, `Expanding folder (${expandedCount}): ${label}...`, "running");
          toggle.click();
          await waitForNodeLoad(li);
        }
      }

      if (!foundCollapsed) break;
    }

    return expandedCount;
  }

  function extractDocMetadata(leafLi) {
    const ariaLabel = (leafLi.getAttribute("aria-label") || "").trim();
    const titleDiv =
      leafLi.querySelector("div.w-100[title]") ||
      leafLi.querySelector(".dx-treeview-item-content");
    const rawText = (titleDiv ? titleDiv.textContent : ariaLabel)
      .replace(/\s+/g, " ")
      .trim();
    const rawTitleAttr = (titleDiv && titleDiv.getAttribute("title")) || "";

    let dateStr = "0000-00-00";
    const dateMatch =
      rawText.match(/(\d{2})\/(\d{2})\/(\d{4})/) ||
      rawTitleAttr.match(/Onaylandığı Tarih:\s*(\d{2})\/(\d{2})\/(\d{4})/) ||
      rawTitleAttr.match(/Sisteme Gönderildiği Tarih:\s*(\d{2})\/(\d{2})\/(\d{4})/);

    if (dateMatch) {
      dateStr = `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`;
    }

    let docName = rawText
      .replace(/\d{2}\/\d{2}\/\d{4}/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!docName) docName = "Evrak";

    return { docName, dateStr, rawText, rawTitleAttr };
  }

  function categorizeDocument(meta) {
    const haystack = normalizeText(`${meta.docName} ${meta.rawTitleAttr}`);

    if (/rapor|sağlık|sağlik|epikriz|reçete|muayene|hastane|tıp|tip|klinik|lab|tetkik|röntgen|mr|bt|ultrasound|patoloji|heyet/.test(haystack)) {
      return "01_medical";
    }
    if (/sgk|isg|iş güvenliği|risk|eğitim|ortam ölçüm|ramak kala|kaza|müfettiş|denetim|bordro|puantaj|işe giriş|hizmet döküm/.test(haystack)) {
      return "02_ohs_sgk";
    }
    if (/dilekçe|tutanak|karar|celse|tebligat|müzekkere|talimat|bilirkişi|tensip|dava|cevap|beyan|ıslah|istinaf|temyiz|tevzi/.test(haystack)) {
      return "03_court_filings";
    }
    if (/sayman|mutemet|tahsilat|makbuz|harç|gider|avans|fatura|ücret|reddiyat|vezne|dekont|mali/.test(haystack)) {
      return "04_financial_fees";
    }
    if (/kimlik|nüfus|ikametgah|pasaport|ehliyet|sicil|mersis|ticaret|imza sirkü/.test(haystack)) {
      return "05_identity_registry";
    }
    if (/vekaletname|yetki belgesi|azil|temsil|görevlendirme/.test(haystack)) {
      return "06_representation_poa";
    }
    return "09_unsorted";
  }

  function sanitizeFilenamePart(str) {
    return (str || "Evrak")
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
      .replace(/\s+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 80);
  }

  async function runOrganizer(options = {}) {
    if (isRunning) return;
    isRunning = true;
    stopRequested = false;

    const casePrefix = options.casePrefix || "UYAP_Case";
    const delayMs = Math.max(400, Number(options.delayMs) || 1200);

    try {
      await chrome.runtime.sendMessage({ type: "RESET_QUEUE" });
      await chrome.runtime.sendMessage({
        type: "REGISTER_CASE_PREFIX",
        casePrefix,
      });

      const rootLi = findTumEvraklarNode();
      if (!rootLi) {
        sendProgress(
          0,
          0,
          "'Tüm Evraklar' tree node not found. Open Dosya Görüntüleme -> Evrak tab first.",
          "error"
        );
        isRunning = false;
        return;
      }

      sendProgress(0, 0, "Expanding 'Tüm Evraklar' folders...", "running");
      await expandAllFolders(rootLi);

      if (stopRequested) {
        sendProgress(0, 0, "Stopped by user.", "stopped");
        isRunning = false;
        return;
      }

      const leafNodes = Array.from(
        rootLi.querySelectorAll("li.dx-treeview-node.dx-treeview-node-is-leaf")
      );
      const total = leafNodes.length;

      if (total === 0) {
        sendProgress(
          0,
          0,
          "No downloadable document rows found under 'Tüm Evraklar'.",
          "error"
        );
        isRunning = false;
        return;
      }

      const collisionMap = new Map();
      let current = 0;

      for (const leaf of leafNodes) {
        if (stopRequested) break;

        const downloadBtn =
          leaf.querySelector('div[role="button"][title="Evrak İndir"]') ||
          leaf.querySelector('div[role="button"][aria-label*="download"]') ||
          leaf.querySelector(".icon-download")?.closest('div[role="button"]');

        if (!downloadBtn) {
          current++;
          sendProgress(current, total, "Skipped (no download button)", "running");
          continue;
        }

        const meta = extractDocMetadata(leaf);
        const folder = categorizeDocument(meta);
        const safeName = sanitizeFilenamePart(meta.docName);
        const baseKey = `${folder}/${meta.dateStr}_${safeName}`;
        const count = (collisionMap.get(baseKey) || 0) + 1;
        collisionMap.set(baseKey, count);
        const seq = String(count).padStart(2, "0");
        const filename = `${meta.dateStr}_${safeName}_${seq}`;

        await chrome.runtime.sendMessage({
          type: "QUEUE_FILENAME",
          folder,
          filename,
        });

        leaf.scrollIntoView({ block: "center", behavior: "instant" });
        downloadBtn.click();

        current++;
        sendProgress(current, total, `Downloading: ${meta.docName} -> ${folder}/`, "running");

        await sleep(delayMs);
      }

      sendProgress(
        current,
        total,
        stopRequested
          ? `Stopped at ${current}/${total}.`
          : `Done! Triggered ${current}/${total} downloads under Downloads/Bilirkisilik/${sanitizeFilenamePart(casePrefix)}/.`,
        stopRequested ? "stopped" : "done"
      );
    } catch (err) {
      sendProgress(0, 0, `Error: ${err.message || err}`, "error");
    } finally {
      isRunning = false;
    }
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg) return;
    if (msg.type === "START_ORGANIZE") {
      runOrganizer(msg.options || {});
      sendResponse({ ok: true });
      return true;
    }
    if (msg.type === "STOP_ORGANIZE") {
      stopRequested = true;
      sendResponse({ ok: true });
      return true;
    }
  });
})();
