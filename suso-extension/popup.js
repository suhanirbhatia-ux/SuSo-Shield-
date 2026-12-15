const DEFAULT_API_BASE_URL = "http://localhost:8000";
const i18n = globalThis.SuSoI18n;
const apiInput = document.getElementById("api-base-url");
const saveButton = document.getElementById("save-url");
const saveStatus = document.getElementById("save-status");
const scanButton = document.getElementById("scan-email");
const statusMessage = document.getElementById("status");
const resultPanel = document.getElementById("result");
const guardToggle = document.getElementById("click-guard");
const guardCount = document.getElementById("guard-count");
const langEnglish = document.getElementById("lang-en");
const langHindi = document.getElementById("lang-hi");
const langMarathi = document.getElementById("lang-mr");
const plainToggle = document.getElementById("plain-mode");
const findingSections = document.getElementById("finding-sections");
const rememberToggle = document.getElementById("remember-senders");
const senderNote = document.getElementById("sender-note");
const senderNoteLines = document.getElementById("sender-note-lines");
const reportPanel = document.getElementById("report-panel");
let currentResult = null;
let currentSenderMemory = null;

function applyLabels() {
  document.documentElement.lang = i18n.getLang();
  for (const element of document.querySelectorAll("[data-i18n]")) {
    element.textContent = i18n.t(element.dataset.i18n);
  }
  for (const element of document.querySelectorAll("[data-i18n-aria]")) {
    element.setAttribute("aria-label", i18n.t(element.dataset.i18nAria));
  }
  langEnglish.setAttribute("aria-pressed", String(i18n.getLang() === "en"));
  langHindi.setAttribute("aria-pressed", String(i18n.getLang() === "hi"));
  langMarathi.setAttribute("aria-pressed", String(i18n.getLang() === "mr"));
  plainToggle.textContent = i18n.t(i18n.getPlainMode() ? "plainOn" : "plainOff");
  plainToggle.setAttribute("aria-pressed", String(i18n.getPlainMode()));
  if (document.getElementById("official-channel-list")) renderOfficialChannels();
}

chrome.storage.local.get({ clickGuardEnabled: true, apiBaseUrl: DEFAULT_API_BASE_URL, rememberSenders: globalThis.SuSoSenderMemory.DEFAULT_REMEMBER_SENDERS, itReportEmail: "" }, ({ clickGuardEnabled, apiBaseUrl, rememberSenders, itReportEmail }) => {
  guardToggle.checked = clickGuardEnabled !== false;
  apiInput.value = apiBaseUrl;
  rememberToggle.checked = rememberSenders !== false;
  document.getElementById("it-report-email").value = itReportEmail;
  updateEmailButton();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.apiBaseUrl) apiInput.value = changes.apiBaseUrl.newValue || DEFAULT_API_BASE_URL;
  if (changes.clickGuardEnabled) guardToggle.checked = changes.clickGuardEnabled.newValue !== false;
  if (changes.rememberSenders) {
    rememberToggle.checked = changes.rememberSenders.newValue !== false;
    if (!rememberToggle.checked) { currentSenderMemory = null; renderSenderNote(); }
  }
  if (changes.itReportEmail) { document.getElementById("it-report-email").value = changes.itReportEmail.newValue || ""; updateEmailButton(); }
  applyLabels();
  if (currentResult) renderResult(currentResult);
});

langEnglish.addEventListener("click", () => { i18n.setLang("en"); applyLabels(); if (currentResult) renderResult(currentResult); });
langHindi.addEventListener("click", () => { i18n.setLang("hi"); applyLabels(); if (currentResult) renderResult(currentResult); });
langMarathi.addEventListener("click", () => { i18n.setLang("mr"); applyLabels(); if (currentResult) renderResult(currentResult); });
plainToggle.addEventListener("click", () => { i18n.setPlainMode(!i18n.getPlainMode()); applyLabels(); if (currentResult) renderResult(currentResult); });

guardToggle.addEventListener("change", async () => {
  await chrome.storage.local.set({ clickGuardEnabled: guardToggle.checked });
  try { const tab = await getActiveTab(); chrome.tabs.sendMessage(tab.id, { type: "SET_GUARD", enabled: guardToggle.checked }); } catch { }
});

function backendPattern(value) {
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new Error(i18n.t("backendCredential"));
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
      if (!granted) throw new Error(i18n.t("permissionDenied"));
    }
    await chrome.storage.local.set({ apiBaseUrl: value });
    saveStatus.textContent = i18n.t("saved");
  } catch (error) {
    saveStatus.textContent = error?.message || i18n.t("invalidUrl");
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
      else if (!tabs[0]?.id) reject(new Error(i18n.t("couldNotFindTab")));
      else resolve(tabs[0]);
    });
  });
}

function extractFromTab(tabId) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, { type: "SUSO_EXTRACT_OPEN_EMAIL" }, (response) => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(i18n.t("openWebmail")));
      else if (!response?.ok) reject(new Error(response?.error || i18n.t("openEmail")));
      else resolve(response.email);
    });
  });
}

function appendPlainNote(parent, explanation) {
  if (!i18n.getPlainMode()) return;
  const note = document.createElement("div");
  note.className = "plain-note";
  const label = document.createElement("strong");
  label.textContent = i18n.t("simpleWords");
  note.append(label);
  for (const [key, labelKey] of [["title", null], ["what", "what"], ["todo", "todo"]]) {
    const line = document.createElement(key === "title" ? "p" : "p");
    if (labelKey) {
      const heading = document.createElement("b");
      heading.textContent = `${i18n.t(labelKey)}: `;
      line.append(heading);
    }
    line.append(document.createTextNode(String(explanation?.[key] || "")));
    note.append(line);
  }
  parent.append(note);
}

function renderSenderNote() {
  senderNoteLines.replaceChildren();
  if (!rememberToggle.checked || !currentSenderMemory?.history) { senderNote.classList.add("hidden"); return; }
  currentSenderMemory.note = globalThis.SuSoSenderMemory.buildMemoryNote(currentSenderMemory.history, (key, values = {}) => i18n.t(key, values));
  senderNote.classList.remove("hidden");
  for (const lineText of currentSenderMemory.note.lines) {
    const line = document.createElement("p"); line.className = "sender-note-line"; line.textContent = lineText; senderNoteLines.append(line);
  }
}

function reportOptions() {
  return {
    sender: document.getElementById("report-sender").checked,
    subject: document.getElementById("report-subject").checked,
    urls: document.getElementById("report-urls").checked,
    evidence: document.getElementById("report-evidence").checked,
    analysisId: document.getElementById("report-id").checked
  };
}

function updateReportPreview() {
  try {
    if (!currentResult) return;
    const result = { ...currentResult, email: { ...(currentResult.email || {}) } };
    if (result.email.sender) result.email.sender = globalThis.SuSoSenderMemory.normalizeSender(result.email.sender) || "";
    document.getElementById("report-preview").value = globalThis.SuSoReport.buildSummary(result, reportOptions());
  } catch { document.getElementById("report-preview").value = ""; }
}

const emailAddressPattern = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
function updateEmailButton() {
  const value = document.getElementById("it-report-email").value.trim();
  const valid = emailAddressPattern.test(value);
  document.getElementById("email-report").disabled = !valid;
  const hint = document.getElementById("it-email-hint");
  hint.textContent = value && !valid ? i18n.t("invalidItEmail") : i18n.t("addItEmail");
  hint.classList.toggle("hidden", valid);
}

function renderOfficialChannels() {
  const list = document.getElementById("official-channel-list"); list.replaceChildren();
  for (const channel of globalThis.SuSoReportConfig.OFFICIAL_CHANNELS) {
    const card = document.createElement("article"); card.className = "official-channel";
    const name = document.createElement("span"); name.className = "official-channel-name"; name.textContent = channel.name; card.append(name);
    for (const detail of [channel.phone, channel.email, channel.url, channel.note].filter(Boolean)) {
      const line = document.createElement("p"); line.className = "official-channel-detail"; line.textContent = detail; card.append(line);
    }
    const actions = document.createElement("div"); actions.className = "official-channel-actions";
    const copy = document.createElement("button"); copy.className = "subtle-button"; copy.type = "button"; copy.textContent = i18n.t("copy");
    copy.addEventListener("click", async () => { try { await navigator.clipboard.writeText([channel.phone, channel.email, channel.url].filter(Boolean).join(" · ")); copy.textContent = i18n.t("copied"); } catch { copy.textContent = i18n.t("copyFailed"); } });
    actions.append(copy);
    if (channel.url) { const open = document.createElement("button"); open.className = "subtle-button"; open.type = "button"; open.textContent = i18n.t("open"); open.addEventListener("click", async () => { try { await chrome.tabs.create({ url: channel.url }); } catch { document.getElementById("report-status").textContent = i18n.t("openFailed"); } }); actions.append(open); }
    card.append(actions); list.append(card);
  }
}

renderOfficialChannels();
for (const id of ["report-sender", "report-subject", "report-urls", "report-evidence", "report-id"]) document.getElementById(id).addEventListener("change", updateReportPreview);
document.getElementById("report-open").addEventListener("click", () => { reportPanel.classList.remove("hidden"); document.getElementById("report-open").classList.add("hidden"); updateReportPreview(); });
document.getElementById("report-close").addEventListener("click", () => { reportPanel.classList.add("hidden"); document.getElementById("report-open").classList.remove("hidden"); });
document.getElementById("it-report-email").addEventListener("input", () => {
  const input = document.getElementById("it-report-email"); const value = input.value.trim();
  updateEmailButton(); input.setCustomValidity(value && !emailAddressPattern.test(value) ? i18n.t("invalidItEmail") : "");
  chrome.storage.local.set({ itReportEmail: value }).catch(() => {});
});
document.getElementById("copy-summary").addEventListener("click", async () => {
  const preview = document.getElementById("report-preview"); const status = document.getElementById("report-status");
  try { await navigator.clipboard.writeText(preview.value); status.textContent = i18n.t("copied"); }
  catch { preview.focus(); preview.select(); status.textContent = i18n.t("copyFailed"); }
});
document.getElementById("email-report").addEventListener("click", async () => {
  const email = document.getElementById("it-report-email").value.trim();
  if (!emailAddressPattern.test(email)) return;
  const draft = globalThis.SuSoReport.buildMailto(email, document.getElementById("report-preview").value);
  document.getElementById("report-status").textContent = draft.truncated ? i18n.t("truncated") : "";
  try { await chrome.tabs.create({ url: draft.url }); }
  catch { document.getElementById("report-status").textContent = i18n.t("openFailed"); }
});
document.getElementById("remember-senders").addEventListener("change", async () => {
  try { await chrome.storage.local.set({ rememberSenders: rememberToggle.checked }); } catch { }
  if (!rememberToggle.checked) { currentSenderMemory = null; renderSenderNote(); }
});
document.getElementById("clear-senders").addEventListener("click", () => document.getElementById("clear-confirm").classList.remove("hidden"));
document.getElementById("cancel-clear").addEventListener("click", () => document.getElementById("clear-confirm").classList.add("hidden"));
document.getElementById("confirm-clear").addEventListener("click", async () => {
  try { await chrome.storage.local.remove("senderMemory"); currentSenderMemory = null; renderSenderNote(); } catch { }
  document.getElementById("clear-confirm").classList.add("hidden");
});
document.getElementById("forget-sender").addEventListener("click", async () => {
  if (currentSenderMemory?.sender) await globalThis.SuSoSenderMemory.forgetSender(currentSenderMemory.sender);
  currentSenderMemory = null; renderSenderNote();
});

function addSection(title, entries, buildEntry) {
  const section = document.createElement("section");
  section.className = "finding-section";
  const heading = document.createElement("h2");
  heading.textContent = title;
  section.append(heading);
  if (!entries.length) {
    const empty = document.createElement("p");
    empty.className = "backend-line";
    empty.textContent = i18n.t("noFindings");
    section.append(empty);
  } else {
    for (const entry of entries) section.append(buildEntry(entry));
  }
  findingSections.append(section);
}

function textLine(parent, label, value) {
  const line = document.createElement("p");
  line.className = "backend-line";
  line.textContent = label ? `${label}: ${value ?? ""}` : String(value ?? "");
  parent.append(line);
}

function renderResult(result) {
  currentResult = result;
  applyLabels();
  const level = String(result.risk_level || "LOW");
  const badge = document.getElementById("risk-level");
  badge.textContent = level;
  badge.className = `badge ${level.toLowerCase()}`;
  document.getElementById("risk-score").textContent = String(result.risk_score);
  document.getElementById("summary").textContent = result.summary || i18n.t("noSummary");
  document.getElementById("risk-plain-note")?.remove();
  if (i18n.getPlainMode()) {
    const note = document.createElement("div");
    note.id = "risk-plain-note";
    note.className = "plain-note";
    const label = document.createElement("strong"); label.textContent = i18n.t("simpleWords");
    const description = document.createElement("p"); description.textContent = i18n.glossary("riskLevel", level);
    note.append(label, description);
    document.querySelector(".score-row").after(note);
  }
  const reasonsList = document.getElementById("reasons");
  reasonsList.replaceChildren();
  const reasons = Array.isArray(result.reasons) ? result.reasons.slice(0, 3) : [];
  if (!reasons.length) {
    const item = document.createElement("li"); item.textContent = i18n.t("noReasons"); reasonsList.append(item);
  } else {
    for (const reason of reasons) { const item = document.createElement("li"); item.textContent = reason; reasonsList.append(item); }
  }
  findingSections.replaceChildren();
  const headers = result.headers || {};
  const auth = ["spf", "dkim", "dmarc"].map((key) => ({ key, ...(headers[key] || {}) }));
  addSection(i18n.t("authentication"), auth, (entry) => {
    const card = document.createElement("article"); card.className = "finding-card";
    textLine(card, entry.key.toUpperCase(), `${entry.status || ""} · ${entry.source || ""}`);
    textLine(card, i18n.t("original"), entry.details || "");
    if (i18n.getPlainMode()) {
      appendPlainNote(card, { title: entry.status || "", what: i18n.glossary("authStatus", entry.status), todo: i18n.glossary("authSource", entry.source) });
    }
    return card;
  });
  const routing = headers.routing || {};
  addSection(i18n.t("routing"), [routing], (entry) => {
    const card = document.createElement("article"); card.className = "finding-card";
    textLine(card, i18n.t("original"), entry.details || "");
    for (const finding of Array.isArray(entry.findings) ? entry.findings : []) textLine(card, null, finding);
    if (i18n.getPlainMode()) appendPlainNote(card, { title: entry.status || "", what: i18n.glossary("routingStatus", entry.status), todo: i18n.getLang() === "hi" ? "ईमेल में दिए link या contact पर भरोसा करने से पहले अलग से जाँचें।" : "Check independently before trusting links or contact details in the email." });
    return card;
  });
  const urls = Array.isArray(result.urls) ? result.urls : [];
  addSection(i18n.t("urls"), urls, (entry) => {
    const card = document.createElement("article"); card.className = "finding-card";
    textLine(card, null, entry.description || "");
    textLine(card, i18n.t("evidence"), entry.evidence || "");
    textLine(card, "URL", entry.url || "");
    textLine(card, i18n.t("severityLabel"), entry.severity || "");
    textLine(card, i18n.t("redirectStatus"), entry.redirect_status || "");
    if (i18n.getPlainMode()) {
      const explanation = { ...i18n.explain(entry.finding_type) };
      explanation.todo = `${explanation.todo} ${i18n.glossary("severity", entry.severity)} ${i18n.glossary("redirectStatus", entry.redirect_status)}`;
      appendPlainNote(card, explanation);
    }
    return card;
  });
  const content = Array.isArray(result.content_findings) ? result.content_findings : [];
  addSection(i18n.t("content"), content, (entry) => {
    const card = document.createElement("article"); card.className = "finding-card";
    textLine(card, null, entry.description || "");
    textLine(card, i18n.t("evidence"), entry.evidence || "");
    textLine(card, i18n.t("severityLabel"), entry.severity || "");
    if (i18n.getPlainMode()) appendPlainNote(card, i18n.explain(entry.finding_type));
    return card;
  });
  renderSenderNote();
  document.getElementById("report-open").classList.remove("hidden");
  reportPanel.classList.add("hidden");
  document.getElementById("report-open").classList.remove("hidden");
  updateReportPreview();
  resultPanel.classList.remove("hidden");
}

scanButton.addEventListener("click", async () => {
  scanButton.disabled = true;
  currentResult = null;
  resultPanel.classList.add("hidden");
  statusMessage.className = "status";
  statusMessage.textContent = i18n.t("reading");
  try {
    const tab = await getActiveTab();
    const email = await extractFromTab(tab.id);
    currentSenderMemory = null;
    senderNote.classList.add("hidden");
    reportPanel.classList.add("hidden");
    document.getElementById("report-open").classList.add("hidden");
    statusMessage.textContent = i18n.t("analyzing");
    const response = await sendMessage("SUSO_ANALYZE_EMAIL", { email });
    if (!response?.ok) throw new Error(response?.error || i18n.t("analysisFailed"));
    statusMessage.textContent = i18n.t("complete");
    currentSenderMemory = await globalThis.SuSoSenderMemory.recordResult(response.result, email);
    renderResult(response.result);
    const urls = Array.isArray(response.result.urls) ? response.result.urls : [];
    guardCount.textContent = urls.length ? `${urls.length} ${i18n.t("flaggedLinks")}` : "";
    chrome.tabs.sendMessage(tab.id, { type: "APPLY_GUARD", urls });
  } catch (error) {
    showError(error?.message || i18n.t("couldNotScan"));
  } finally {
    scanButton.disabled = false;
  }
});

i18n.ready.then(applyLabels);
