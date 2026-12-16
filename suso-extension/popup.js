const DEFAULT_API_BASE_URL = "http://localhost:8000";
const i18n = globalThis.SuSoI18n;
const apiInput = document.getElementById("api-base-url");
const saveButton = document.getElementById("save-url");
const saveStatus = document.getElementById("save-status");
const scanButton = document.getElementById("scan-email");
const autoScanToggle = document.getElementById("auto-scan-toggle");
const autoScanHelper = document.getElementById("auto-scan-helper");
const autoScanResultNote = document.getElementById("auto-scan-result-note");
const statusMessage = document.getElementById("status");
const resultPanel = document.getElementById("result");
const guardToggle = document.getElementById("click-guard");
const guardCount = document.getElementById("guard-count");
const langEnglish = document.getElementById("lang-en");
const langHindi = document.getElementById("lang-hi");
const langMarathi = document.getElementById("lang-mr");
const advancedToggle = document.getElementById("advanced-view");
const themeSelect = document.getElementById("theme-mode");
const findingSections = document.getElementById("finding-sections");
const advancedSections = document.getElementById("advanced-sections");
const rememberToggle = document.getElementById("remember-senders");
const senderNote = document.getElementById("sender-note");
const senderNoteLines = document.getElementById("sender-note-lines");
const reportPanel = document.getElementById("report-panel");
let currentResult = null;
let currentSenderMemory = null;
let autoResultShown = false;
let currentApiBaseUrl = DEFAULT_API_BASE_URL;

globalThis.SuSoTheme.initializePopup().then((mode) => { themeSelect.value = mode; });
themeSelect.addEventListener("change", () => globalThis.SuSoTheme.setMode(themeSelect.value));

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
  advancedToggle.checked = i18n.getAdvancedView();
  advancedToggle.nextElementSibling.textContent = i18n.t(i18n.getAdvancedView() ? "advancedOn" : "advancedOff");
  if (autoResultShown) scanButton.textContent = i18n.t("scanAgain");
  if (document.getElementById("official-channel-list")) renderOfficialChannels();
}

function localHost(url) { try { return ["localhost", "127.0.0.1", "::1"].includes(new URL(url).hostname); } catch { return false; } }
function updateAutoHelper() { let host = "unknown"; try { host = new URL(currentApiBaseUrl).host; } catch { } autoScanHelper.textContent = i18n.t("autoScanHelper", { host }); }
chrome.storage.local.get({ clickGuardEnabled: true, apiBaseUrl: DEFAULT_API_BASE_URL, autoScan: undefined, rememberSenders: globalThis.SuSoSenderMemory.DEFAULT_REMEMBER_SENDERS, itReportEmail: "" }, ({ clickGuardEnabled, apiBaseUrl, autoScan, rememberSenders, itReportEmail }) => {
  guardToggle.checked = clickGuardEnabled !== false;
  apiInput.value = apiBaseUrl;
  currentApiBaseUrl = apiBaseUrl || DEFAULT_API_BASE_URL;
  autoScanToggle.checked = autoScan === undefined ? localHost(currentApiBaseUrl) : autoScan === true;
  updateAutoHelper();
  rememberToggle.checked = rememberSenders !== false;
  document.getElementById("it-report-email").value = itReportEmail;
  updateEmailButton();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.apiBaseUrl) apiInput.value = changes.apiBaseUrl.newValue || DEFAULT_API_BASE_URL;
  if (changes.apiBaseUrl) { currentApiBaseUrl = changes.apiBaseUrl.newValue || DEFAULT_API_BASE_URL; updateAutoHelper(); if (changes.apiBaseUrl.newValue && !localHost(currentApiBaseUrl)) chrome.storage.local.get({ autoScan: undefined }, ({ autoScan }) => { if (autoScan === undefined) autoScanToggle.checked = false; }); }
  if (changes.autoScan) autoScanToggle.checked = changes.autoScan.newValue === undefined ? localHost(currentApiBaseUrl) : changes.autoScan.newValue === true;
  if (changes.clickGuardEnabled) guardToggle.checked = changes.clickGuardEnabled.newValue !== false;
  if (changes.themeMode) themeSelect.value = changes.themeMode.newValue || "auto";
  if (changes.rememberSenders) {
    rememberToggle.checked = changes.rememberSenders.newValue !== false;
    if (!rememberToggle.checked) { currentSenderMemory = null; renderSenderNote(); }
  }
  if (changes.itReportEmail) { document.getElementById("it-report-email").value = changes.itReportEmail.newValue || ""; updateEmailButton(); }
  if (changes.advancedView) advancedToggle.checked = changes.advancedView.newValue === true;
  applyLabels();
  if (currentResult) renderResult(currentResult);
});

autoScanToggle.addEventListener("change", () => chrome.storage.local.set({ autoScan: autoScanToggle.checked }));
async function restoreAutoResult() {
  try {
    const tab = await getActiveTab();
    const status = await sendMessage("AUTOSCAN_STATUS", { tabId: tab.id });
    if (status?.state === "scanning") { statusMessage.textContent = i18n.t("analysing"); return; }
    if (status?.state === "offline") { statusMessage.textContent = i18n.t("backendUnavailable"); return; }
    if (status?.state === "done" && status.result) {
      autoResultShown = true; renderResult(status.result); autoScanResultNote.classList.remove("hidden");
      autoScanResultNote.textContent = i18n.t("scannedAutomatically", { time: new Date(status.t).toLocaleTimeString() });
      scanButton.textContent = i18n.t("scanAgain");
      chrome.storage.local.get({ autoScanNoticeSeen: false }, async ({ autoScanNoticeSeen }) => {
        if (autoScanNoticeSeen) return;
        const host = (() => { try { return new URL(currentApiBaseUrl).host; } catch { return ""; } })();
        statusMessage.textContent = i18n.t(localHost(currentApiBaseUrl) ? "autoNoticeLocal" : "autoNoticeRemote", { host });
        await chrome.storage.local.set({ autoScanNoticeSeen: true });
      });
    }
  } catch { }
}

langEnglish.addEventListener("click", () => { i18n.setLang("en"); applyLabels(); if (currentResult) renderResult(currentResult); });
langHindi.addEventListener("click", () => { i18n.setLang("hi"); applyLabels(); if (currentResult) renderResult(currentResult); });
langMarathi.addEventListener("click", () => { i18n.setLang("mr"); applyLabels(); if (currentResult) renderResult(currentResult); });
advancedToggle.addEventListener("change", () => { i18n.setAdvancedView(advancedToggle.checked); applyLabels(); if (currentResult) renderResult(currentResult); });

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

function appendEvidence(parent, value) {
  try {
    const full = String(value ?? "");
    const evidence = document.createElement("code"); evidence.className = "evidence-tag";
    const canExpand = full.length > 240;
    let expanded = !canExpand;
    evidence.textContent = canExpand ? `${full.slice(0, 240)}…` : full;
    parent.append(evidence);
    if (!canExpand) return;
    const toggle = document.createElement("button"); toggle.className = "evidence-toggle"; toggle.type = "button";
    toggle.textContent = i18n.t("showFull"); toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => {
      expanded = !expanded;
      evidence.textContent = expanded ? full : `${full.slice(0, 240)}…`;
      evidence.classList.toggle("expanded", expanded);
      toggle.textContent = i18n.t(expanded ? "showLess" : "showFull");
      toggle.setAttribute("aria-expanded", String(expanded));
    });
    parent.append(toggle);
  } catch { textLine(parent, i18n.t("evidence"), String(value ?? "")); }
}

function appendFindingHeading(parent, entry) {
  try {
    const row = document.createElement("div"); row.className = "finding-heading";
    const severityValue = String(entry.severity ?? "");
    const chip = document.createElement("span"); chip.className = `severity-chip ${severityValue.toLowerCase()}`;
    chip.append(globalThis.SuSoGauge.createLevelIcon(severityValue));
    const severity = document.createElement("span"); severity.textContent = severityValue; chip.append(severity);
    const type = String(entry.finding_type ?? "");
    const localized = i18n.EXPLANATIONS?.[i18n.getLang()]?.[type]?.title;
    const title = document.createElement("span"); title.className = "finding-type"; title.textContent = localized || type;
    row.append(chip, title);
    if (localized && localized !== type) {
      const raw = document.createElement("code"); raw.className = "finding-type-raw"; raw.textContent = type; row.append(raw);
    }
    parent.append(row);
  } catch {
    textLine(parent, i18n.t("severityLabel"), String(entry.severity ?? ""));
    textLine(parent, null, String(entry.finding_type ?? ""));
  }
}

function appendDescription(parent, value) {
  const description = document.createElement("p"); description.className = "backend-line"; description.textContent = String(value ?? ""); parent.append(description);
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

async function manualCacheKey(tab, email) {
  const provider = (() => { try { return new URL(tab.url).hostname === "mail.google.com" ? "gmail" : "outlook"; } catch { return "unknown"; } })();
  try {
    const u = new URL(tab.url);
    const id = provider === "gmail" ? u.hash.match(/\/([A-Za-z0-9_-]{8,})\/?$/)?.[1] : u.pathname.match(/\/id\/([^/]+)/i)?.[1];
    if (id) return `${provider}|${id}`;
  } catch { }
  const value = `${email.sender || ""}|${email.date || ""}|${email.subject || ""}|${String(email.body || "").slice(0, 500)}`;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return `${provider}|${[...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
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
  advancedSections.append(section);
}

function textLine(parent, label, value) {
  const line = document.createElement("p");
  line.className = "backend-line";
  line.textContent = label ? `${label}: ${value ?? ""}` : String(value ?? "");
  parent.append(line);
}

function renderAdvancedDashboard(result) {
  currentResult = result;
  applyLabels();
  const level = String(result.risk_level ?? "");
  const gauge = document.getElementById("risk-gauge");
  try {
    if (!globalThis.SuSoGauge.renderRiskGauge(gauge, result, i18n)) throw new Error("Gauge unavailable");
  } catch {
    const fallback = document.createElement("div"); fallback.className = "risk-gauge-level";
    const rawLevel = document.createElement("strong"); rawLevel.textContent = level;
    const rawScore = document.createElement("span");
    rawScore.textContent = typeof result.risk_score === "number" && Number.isFinite(result.risk_score) ? `${result.risk_score}/100` : i18n.t("scoreUnavailable");
    fallback.append(rawLevel, rawScore); gauge.replaceChildren(fallback);
  }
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
  const reasons = Array.isArray(result.reasons) ? result.reasons : [];
  if (!reasons.length) {
    const item = document.createElement("li"); item.textContent = i18n.t("noReasons"); reasonsList.append(item);
  } else {
    for (const reason of reasons) { const item = document.createElement("li"); item.textContent = reason; reasonsList.append(item); }
  }
  advancedSections.replaceChildren();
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
    appendEvidence(card, entry.evidence);
    appendFindingHeading(card, entry);
    appendDescription(card, entry.description);
    textLine(card, "URL", entry.url ?? "");
    textLine(card, i18n.t("redirectStatus"), entry.redirect_status ?? "");
    if (i18n.getPlainMode()) {
      const explanation = { ...i18n.explain(entry.finding_type) };
      explanation.todo = `${explanation.todo} ${i18n.glossary("severity", entry.severity)} ${i18n.glossary("redirectStatus", entry.redirect_status)}`;
      appendPlainNote(card, explanation);
    }
    const anatomyToggle = document.createElement("button");
    anatomyToggle.className = "anatomy-toggle";
    anatomyToggle.type = "button";
    anatomyToggle.textContent = i18n.t("linkAnatomy");
    anatomyToggle.setAttribute("aria-expanded", "false");
    const anatomyView = document.createElement("div");
    anatomyView.className = "anatomy-view hidden";
    anatomyToggle.addEventListener("click", () => {
      const open = anatomyToggle.getAttribute("aria-expanded") !== "true";
      anatomyToggle.setAttribute("aria-expanded", String(open));
      anatomyToggle.textContent = i18n.t(open ? "linkAnatomyHide" : "linkAnatomy");
      anatomyView.classList.toggle("hidden", !open);
      if (open) globalThis.SuSoUrlAnatomyUi.renderUrlAnatomy(anatomyView, globalThis.SuSoUrlAnatomy.parseUrlAnatomy(entry.url), entry, i18n);
      else anatomyView.replaceChildren();
    });
    card.append(anatomyToggle, anatomyView);
    return card;
  });
  const content = Array.isArray(result.content_findings) ? result.content_findings : [];
  addSection(i18n.t("content"), content, (entry) => {
    const card = document.createElement("article"); card.className = "finding-card";
    appendEvidence(card, entry.evidence);
    appendFindingHeading(card, entry);
    appendDescription(card, entry.description);
    if (i18n.getPlainMode()) appendPlainNote(card, i18n.explain(entry.finding_type));
    return card;
  });
  addSection(i18n.t("limitations"), Array.isArray(result.limitations) ? result.limitations : [], (entry) => {
    const card = document.createElement("article"); card.className = "finding-card";
    textLine(card, null, entry);
    return card;
  });
  renderSenderNote();
  document.getElementById("report-open").classList.remove("hidden");
  reportPanel.classList.add("hidden");
  document.getElementById("report-open").classList.remove("hidden");
  updateReportPreview();
  resultPanel.classList.remove("hidden");
}

let selectedProblemTab = "all";
function headlineKey(level) {
  return ({ LOW: "levelHeadlineLow", MEDIUM: "levelHeadlineMedium", HIGH: "levelHeadlineHigh", CRITICAL: "levelHeadlineCritical" })[level] || "";
}
function severityLabel(value) {
  const key = ({ LOW: "levelLow", MEDIUM: "levelMedium", HIGH: "levelHigh" })[String(value || "").toUpperCase()];
  return key ? i18n.t(key) : i18n.t("warningSign");
}
function appendDefaultProblem(entry, kind) {
  const card = document.createElement("article"); card.className = "finding-card problem-card";
  let explanation;
  let title;
  if (kind === "header") {
    const routing = entry.problemKind === "routing";
    explanation = i18n.explain(routing ? "ROUTING_REVIEW" : "AUTH_FAIL");
    title = explanation.title;
    const chip = document.createElement("span"); chip.className = "severity-chip unknown";
    chip.append(globalThis.SuSoGauge.createLevelIcon("UNKNOWN"));
    const text = document.createElement("span"); text.textContent = i18n.t("warningSign"); chip.append(text); card.append(chip);
  } else {
    explanation = i18n.explain(entry.finding_type);
    title = explanation.title;
    const chip = document.createElement("span"); chip.className = `severity-chip ${String(entry.severity || "").toLowerCase()}`;
    chip.append(globalThis.SuSoGauge.createLevelIcon(entry.severity));
    const text = document.createElement("span"); text.textContent = severityLabel(entry.severity); chip.append(text); card.append(chip);
  }
  const heading = document.createElement("h3"); heading.className = "problem-title"; heading.textContent = title; card.append(heading);
  if (kind !== "header" && entry.evidence) {
    const label = document.createElement("p"); label.className = "evidence-label"; label.textContent = i18n.t("fromEmail"); card.append(label);
    const evidence = document.createElement("code"); evidence.className = "evidence-tag"; evidence.textContent = String(entry.evidence); card.append(evidence);
    const showEmail = document.createElement("button"); showEmail.type = "button"; showEmail.className = "subtle-button"; showEmail.textContent = i18n.t("showInEmail");
    showEmail.addEventListener("click", async () => {
      try {
        const tab = await getActiveTab();
        chrome.tabs.sendMessage(tab.id, { type: "SUSO_SHOW_EVIDENCE", evidence: String(entry.evidence) }, (response) => {
          const error = chrome.runtime.lastError;
          if (error || !response?.ok) statusMessage.textContent = i18n.t("couldNotHighlight");
        });
      } catch { statusMessage.textContent = i18n.t("couldNotHighlight"); }
    });
    card.append(showEmail);
  }
  const what = document.createElement("p"); what.className = "problem-explanation";
  const whatLabel = document.createElement("strong"); whatLabel.textContent = `${i18n.t("whatMeans")}: `;
  what.append(whatLabel, document.createTextNode(String(explanation.what || "")));
  const todo = document.createElement("p"); todo.className = "problem-advice";
  const todoLabel = document.createElement("strong"); todoLabel.textContent = `${i18n.t("whatTodo")}: `;
  todo.append(todoLabel, document.createTextNode(String(explanation.todo || "")));
  card.append(what, todo);
  if (kind === "url") {
    const toggle = document.createElement("button"); toggle.className = "anatomy-toggle"; toggle.type = "button"; toggle.textContent = i18n.t("linkAnatomy");
    toggle.setAttribute("aria-expanded", "false");
    const view = document.createElement("div"); view.className = "anatomy-view hidden";
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open)); toggle.textContent = i18n.t(open ? "linkAnatomyHide" : "linkAnatomy");
      view.classList.toggle("hidden", !open);
      if (open) globalThis.SuSoUrlAnatomyUi.renderUrlAnatomy(view, globalThis.SuSoUrlAnatomy.parseUrlAnatomy(entry.url), entry, i18n);
      else view.replaceChildren();
    });
    card.append(toggle, view);
  }
  return card;
}

function renderProblemTab(classification) {
  const tabs = document.getElementById("problem-tabs"); tabs.replaceChildren();
  const groups = {
    all: { label: "tabAll", entries: [...classification.headerProblems.map((entry) => ({ entry, kind: "header" })), ...classification.urlProblems.map((entry) => ({ entry, kind: "url" })), ...classification.contentProblems.map((entry) => ({ entry, kind: "content" }))] },
    headers: { label: "tabHeaders", entries: classification.headerProblems.map((entry) => ({ entry, kind: "header" })) },
    urls: { label: "tabUrls", entries: classification.urlProblems.map((entry) => ({ entry, kind: "url" })) },
    content: { label: "tabContent", entries: classification.contentProblems.map((entry) => ({ entry, kind: "content" })) }
  };
  for (const [key, group] of Object.entries(groups)) {
    const button = document.createElement("button"); button.type = "button"; button.className = "problem-tab";
    button.setAttribute("role", "tab"); button.setAttribute("aria-selected", String(selectedProblemTab === key));
    button.textContent = `${i18n.t(group.label)} (${group.entries.length})`;
    button.addEventListener("click", () => { selectedProblemTab = key; renderProblemTab(classification); });
    tabs.append(button);
  }
  const list = findingSections; list.replaceChildren();
  const entries = groups[selectedProblemTab]?.entries || groups.all.entries;
  if (!entries.length) {
    const empty = document.createElement("p"); empty.className = "empty-problems"; empty.textContent = i18n.t("emptyProblems"); list.append(empty); return;
  }
  for (const { entry, kind } of entries) list.append(appendDefaultProblem(entry, kind));
}

function renderResult(result) {
  currentResult = result;
  applyLabels();
  const level = String(result?.risk_level ?? "");
  try { if (!globalThis.SuSoGauge.renderRiskGauge(document.getElementById("risk-gauge"), result, i18n)) throw new Error("Gauge unavailable"); }
  catch { document.getElementById("risk-gauge").replaceChildren(); }
  const key = headlineKey(level);
  const headline = document.getElementById("level-headline"); headline.textContent = key ? i18n.t(key) : "";
  headline.classList.toggle("hidden", !key);
  const model = globalThis.SuSoViewModel.buildDefaultViewModel(result);
  const classification = globalThis.SuSoProblems.classifyResult(result);
  const noResult = document.getElementById("no-result-line");
  noResult.textContent = classification.noResultCount ? i18n.t("noResultLine", { n: classification.noResultCount }) : "";
  noResult.classList.toggle("hidden", classification.noResultCount === 0);
  document.getElementById("risk-plain-note")?.remove();
  const advanced = i18n.getAdvancedView();
  document.getElementById("problem-tabs").classList.toggle("hidden", advanced);
  findingSections.classList.toggle("hidden", advanced);
  document.getElementById("advanced-dashboard").classList.toggle("hidden", !advanced);
  if (advanced) renderAdvancedDashboard(result);
  else {
    renderProblemTab(model.problems);
    renderSenderNote();
    reportPanel.classList.add("hidden");
    document.getElementById("report-open").classList.remove("hidden");
    updateReportPreview();
    resultPanel.classList.remove("hidden");
  }
}

async function downloadOfficialPdf() {
  if (!currentResult?.analysis_id) return;
  const status = document.getElementById("report-status");
  try {
    const { apiBaseUrl = DEFAULT_API_BASE_URL } = await chrome.storage.local.get({ apiBaseUrl: DEFAULT_API_BASE_URL });
    const base = apiBaseUrl.trim().replace(/\/+$/, "");
    const response = await fetch(`${base}/api/report/${encodeURIComponent(currentResult.analysis_id)}`, { headers: { Accept: "application/pdf" } });
    if (!response.ok) throw new Error(`${i18n.t("backendRequestFailed")} (HTTP ${response.status}).`);
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = `SuSo_Shield_Report_${String(currentResult.analysis_id).replace(/[^A-Za-z0-9_-]/g, "_")}.pdf`;
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = i18n.t("pdfDownloaded");
  } catch (error) { status.textContent = error?.message || i18n.t("pdfFailed"); }
}
document.getElementById("download-pdf").addEventListener("click", downloadOfficialPdf);
document.getElementById("report-download-pdf").addEventListener("click", downloadOfficialPdf);
document.getElementById("run-another").addEventListener("click", async () => {
  currentResult = null; currentSenderMemory = null; selectedProblemTab = "all";
  resultPanel.classList.add("hidden"); senderNote.classList.add("hidden"); reportPanel.classList.add("hidden");
  document.getElementById("report-open").classList.add("hidden");
  document.getElementById("report-preview").value = ""; document.getElementById("report-status").textContent = ""; statusMessage.textContent = "";
  try { const tab = await getActiveTab(); chrome.tabs.sendMessage(tab.id, { type: "APPLY_GUARD", urls: [] }); } catch { }
});

scanButton.addEventListener("click", async () => {
  let activeTab = null;
  let loadingState = null;
  scanButton.disabled = true;
  autoResultShown = false; autoScanResultNote.classList.add("hidden"); scanButton.textContent = i18n.t("scanEmail");
  currentResult = null;
  resultPanel.classList.add("hidden");
  statusMessage.className = "status";
  statusMessage.textContent = i18n.t("reading");
  try {
    const tab = await getActiveTab(); activeTab = tab;
    const email = await extractFromTab(tab.id);
    const messageKey = await manualCacheKey(tab, email);
    currentSenderMemory = null;
    senderNote.classList.add("hidden");
    reportPanel.classList.add("hidden");
    document.getElementById("report-open").classList.add("hidden");
    statusMessage.className = "status";
    loadingState = globalThis.SuSoLoading.start(statusMessage, i18n);
    try { chrome.tabs.sendMessage(tab.id, { type: "SUSO_SCAN_LOADING" }, () => void chrome.runtime.lastError); } catch { }
    const response = await sendMessage("SUSO_ANALYZE_EMAIL", { email, messageKey });
    if (!response?.ok) throw new Error(response?.error || i18n.t("analysisFailed"));
    loadingState.stop(); loadingState = null;
    statusMessage.textContent = i18n.t("complete");
    currentSenderMemory = await globalThis.SuSoSenderMemory.recordResult(response.result, email);
    try { await sendMessage("AUTOSCAN_MANUAL_RESULT", { tabId: tab.id, messageKey, result: response.result }); } catch { }
    renderResult(response.result);
    try { chrome.tabs.sendMessage(tab.id, { type: "SUSO_SCAN_RESULT", result: response.result }, () => void chrome.runtime.lastError); } catch { }
    const urls = Array.isArray(response.result.urls) ? response.result.urls : [];
    guardCount.textContent = urls.length ? `${urls.length} ${i18n.t("flaggedLinks")}` : "";
    chrome.tabs.sendMessage(tab.id, { type: "APPLY_GUARD", urls });
  } catch (error) {
    loadingState?.stop?.();
    if (activeTab?.id) { try { chrome.tabs.sendMessage(activeTab.id, { type: "SUSO_SCAN_FAILED" }, () => void chrome.runtime.lastError); } catch { } }
    showError(error?.message || i18n.t("couldNotScan"));
  } finally {
    scanButton.disabled = false;
  }
});

i18n.ready.then(() => { applyLabels(); if (currentResult) renderResult(currentResult); restoreAutoResult(); });
