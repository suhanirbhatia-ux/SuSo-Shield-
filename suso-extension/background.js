const DEFAULT_API_BASE_URL = "http://localhost:8000";
importScripts("i18n.js");
const AUTO_CACHE_KEY = "suso.autoscan.cache";
const AUTO_STATUS_KEY = "suso.autoscan.status";
const AUTO_FLIGHT_KEY = "suso.autoscan.flight";
const autoFlights = new Map();
let sessionMutation = Promise.resolve();

async function runAnalysis(email) {
  const i18n = globalThis.SuSoI18n; await i18n.ready;
  const { apiBaseUrl = DEFAULT_API_BASE_URL } = await chrome.storage.local.get({ apiBaseUrl: DEFAULT_API_BASE_URL });
  const baseUrl = apiBaseUrl.trim().replace(/\/+$/, "");
  const rawEmail = `Subject: ${String(email?.subject || "").replace(/[\r\n]/g, " ")}\nFrom: ${String(email?.sender || "").replace(/[\r\n]/g, " ")}\n\n${String(email?.body || "")}`;
  if (new TextEncoder().encode(rawEmail).length > 5242880) throw new Error("Email is too large to analyze.");
  const response = await fetch(`${baseUrl}/api/analyze/text`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ raw_email: rawEmail }) });
  let data; try { data = await response.json(); } catch { throw new Error(`${i18n.t("backendUnreadable")} (HTTP ${response.status}).`); }
  if (!response.ok) throw new Error(data?.error?.code ? `${data.error.code}: ${data.error.message || i18n.t("backendRequestFailed")}` : `${i18n.t("backendRequestFailed")} with HTTP ${response.status}.`);
  if (typeof data?.analysis_id !== "string" || typeof data?.risk_score !== "number") throw new Error(i18n.t("invalidResponse"));
  return data;
}
async function readSession(key, fallback = {}) { try { return (await chrome.storage.session.get({ [key]: fallback }))[key] || fallback; } catch { return fallback; } }
async function writeAutoStatus(tabId, value) { const all = await readSession(AUTO_STATUS_KEY); all[tabId] = value; try { await chrome.storage.session.set({ [AUTO_STATUS_KEY]: all }); } catch { } }
async function cached(key) { const all = await readSession(AUTO_CACHE_KEY); const v = all[key]; if (!v || Date.now() - v.t > 1800000) { delete all[key]; try { await chrome.storage.session.set({ [AUTO_CACHE_KEY]: all }); } catch { } return null; } v.t = Date.now(); all[key] = v; try { await chrome.storage.session.set({ [AUTO_CACHE_KEY]: all }); } catch { } return v.result; }
async function storeCache(key, result) { const all = await readSession(AUTO_CACHE_KEY); all[key] = { result, t: Date.now() }; for (const k of Object.keys(all).sort((a,b) => all[a].t-all[b].t).slice(0, Math.max(0, Object.keys(all).length-50))) delete all[k]; try { await chrome.storage.session.set({ [AUTO_CACHE_KEY]: all }); } catch { } }
async function updateSession(key, fn, fallback = {}) {
  let release; const previous = sessionMutation; sessionMutation = new Promise((resolve) => { release = resolve; }); await previous;
  try { const value = await readSession(key, fallback); return await fn(value); } finally { release(); }
}
async function acquireAutoSlot(tabId) {
  while (true) {
    const wait = await updateSession("suso.autoscan.limits", (state) => {
      state.active ||= {}; state.last ||= {};
      const now = Date.now();
      for (const [id, t] of Object.entries(state.active)) if (now - t > 120000) delete state.active[id];
      const gap = Math.max(0, 1500 - (now - (state.last[tabId] || 0)));
      if (!state.active[tabId] && Object.keys(state.active).length < 3 && gap === 0) { state.active[tabId] = now; state.last[tabId] = now; chrome.storage.session.set({ "suso.autoscan.limits": state }); return 0; }
      return Math.max(gap, Object.keys(state.active).length >= 3 ? 300 : 0, state.active[tabId] ? 300 : 0);
    }, { active: {}, last: {} });
    if (!wait) return async () => updateSession("suso.autoscan.limits", (state) => { delete state.active?.[tabId]; chrome.storage.session.set({ "suso.autoscan.limits": state }); return true; }, { active: {}, last: {} });
    await new Promise((resolve) => setTimeout(resolve, Math.min(wait, 1000)));
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "AUTOSCAN_LOOKUP" || message?.type === "AUTOSCAN_STATUS") {
    const statusTabId = sender.tab?.id || (sender.id === chrome.runtime.id ? message.tabId : null);
    if (sender.id !== chrome.runtime.id || !statusTabId) return false;
    (async () => sendResponse(message.type === "AUTOSCAN_LOOKUP" ? { result: await cached(message.messageKey) } : (await readSession(AUTO_STATUS_KEY))[statusTabId] || null))(); return true;
  }
  if (message?.type === "AUTOSCAN_CLEARED") {
    if (sender.id !== chrome.runtime.id || !sender.tab?.id) return false;
    (async () => { const all = await readSession(AUTO_STATUS_KEY); delete all[sender.tab.id]; try { await chrome.storage.session.set({ [AUTO_STATUS_KEY]: all }); await chrome.action.setBadgeText({ tabId: sender.tab.id, text: "" }); } catch { } })(); return false;
  }
  if (message?.type === "AUTOSCAN_MANUAL_RESULT") {
    if (sender.id !== chrome.runtime.id || !Number.isInteger(message.tabId) || !message.result) return false;
    (async () => { await storeCache(message.messageKey, message.result); await writeAutoStatus(message.tabId, { state: "done", messageKey: message.messageKey, level: message.result.risk_level, score: message.result.risk_score, result: message.result, t: Date.now(), manual: true }); })(); return false;
  }
  if (message?.type === "AUTOSCAN_CANDIDATE") {
    if (sender.id !== chrome.runtime.id || !sender.tab?.id) return false;
    (async () => { await writeAutoStatus(sender.tab.id, { state: "waiting", messageKey: message.messageKey, token: message.token, t: Date.now() }); sendResponse({ ok: true }); })(); return true;
  }
  if (message?.type === "AUTOSCAN_PUBLISH") {
    if (sender.id !== chrome.runtime.id || !sender.tab?.id) return false;
    (async () => { const result = await cached(message.messageKey); const latest = (await readSession(AUTO_STATUS_KEY))[sender.tab.id]; if (result && latest?.messageKey === message.messageKey) await publishAuto(sender.tab.id, result); sendResponse({ ok: !!result, result }); })(); return true;
  }
  if (message?.type === "AUTOSCAN_RUN") {
    if (sender.id !== chrome.runtime.id || !sender.tab?.id) return false;
    const tabId = sender.tab.id, key = message.messageKey;
    (async () => {
      const hit = await cached(key); if (hit) { const latest = (await readSession(AUTO_STATUS_KEY))[tabId]; if (latest?.messageKey === key && latest?.token === message.token) await publishAuto(tabId, hit); sendResponse({ ok: true, result: hit }); return; }
      await writeAutoStatus(tabId, { state: "scanning", messageKey: key, token: message.token, t: Date.now() });
      let p = autoFlights.get(key);
      if (!p) { p = (async () => { const release = await acquireAutoSlot(tabId); try { const result = await runAnalysis(message.email); await storeCache(key, result); return result; } finally { await release(); } })(); autoFlights.set(key, p); }
      try { const result = await p; const latest = (await readSession(AUTO_STATUS_KEY))[tabId]; if (latest?.messageKey !== key || latest?.token !== message.token) { sendResponse({ ok: false, stale: true }); return; } await publishAuto(tabId, result); sendResponse({ ok: true, result }); }
      catch (e) { await writeAutoStatus(tabId, { state: "offline", messageKey: key, t: Date.now() }); sendResponse({ ok: false, error: e?.message || "offline" }); }
      finally { autoFlights.delete(key); }
    })(); return true;
  }
  if (message?.type !== "SUSO_ANALYZE_EMAIL") return false;
  (async () => {
    try {
      const existing = message.messageKey && autoFlights.get(message.messageKey);
      const analysis = existing || runAnalysis(message.email);
      if (message.messageKey && !existing) autoFlights.set(message.messageKey, analysis);
      const result = await analysis;
      sendResponse({ ok: true, result });
      if (message.messageKey) autoFlights.delete(message.messageKey);
    } catch (error) {
      if (message.messageKey) autoFlights.delete(message.messageKey);
      const i18n = globalThis.SuSoI18n;
      await i18n.ready;
      sendResponse({ ok: false, error: error?.message || i18n.t("backendUnavailable") });
    }
  })();
  return true;
});

async function publishAuto(tabId, result) {
  const key = Object.entries(await readSession(AUTO_CACHE_KEY)).find(([, v]) => v.result === result)?.[0] || "";
  await writeAutoStatus(tabId, { state: "done", messageKey: key, level: result.risk_level, score: result.risk_score, result, t: Date.now() });
  const badge = ({ LOW: "LOW", MEDIUM: "MED", HIGH: "HIGH", CRITICAL: "CRIT" })[result.risk_level] || "";
  try { await chrome.action.setBadgeText({ tabId, text: badge }); await chrome.action.setBadgeBackgroundColor({ tabId, color: "#176b4d" }); } catch { }
  try { await chrome.tabs.sendMessage(tabId, { type: "SUSO_SCAN_RESULT", result }); const urls = Array.isArray(result.urls) ? result.urls : []; await chrome.tabs.sendMessage(tabId, { type: "APPLY_GUARD", urls }); } catch { }
}
