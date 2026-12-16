(() => {
  "use strict";
  if (!AUTO_SCAN_FEATURE_ENABLED || !globalThis.SuSoAutoScanCore) return;
  let enabled = false, stopped = false, observer = null, poll = null, debounce = null, lastHref = location.href, currentKey = "";
  const provider = location.hostname === "mail.google.com" ? "gmail" : "outlook";
  const controller = globalThis.SuSoAutoScanCore.createScanController();
  const runtimeAlive = () => { try { return !!chrome.runtime?.id; } catch { return false; } };
  const send = (message) => new Promise((resolve) => { try { chrome.runtime.sendMessage(message, (r) => { void chrome.runtime.lastError; resolve(r); }); } catch { resolve(null); } });
  const digest = async (text) => { try { const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)); return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join(""); } catch { return `${text.length}`; } };
  const fingerprint = (body) => { const s = `${body.length}|${body.slice(0, 200)}|${body.slice(-200)}`; let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return `${body.length}:${h >>> 0}`; };
  function stop() { try { observer?.disconnect(); clearInterval(poll); clearTimeout(debounce); observer = null; poll = null; debounce = null; controller.invalidate(); } catch { } }
  function start() {
    if (!enabled || stopped || observer || poll || document.visibilityState !== "visible" || !runtimeAlive()) return;
    try {
      detect();
      const main = document.querySelector('[role="main"]') || document.body;
      observer = new MutationObserver(() => { clearTimeout(debounce); debounce = setTimeout(detect, main === document.body ? 400 : 180); });
      observer.observe(main, { childList: true, subtree: true, attributes: false });
      poll = setInterval(() => { if (document.visibilityState === "visible" && location.href !== lastHref) { lastHref = location.href; detect(); } }, 1000);
    } catch { stop(); }
  }
  async function detect() {
    try {
      if (!enabled || stopped || document.visibilityState !== "visible" || !runtimeAlive()) return;
      const view = globalThis.SuSoAutoScanCore.isMessageViewUrl(location.href, provider);
      if (view === false) { clearMessage(); return; }
      const extracted = await send({ type: "SUSO_EXTRACT_OPEN_EMAIL" });
      const email = extracted?.email;
      if (!extracted?.ok || !email?.body?.trim()) { clearMessage(); return; }
      const hash = await digest(`${email.sender || ""}|${email.date || ""}|${email.subject || ""}|${email.body.slice(0, 500)}`);
      const key = globalThis.SuSoAutoScanCore.deriveMessageKey({ provider, url: location.href, bodyHash: hash });
      if (key !== currentKey) { controller.invalidate(); currentKey = key; }
      const decision = controller.onCandidate(key, fingerprint(email.body));
      await send({ type: "AUTOSCAN_CANDIDATE", messageKey: key, token: controller.token });
      if (decision !== "ignore") { clearTimeout(debounce); debounce = setTimeout(() => runCandidate(key, email), 900); }
    } catch (e) { if (String(e).includes("Extension context invalidated")) { stopped = true; stop(); } }
  }
  async function runCandidate(key, email) {
    try {
      if (!enabled || stopped || document.visibilityState !== "visible" || key !== currentKey || !runtimeAlive()) return;
      const c = controller.current(); if (!c || c.key !== key) return;
      if (Date.now() - c.at < 600) { debounce = setTimeout(() => runCandidate(key, email), 250); return; }
      const hit = await send({ type: "AUTOSCAN_LOOKUP", messageKey: key });
      if (hit?.result) { await send({ type: "AUTOSCAN_PUBLISH", messageKey: key, result: hit.result }); controller.markDone(key, true); return; }
      if (!controller.ready() || !controller.markStarted(key)) { const wait = controller.retryDelay(key); debounce = setTimeout(() => runCandidate(key, email), Number.isFinite(wait) ? Math.max(wait, 1500) : 1500); return; }
      const token = controller.token;
      const response = await send({ type: "AUTOSCAN_RUN", messageKey: key, email, token });
      if (key !== currentKey || !controller.isLatest(token)) return;
      controller.markDone(key, !!response?.ok);
      if (!response?.ok && controller.shouldRetry(key)) { const delay = controller.retryDelay(key); debounce = setTimeout(() => runCandidate(key, email), Math.max(delay, 1500)); }
    } catch { controller.markFailed(key); }
  }
  function clearMessage() { if (currentKey) { currentKey = ""; controller.invalidate(); clearTimeout(debounce); void send({ type: "AUTOSCAN_CLEARED" }); } }
  function setting(values) { const host = (() => { try { return new URL(values.apiBaseUrl || "http://localhost:8000").hostname; } catch { return ""; } })(); enabled = values.autoScan === undefined ? ["localhost", "127.0.0.1", "::1"].includes(host) : values.autoScan === true; if (enabled) start(); else stop(); }
  try { chrome.storage.local.get({ apiBaseUrl: "http://localhost:8000", autoScan: undefined }, setting); chrome.storage.onChanged.addListener((c, area) => { if (area === "local" && (c.autoScan || c.apiBaseUrl)) chrome.storage.local.get({ apiBaseUrl: "http://localhost:8000", autoScan: undefined }, setting); }); } catch { }
  addEventListener("hashchange", detect); addEventListener("popstate", detect);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") stop(); else start(); });
  try { chrome.storage.onChanged.addListener((c, area) => { if (area === "local" && c.autoScan) { if (c.autoScan.newValue) start(); else stop(); } }); } catch { }
})();
