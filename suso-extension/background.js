const DEFAULT_API_BASE_URL = "http://localhost:8000";
importScripts("i18n.js");
const AUTO_CACHE_KEY = "suso.autoscan.cache";
const AUTO_STATUS_KEY = "suso.autoscan.status";
const AUTO_FLIGHT_KEY = "suso.autoscan.flight";
const autoFlights = new Map();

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

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "AUTOSCAN_LOOKUP" || message?.type === "AUTOSCAN_STATUS") {
    if (sender.id !== chrome.runtime.id || !sender.tab?.id) return false;
    (async () => sendResponse(message.type === "AUTOSCAN_LOOKUP" ? { result: await cached(message.messageKey) } : (await readSession(AUTO_STATUS_KEY))[sender.tab.id] || null))(); return true;
  }
  if (message?.type === "AUTOSCAN_CLEARED") return false;
  if (message?.type === "AUTOSCAN_PUBLISH") {
    if (sender.id !== chrome.runtime.id || !sender.tab?.id) return false;
    (async () => { const result = await cached(message.messageKey); if (result) await publishAuto(sender.tab.id, result); sendResponse({ ok: !!result, result }); })(); return true;
  }
  if (message?.type === "AUTOSCAN_RUN") {
    if (sender.id !== chrome.runtime.id || !sender.tab?.id) return false;
    const tabId = sender.tab.id, key = message.messageKey;
    (async () => {
      const hit = await cached(key); if (hit) { await publishAuto(tabId, hit); sendResponse({ ok: true, result: hit }); return; }
      await writeAutoStatus(tabId, { state: "scanning", messageKey: key, t: Date.now() });
      let p = autoFlights.get(key);
      if (!p) { p = runAnalysis(message.email).then(async (result) => { await storeCache(key, result); return result; }); autoFlights.set(key, p); }
      try { const result = await p; await publishAuto(tabId, result); sendResponse({ ok: true, result }); }
      catch (e) { await writeAutoStatus(tabId, { state: "offline", messageKey: key, t: Date.now() }); sendResponse({ ok: false, error: e?.message || "offline" }); }
      finally { autoFlights.delete(key); }
    })(); return true;
  }
  if (message?.type !== "SUSO_ANALYZE_EMAIL") return false;
  (async () => {
    try {
      sendResponse({ ok: true, result: await runAnalysis(message.email) });
    } catch (error) {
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
