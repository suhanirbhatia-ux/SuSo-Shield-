const DEFAULT_API_BASE_URL = "http://localhost:8000";
const apiInput = document.getElementById("api-base-url");
const saveButton = document.getElementById("save-url");
const saveStatus = document.getElementById("save-status");
const scanButton = document.getElementById("scan-email");
const statusMessage = document.getElementById("status");
const resultPanel = document.getElementById("result");
const guardToggle = document.getElementById("click-guard");
const guardCount = document.getElementById("guard-count");

chrome.storage.local.get({ clickGuardEnabled: true }, ({ clickGuardEnabled }) => { guardToggle.checked = clickGuardEnabled !== false; });
guardToggle.addEventListener("change", async () => {
  await chrome.storage.local.set({ clickGuardEnabled: guardToggle.checked });
  try { const tab = await getActiveTab(); chrome.tabs.sendMessage(tab.id, { type: "SET_GUARD", enabled: guardToggle.checked }); } catch {}
});

chrome.storage.local.get({ apiBaseUrl: DEFAULT_API_BASE_URL }, ({ apiBaseUrl }) => {
  apiInput.value = apiBaseUrl;
});

function backendPattern(value) {
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error("Use an HTTP or HTTPS backend URL without embedded credentials.");
  }
  const port = url.port ? `:${url.port}` : "";
  return `${url.protocol}//${url.hostname}${port}/*`;
}

saveButton.addEventListener("click", async () => {
  saveStatus.textContent = "";
  try {
    const value = apiInput.value.trim().replace(/\/+$/, "");
    const pattern = backendPattern(value);
    const hasPermission = await chrome.permissions.contains({ origins: [pattern] });
    if (!hasPermission) {
      const granted = await chrome.permissions.request({ origins: [pattern] });
      if (!granted) throw new Error("Permission for this backend was not granted.");
    }
    await chrome.storage.local.set({ apiBaseUrl: value });
    saveStatus.textContent = "Backend URL saved.";
  } catch (error) {
    saveStatus.textContent = error?.message || "Enter a valid backend URL.";
  }
});

function showError(message) {
  resultPanel.classList.add("hidden");
  statusMessage.className = "status error";
  statusMessage.textContent = message;
}

function sendMessage(type, data = {}) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type, ...data }, (response) => {
      const runtimeError = chrome.runtime.lastError;
      if (runtimeError) reject(new Error(runtimeError.message));
      else resolve(response);
    });
  });
}

function getActiveTab() {
  return new Promise((resolve, reject) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message));
      else if (!tabs[0]?.id) reject(new Error("Could not find the active tab."));
      else resolve(tabs[0]);
    });
  });
}

function extractFromTab(tabId) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, { type: "SUSO_EXTRACT_OPEN_EMAIL" }, (response) => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error("Open Gmail or Outlook Web and select an email first."));
      else if (!response?.ok) reject(new Error(response?.error || "No open email was found."));
      else resolve(response.email);
    });
  });
}

function renderResult(result) {
  const level = String(result.risk_level || "LOW").toUpperCase();
  const badge = document.getElementById("risk-level");
  badge.textContent = level;
  badge.className = `badge ${level.toLowerCase()}`;
  document.getElementById("risk-score").textContent = String(result.risk_score);
  document.getElementById("summary").textContent = result.summary || "No summary was provided.";
  const reasonsList = document.getElementById("reasons");
  reasonsList.replaceChildren();
  const reasons = Array.isArray(result.reasons) ? result.reasons.slice(0, 3) : [];
  if (!reasons.length) {
    const item = document.createElement("li");
    item.textContent = "No specific risk reasons were reported.";
    reasonsList.append(item);
  } else {
    for (const reason of reasons) {
      const item = document.createElement("li");
      item.textContent = reason;
      reasonsList.append(item);
    }
  }
  resultPanel.classList.remove("hidden");
}

scanButton.addEventListener("click", async () => {
  scanButton.disabled = true;
  resultPanel.classList.add("hidden");
  statusMessage.className = "status";
  statusMessage.textContent = "Reading the open email…";
  try {
    const tab = await getActiveTab();
    const email = await extractFromTab(tab.id);
    statusMessage.textContent = "Analyzing email…";
    const response = await sendMessage("SUSO_ANALYZE_EMAIL", { email });
    if (!response?.ok) throw new Error(response?.error || "The analysis request failed.");
    statusMessage.textContent = "Analysis complete.";
    renderResult(response.result);
    const urls = Array.isArray(response.result.urls) ? response.result.urls : [];
    guardCount.textContent = urls.length ? `${urls.length} flagged links in this email` : "";
    chrome.tabs.sendMessage(tab.id, { type: "APPLY_GUARD", urls });
  } catch (error) {
    showError(error?.message || "Could not scan this email.");
  } finally {
    scanButton.disabled = false;
  }
});
