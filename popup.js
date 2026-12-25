// Prepared by "The Architect" using an LLM (Gemini).
// Licensed under MIT — includes Terms of Use. Runs 100% locally; no data leaves your browser.

const termsView = document.getElementById("termsView");
const mainView = document.getElementById("mainView");
const acceptTermsChk = document.getElementById("acceptTermsChk");
const acceptTermsBtn = document.getElementById("acceptTermsBtn");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const casePrefixInput = document.getElementById("casePrefix");
const delayMsInput = document.getElementById("delayMs");
const statusBox = document.getElementById("statusBox");

chrome.storage.local.get(["acceptedTerms"], (res) => {
  if (res.acceptedTerms) {
    mainView.classList.remove("hidden");
  } else {
    termsView.classList.remove("hidden");
  }
});

acceptTermsChk.addEventListener("change", () => {
  acceptTermsBtn.disabled = !acceptTermsChk.checked;
});

acceptTermsBtn.addEventListener("click", () => {
  chrome.storage.local.set({ acceptedTerms: true }, () => {
    termsView.classList.add("hidden");
    mainView.classList.remove("hidden");
  });
});

startBtn.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) {
    statusBox.textContent = "No active browser tab found.";
    return;
  }

  startBtn.classList.add("hidden");
  stopBtn.classList.remove("hidden");
  statusBox.textContent = "Starting crawler inside 'Tüm Evraklar'...";

  chrome.tabs.sendMessage(
    tab.id,
    {
      type: "START_ORGANIZE",
      options: {
        casePrefix: casePrefixInput.value.trim() || "UYAP_Case",
        delayMs: Number(delayMsInput.value) || 1200
      }
    },
    (resp) => {
      if (chrome.runtime.lastError) {
        statusBox.textContent = "Could not connect to UYAP tab. Make sure you are on uyap.gov.tr and refresh once.";
        startBtn.classList.remove("hidden");
        stopBtn.classList.add("hidden");
      }
    }
  );
});

stopBtn.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.id) {
    chrome.tabs.sendMessage(tab.id, { type: "STOP_ORGANIZE" });
  }
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type !== "PROGRESS_UPDATE") return;
  statusBox.textContent = `[${msg.current}/${msg.total}] ${msg.detail}`;
  if (msg.status === "done" || msg.status === "error" || msg.status === "stopped") {
    startBtn.classList.remove("hidden");
    stopBtn.classList.add("hidden");
  }
});
