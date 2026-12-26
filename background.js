// Prepared by "The Architect" using an LLM (Gemini).
// Licensed under MIT — includes Terms of Use. Runs 100% locally; no data leaves your browser.

let downloadQueue = [];
let activeCasePrefix = "UYAP_Case";

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "REGISTER_CASE_PREFIX") {
    activeCasePrefix = sanitizePathSegment(msg.casePrefix || "UYAP_Case");
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === "QUEUE_FILENAME") {
    downloadQueue.push({
      folder: msg.folder,
      filename: msg.filename,
      timestamp: Date.now()
    });
    sendResponse({ ok: true, queueLength: downloadQueue.length });
    return;
  }

  if (msg.type === "RESET_QUEUE") {
    downloadQueue = [];
    sendResponse({ ok: true });
    return;
  }
});

chrome.downloads.onDeterminingFilename.addListener((item, suggest) => {
  // Only intercept downloads while a queued item is waiting (within 30 seconds)
  const now = Date.now();
  while (downloadQueue.length > 0 && now - downloadQueue[0].timestamp > 30000) {
    downloadQueue.shift();
  }

  if (downloadQueue.length > 0) {
    const next = downloadQueue.shift();
    const ext = getExtension(item.filename) || "pdf";
    const safeFolder = sanitizePathSegment(next.folder);
    const safeBase = sanitizeFilename(next.filename);
    const targetPath = `Bilirkisilik/${activeCasePrefix}/${safeFolder}/${safeBase}.${ext}`;
    suggest({ filename: targetPath, conflictAction: "uniquify" });
    return;
  }

  suggest({ filename: item.filename, conflictAction: "uniquify" });
});

function getExtension(filename) {
  if (!filename || !filename.includes(".")) return "";
  return filename.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function sanitizePathSegment(str) {
  return String(str || "unsorted")
    .replace(/[<>:"/\\|?*]/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 64);
}

function sanitizeFilename(str) {
  return String(str || "document")
    .replace(/[<>:"/\\|?*]/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 120);
}
